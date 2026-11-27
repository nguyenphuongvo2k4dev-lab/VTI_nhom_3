import React, { useEffect, useState } from 'react';
import { eventBus, EVENTS } from '../../core/bus';
import { api } from '../../core/api';

type AiProvider = 'gemini' | 'openai' | 'anthropic';

const DEFAULT_AI_MODELS: Record<AiProvider, string> = {
  gemini: 'gemini-3.5-flash-lite',
  openai: 'gpt-4o-mini',
  anthropic: 'claude-3-5-haiku-latest'
};

export const ConfigApp: React.FC = () => {
  const [ssoEndpoint, setSsoEndpoint] = useState('https://sso.vnua.edu.vn/oauth2/authorize');
  const [redisHost, setRedisHost] = useState('redis-cluster.internal:6379');
  const [mqttBroker, setMqttBroker] = useState('mqtt://iot-gateway.dorm.vnua.edu.vn:1883');
  const [autoBackupTime, setAutoBackupTime] = useState('02:00');
  const [maxLoginAttempts, setMaxLoginAttempts] = useState('5');
  const [saving, setSaving] = useState(false);
  const [aiProvider, setAiProvider] = useState<AiProvider>('gemini');
  const [aiModel, setAiModel] = useState(DEFAULT_AI_MODELS.gemini);
  const [aiApiKey, setAiApiKey] = useState('');
  const [clearAiApiKey, setClearAiApiKey] = useState(false);
  const [configuredProviders, setConfiguredProviders] = useState<Record<AiProvider, boolean>>({
    gemini: false,
    openai: false,
    anthropic: false
  });
  const [aiModels, setAiModels] = useState<Partial<Record<AiProvider, string>>>({});
  const [encryptionConfigured, setEncryptionConfigured] = useState(false);
  const [savingAiSettings, setSavingAiSettings] = useState(false);

  useEffect(() => {
    void api.getSystemConfig().then((config) => {
      if (typeof config.ssoEndpoint === 'string') setSsoEndpoint(config.ssoEndpoint);
      if (typeof config.redisHost === 'string') setRedisHost(config.redisHost);
      if (typeof config.mqttBroker === 'string') setMqttBroker(config.mqttBroker);
      if (typeof config.autoBackupTime === 'string') setAutoBackupTime(config.autoBackupTime);
      if (typeof config.maxLoginAttempts === 'string' || typeof config.maxLoginAttempts === 'number') setMaxLoginAttempts(String(config.maxLoginAttempts));
    }).catch(() => undefined);
  }, []);

  useEffect(() => {
    void api.getAiProviderSettings().then((settings) => {
      setAiProvider(settings.provider);
      setAiModel(settings.model);
      setAiModels(settings.models);
      setConfiguredProviders(settings.configuredProviders);
      setEncryptionConfigured(settings.encryptionConfigured);
    }).catch((error) => {
      eventBus.emit(EVENTS.SHOW_TOAST, error instanceof Error ? error.message : 'Không thể tải cấu hình AI.');
    });
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.updateSystemConfig({ ssoEndpoint, redisHost, mqttBroker, autoBackupTime, maxLoginAttempts });
      eventBus.emit(EVENTS.SHOW_TOAST, 'Đã lưu và cập nhật cấu hình hệ thống SmartDorm!');
    } catch (error) {
      eventBus.emit(EVENTS.SHOW_TOAST, error instanceof Error ? error.message : 'Không thể lưu cấu hình hệ thống.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAiSettings = async () => {
    setSavingAiSettings(true);
    try {
      const result = await api.updateAiProviderSettings({
        provider: aiProvider,
        model: aiModel,
        apiKey: aiApiKey,
        clearApiKey: clearAiApiKey
      });
      setAiModels(result.settings.models);
      setConfiguredProviders(result.settings.configuredProviders);
      setEncryptionConfigured(result.settings.encryptionConfigured);
      setAiApiKey('');
      setClearAiApiKey(false);
      eventBus.emit(EVENTS.SHOW_TOAST, 'Đã lưu cấu hình nhà cung cấp AI.');
    } catch (error) {
      eventBus.emit(EVENTS.SHOW_TOAST, error instanceof Error ? error.message : 'Không thể lưu cấu hình AI.');
    } finally {
      setSavingAiSettings(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[22px]">tune</span>
            <h1 className="text-xl sm:text-2xl font-bold text-on-surface">Cấu Hình Hệ Thống Trung Tâm</h1>
          </div>
          <p className="text-xs text-on-surface-variant">
            Thiết lập tích hợp SSO VNUA, Broker MQTT thiết bị IoT, Redis Cache và lịch trình sao lưu tự động
          </p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2 rounded-lg bg-primary text-white text-xs font-semibold hover:bg-primary-container shadow-sm transition-all disabled:opacity-50"
        >
          <span className="material-symbols-outlined text-[18px]">save</span>
          <span>Lưu cấu hình</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-5 rounded-xl bg-surface-container-lowest border border-outline-variant/30 shadow-xs space-y-4 md:col-span-2">
          <div className="flex items-center gap-2 pb-2 border-b border-surface-container-high">
            <span className="material-symbols-outlined text-primary text-[20px]">smart_toy</span>
            <div>
              <h3 className="text-sm font-bold text-on-surface">Nhà Cung Cấp LLM Cho Chatbot</h3>
              <p className="text-[11px] text-outline">Chọn dịch vụ sinh câu trả lời RAG và cấu hình model/API key tương ứng.</p>
              <p className="text-[11px] text-outline">Đoạn tài liệu liên quan và dữ liệu nghiệp vụ cần thiết sẽ được gửi đến nền tảng đã chọn để tạo câu trả lời.</p>
              {!configuredProviders.gemini && (
                <p className="text-[11px] text-error">Chưa có Gemini key cho embedding; tìm kiếm RAG hiện sẽ dùng vector dự phòng và có thể kém chính xác. Có thể lưu Gemini key rồi chọn OpenAI/Claude làm LLM hoạt động.</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ai-provider" className="block text-xs font-semibold text-on-surface mb-1">Nền tảng LLM</label>
              <select
                id="ai-provider"
                value={aiProvider}
                onChange={(event) => {
                  const provider = event.target.value as AiProvider;
                  setAiProvider(provider);
                  setAiModel(aiModels[provider] || DEFAULT_AI_MODELS[provider]);
                  setAiApiKey('');
                  setClearAiApiKey(false);
                }}
                className="w-full text-xs h-9 px-3 bg-surface-container-low rounded-lg border border-outline-variant/40"
              >
                <option value="gemini">Google Gemini</option>
                <option value="openai">OpenAI</option>
                <option value="anthropic">Anthropic Claude</option>
              </select>
            </div>

            <div>
              <label htmlFor="ai-model" className="block text-xs font-semibold text-on-surface mb-1">Model</label>
              <input
                id="ai-model"
                type="text"
                value={aiModel}
                onChange={(event) => setAiModel(event.target.value)}
                maxLength={120}
                className="w-full text-xs h-9 px-3 bg-surface-container-low rounded-lg border border-outline-variant/40 font-mono"
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="ai-api-key" className="block text-xs font-semibold text-on-surface mb-1">
                API key {aiProvider === 'gemini' ? 'Google AI Studio' : aiProvider === 'openai' ? 'OpenAI' : 'Anthropic'}
              </label>
              <input
                id="ai-api-key"
                type="password"
                value={aiApiKey}
                onChange={(event) => {
                  setAiApiKey(event.target.value);
                  if (event.target.value) setClearAiApiKey(false);
                }}
                autoComplete="new-password"
                spellCheck={false}
                placeholder={configuredProviders[aiProvider] ? 'Đã có key; nhập key mới nếu muốn thay thế' : 'Nhập API key'}
                className="w-full text-xs h-9 px-3 bg-surface-container-low rounded-lg border border-outline-variant/40 font-mono"
              />
              <p className="mt-1 text-[11px] text-outline">
                {configuredProviders[aiProvider] ? 'Key đã được cấu hình và không thể xem lại từ giao diện.' : 'Chưa có key cho nền tảng này.'}
                {' '}Key được mã hóa trước khi lưu và chỉ dùng ở máy chủ.
              </p>
            </div>
          </div>

          {!encryptionConfigured && (
            <p className="text-xs text-error">
              Cần đặt biến máy chủ AI_CONFIG_ENCRYPTION_KEY (ít nhất 32 ký tự) rồi khởi động lại ứng dụng trước khi lưu API key.
            </p>
          )}

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-on-surface">
              <input
                type="checkbox"
                checked={clearAiApiKey}
                onChange={(event) => setClearAiApiKey(event.target.checked)}
                disabled={!configuredProviders[aiProvider]}
                className="accent-primary"
              />
              Xóa key đã lưu cho nền tảng này
            </label>
            <button
              type="button"
              onClick={handleSaveAiSettings}
              disabled={savingAiSettings || !aiModel.trim() || Boolean(aiApiKey && !encryptionConfigured)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-primary text-white text-xs font-semibold hover:bg-primary-container shadow-sm transition-all disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[18px]">save</span>
              {savingAiSettings ? 'Đang lưu...' : 'Lưu cấu hình LLM'}
            </button>
          </div>
        </div>

        {/* SSO & Auth */}
        <div className="p-5 rounded-xl bg-surface-container-lowest border border-outline-variant/30 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-surface-container-high">
            <span className="material-symbols-outlined text-primary text-[20px]">badge</span>
            <h3 className="text-sm font-bold text-on-surface">Xác Thực & SSO VNUA</h3>
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              Điểm kết nối SSO OAuth2 VNU
            </label>
            <input
              type="text"
              value={ssoEndpoint}
              onChange={(e) => setSsoEndpoint(e.target.value)}
              className="w-full text-xs h-9 px-3 bg-surface-container-low rounded-lg border border-outline-variant/40 font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              Số lần đăng nhập sai tối đa trước khi khóa IP
            </label>
            <input
              type="number"
              value={maxLoginAttempts}
              onChange={(e) => setMaxLoginAttempts(e.target.value)}
              className="w-full text-xs h-9 px-3 bg-surface-container-low rounded-lg border border-outline-variant/40 font-mono"
            />
          </div>
        </div>

        {/* IoT Broker */}
        <div className="p-5 rounded-xl bg-surface-container-lowest border border-outline-variant/30 shadow-xs space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-surface-container-high">
            <span className="material-symbols-outlined text-secondary text-[20px]">sensors</span>
            <h3 className="text-sm font-bold text-on-surface">Hạ Tầng Thu Thập Dữ Liệu IoT</h3>
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              MQTT Broker URI (Công tơ & Barrier)
            </label>
            <input
              type="text"
              value={mqttBroker}
              onChange={(e) => setMqttBroker(e.target.value)}
              className="w-full text-xs h-9 px-3 bg-surface-container-low rounded-lg border border-outline-variant/40 font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-on-surface mb-1">
              Redis Cluster Cache Host
            </label>
            <input
              type="text"
              value={redisHost}
              onChange={(e) => setRedisHost(e.target.value)}
              className="w-full text-xs h-9 px-3 bg-surface-container-low rounded-lg border border-outline-variant/40 font-mono"
            />
          </div>
        </div>

        {/* Backup & Maintenance */}
        <div className="p-5 rounded-xl bg-surface-container-lowest border border-outline-variant/30 shadow-xs space-y-4 md:col-span-2">
          <div className="flex items-center gap-2 pb-2 border-b border-surface-container-high">
            <span className="material-symbols-outlined text-tertiary text-[20px]">schedule</span>
            <h3 className="text-sm font-bold text-on-surface">Lịch Trình Tự Động Định Kỳ (Cron)</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-on-surface mb-1">
                Giờ tạo bản chụp Snapshot định kỳ (Hàng ngày)
              </label>
              <input
                type="time"
                value={autoBackupTime}
                onChange={(e) => setAutoBackupTime(e.target.value)}
                className="w-full text-xs h-9 px-3 bg-surface-container-low rounded-lg border border-outline-variant/40 font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-on-surface mb-1">
                Vị trí lưu trữ đám mây
              </label>
              <div className="text-xs p-2.5 rounded-lg bg-surface-container-low font-mono text-outline">
                s3://vnua-backup/smartdorm/production/
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
