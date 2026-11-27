import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'crypto';
import type { Db, Document } from 'mongodb';
import { getGoogleAiApiKey } from './GoogleAiConfig';

export const AI_PROVIDERS = ['gemini', 'openai', 'anthropic'] as const;
export type AiProvider = typeof AI_PROVIDERS[number];

export const AI_PROVIDER_DEFAULT_MODELS: Record<AiProvider, string> = {
  gemini: process.env.CHAT_MODEL === 'gemini-2.5-flash'
    ? 'gemini-3.5-flash-lite'
    : process.env.CHAT_MODEL || 'gemini-3.5-flash-lite',
  openai: 'gpt-4o-mini',
  anthropic: 'claude-3-5-haiku-latest'
};

interface EncryptedApiKey {
  iv: string;
  authTag: string;
  ciphertext: string;
}

const isAiProvider = (value: unknown): value is AiProvider =>
  typeof value === 'string' && AI_PROVIDERS.includes(value as AiProvider);

export class AiProviderSettingsValidationError extends Error {}

export class AiProviderSettingsService {
  constructor(private readonly db: Db) {}

  get encryptionConfigured(): boolean {
    const secret = process.env.AI_CONFIG_ENCRYPTION_KEY?.trim();
    return Boolean(secret && secret.length >= 32);
  }

  async getPublicSettings(): Promise<{
    provider: AiProvider;
    model: string;
    models: Partial<Record<AiProvider, string>>;
    configuredProviders: Record<AiProvider, boolean>;
    encryptionConfigured: boolean;
  }> {
    const settings = await this.getSettingsRecord();
    const provider = isAiProvider(settings?.provider) ? settings.provider : 'gemini';
    const models = this.getModels(settings);
    if (provider === 'gemini' && models.gemini === 'gemini-2.5-flash') {
      models.gemini = AI_PROVIDER_DEFAULT_MODELS.gemini;
    }
    const encryptedKeys = settings?.apiKeys && typeof settings.apiKeys === 'object'
      ? settings.apiKeys as Partial<Record<AiProvider, EncryptedApiKey>>
      : {};

    return {
      provider,
      model: models[provider] || AI_PROVIDER_DEFAULT_MODELS[provider],
      models,
      configuredProviders: {
        gemini: Boolean(encryptedKeys.gemini) || Boolean(getGoogleAiApiKey()),
        openai: Boolean(encryptedKeys.openai),
        anthropic: Boolean(encryptedKeys.anthropic)
      },
      encryptionConfigured: this.encryptionConfigured
    };
  }

  async updateSettings(input: {
    provider: unknown;
    model: unknown;
    apiKey?: unknown;
    clearApiKey?: unknown;
  }): Promise<void> {
    if (!isAiProvider(input.provider)) {
      throw new AiProviderSettingsValidationError('Nhà cung cấp AI không hợp lệ.');
    }

    const model = typeof input.model === 'string' ? input.model.trim() : '';
    if (!model || model.length > 120) {
      throw new AiProviderSettingsValidationError('Tên model phải có từ 1 đến 120 ký tự.');
    }

    const apiKey = typeof input.apiKey === 'string' ? input.apiKey.trim() : '';
    if (apiKey.length > 1024) {
      throw new AiProviderSettingsValidationError('API key vượt quá độ dài cho phép.');
    }
    if (apiKey && input.clearApiKey === true) {
      throw new AiProviderSettingsValidationError('Không thể thay key mới và xóa key trong cùng một thao tác.');
    }
    if (apiKey && !this.encryptionConfigured) {
      throw new AiProviderSettingsValidationError('Cần cấu hình AI_CONFIG_ENCRYPTION_KEY (ít nhất 32 ký tự) trước khi lưu API key.');
    }
    const provider = input.provider;
    const updates: Record<string, unknown> = {
      key: 'main',
      provider,
      [`models.${provider}`]: model,
      updatedAt: new Date().toISOString()
    };
    const unset: Record<string, ''> = {};

    if (apiKey) {
      updates[`apiKeys.${provider}`] = this.encryptApiKey(apiKey);
    } else if (input.clearApiKey === true) {
      unset[`apiKeys.${provider}`] = '';
    }

    await this.db.collection('aiProviderSettings').updateOne(
      { key: 'main' },
      {
        $set: updates,
        ...(Object.keys(unset).length ? { $unset: unset } : {})
      },
      { upsert: true }
    );
  }

  async getActiveConfiguration(): Promise<{
    provider: AiProvider;
    model: string;
    apiKey?: string;
  }> {
    const settings = await this.getSettingsRecord();
    const provider = isAiProvider(settings?.provider) ? settings.provider : 'gemini';
    const models = this.getModels(settings);
    if (provider === 'gemini' && models.gemini === 'gemini-2.5-flash') {
      models.gemini = AI_PROVIDER_DEFAULT_MODELS.gemini;
    }

    return {
      provider,
      model: models[provider] || AI_PROVIDER_DEFAULT_MODELS[provider],
      apiKey: this.resolveProviderApiKey(provider, settings)
    };
  }

  async getProviderApiKey(provider: AiProvider): Promise<string | undefined> {
    const settings = await this.getSettingsRecord();
    return this.resolveProviderApiKey(provider, settings);
  }

  private async getSettingsRecord(): Promise<Document | null> {
    return this.db.collection<Document>('aiProviderSettings').findOne(
      { key: 'main' },
      { projection: { _id: 0 } }
    );
  }

  private getModels(settings: Document | null): Partial<Record<AiProvider, string>> {
    const models = settings?.models;
    if (!models || typeof models !== 'object') return {};
    return models as Partial<Record<AiProvider, string>>;
  }

  private resolveProviderApiKey(
    provider: AiProvider,
    settings: Document | null
  ): string | undefined {
    const encryptedKeys = settings?.apiKeys && typeof settings.apiKeys === 'object'
      ? settings.apiKeys as Partial<Record<AiProvider, EncryptedApiKey>>
      : {};
    const encryptedKey = encryptedKeys[provider];
    if (encryptedKey) return this.decryptApiKey(encryptedKey);
    return provider === 'gemini' ? getGoogleAiApiKey() : undefined;
  }

  private getEncryptionKey(): Buffer {
    const secret = process.env.AI_CONFIG_ENCRYPTION_KEY?.trim();
    if (!secret || secret.length < 32) {
      throw new Error('AI_CONFIG_ENCRYPTION_KEY must be configured with at least 32 characters.');
    }
    return scryptSync(secret, 'ktx-ai-provider-settings-v1', 32);
  }

  private encryptApiKey(apiKey: string): EncryptedApiKey {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', this.getEncryptionKey(), iv);
    const ciphertext = Buffer.concat([cipher.update(apiKey, 'utf8'), cipher.final()]);
    return {
      iv: iv.toString('base64'),
      authTag: cipher.getAuthTag().toString('base64'),
      ciphertext: ciphertext.toString('base64')
    };
  }

  private decryptApiKey(encrypted: EncryptedApiKey): string {
    const decipher = createDecipheriv(
      'aes-256-gcm',
      this.getEncryptionKey(),
      Buffer.from(encrypted.iv, 'base64')
    );
    decipher.setAuthTag(Buffer.from(encrypted.authTag, 'base64'));
    return Buffer.concat([
      decipher.update(Buffer.from(encrypted.ciphertext, 'base64')),
      decipher.final()
    ]).toString('utf8');
  }
}
