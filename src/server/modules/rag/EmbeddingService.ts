import { GoogleGenAI } from '@google/genai';
import type { Db } from 'mongodb';
import { AiProviderSettingsService } from '../ai/AiProviderSettingsService';
import { getGoogleAiApiKey } from '../ai/GoogleAiConfig';

const normalizeText = (value: string): string =>
  value
    .toLocaleLowerCase('vi-VN')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

export class EmbeddingService {
  private readonly model = process.env.EMBEDDING_MODEL === 'text-embedding-004'
    ? 'gemini-embedding-001'
    : process.env.EMBEDDING_MODEL || 'gemini-embedding-001';
  private readonly settingsService?: AiProviderSettingsService;

  constructor(db?: Db) {
    if (db) this.settingsService = new AiProviderSettingsService(db);
  }

  async createEmbedding(text: string, taskType: 'RETRIEVAL_DOCUMENT' | 'RETRIEVAL_QUERY' = 'RETRIEVAL_DOCUMENT'): Promise<number[]> {
    const normalizedText = normalizeText(text || '');
    if (!normalizedText) return new Array(384).fill(0);

    const apiKey = this.settingsService
      ? await this.settingsService.getProviderApiKey('gemini')
      : getGoogleAiApiKey();

    if (apiKey) {
      try {
        const ai = new GoogleGenAI({ apiKey });
        const response = await (ai as any).models.embedContent({
          model: this.model,
          contents: normalizedText,
          config: {
            outputDimensionality: 384,
            taskType
          }
        });

        const values = response?.embeddings?.[0]?.values ?? response?.embedding?.values ?? [];
        if (Array.isArray(values) && values.length > 0) {
          return values.map((value: unknown) => Number(value));
        }
      } catch (error) {
        const detail = error instanceof Error ? error.message : String(error);
        throw new Error(`Google embedding failed for model "${this.model}": ${detail}`, { cause: error });
      }
    }

    return this.fallbackEmbedding(normalizedText);
  }

  private fallbackEmbedding(text: string): number[] {
    const vector = new Array(384).fill(0);
    for (let i = 0; i < text.length; i += 1) {
      const index = i % vector.length;
      const charCode = text.charCodeAt(i);
      vector[index] += ((charCode * (i + 1)) % 31) / 10;
    }
    return vector;
  }
}
