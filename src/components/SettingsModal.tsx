import { useEffect, useState } from 'react';
import { MODES, MODE_ORDER } from '../data/modes';
import { testAIConnection } from '../lib/ai';
import { speakText, stopSpeaking } from '../lib/speech';
import {
  OPENAI_VOICE_OPTIONS,
  createDefaultVoiceSettings,
  normalizeVoiceSettings,
  resolveCloudSTT,
  resolveCloudTTS,
} from '../lib/voice';
import type {
  AISettings,
  CompanionSettings,
  CompanionStats,
  ModeId,
  Profile,
  VoiceSettings,
} from '../types';
import { Icon } from './Icon';
import { ModalShell } from './ModalShell';

interface SettingsModalProps {
  open: boolean;
  settings: CompanionSettings;
  ai: AISettings;
  voice: VoiceSettings;
  profile: Profile;
  stats: CompanionStats;
  onClose: () => void;
  onChangeSettings: (settings: CompanionSettings) => void;
  onSaveAI: (settings: AISettings) => void;
  onSaveVoice: (settings: VoiceSettings) => void;
  onUpdateProfile: (profile: Profile) => void;
  onResetData: () => void;
  onExportData: () => void;
}

type SettingsTab = 'companion' | 'voice' | 'ai' | 'data';
type TestState = { kind: 'idle' | 'loading' | 'ok' | 'error'; message: string };

const aiPresets = [
  { id: 'openai', name: 'OpenAI', endpoint: 'https://api.openai.com/v1', model: 'gpt-4.1-mini' },
  { id: 'deepseek', name: 'DeepSeek', endpoint: 'https://api.deepseek.com/v1', model: 'deepseek-chat' },
  { id: 'qwen', name: '通义千问', endpoint: 'https://dashscope.aliyuncs.com/compatible-mode/v1', model: 'qwen-plus' },
];

function Switch({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} className={`switch ${checked ? 'is-on' : ''}`} onClick={() => onChange(!checked)}>
      <span />
    </button>
  );
}

function ToggleRow({
  title,
  description,
  checked,
  onChange,
}: {
  title: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="toggle-row">
      <div>
        <strong>{title}</strong>
        <p>{description}</p>
      </div>
      <Switch checked={checked} onChange={onChange} label={title} />
    </div>
  );
}

export function SettingsModal({
  open,
  settings,
  ai,
  voice,
  profile,
  stats,
  onClose,
  onChangeSettings,
  onSaveAI,
  onSaveVoice,
  onUpdateProfile,
  onResetData,
  onExportData,
}: SettingsModalProps) {
  const [unlocked, setUnlocked] = useState(false);
  const [gateAnswer, setGateAnswer] = useState('');
  const [gateError, setGateError] = useState('');
  const [tab, setTab] = useState<SettingsTab>('companion');
  const [aiDraft, setAiDraft] = useState<AISettings>(ai);
  const [voiceDraft, setVoiceDraft] = useState<VoiceSettings>(voice);
  const [showKey, setShowKey] = useState(false);
  const [showVoiceTtsKey, setShowVoiceTtsKey] = useState(false);
  const [showVoiceSttKey, setShowVoiceSttKey] = useState(false);
  const [testState, setTestState] = useState<TestState>({ kind: 'idle', message: '' });
  const [voiceTestState, setVoiceTestState] = useState<TestState>({ kind: 'idle', message: '' });
  const [previewingMode, setPreviewingMode] = useState<ModeId | null>(null);
  const [saveMessage, setSaveMessage] = useState('');
  const [voiceSaveMessage, setVoiceSaveMessage] = useState('');

  useEffect(() => {
    if (!open) return;
    setUnlocked(false);
    setGateAnswer('');
    setGateError('');
    setTab('companion');
    setAiDraft(ai);
    setVoiceDraft(voice);
    setShowKey(false);
    setShowVoiceTtsKey(false);
    setShowVoiceSttKey(false);
    setTestState({ kind: 'idle', message: '' });
    setVoiceTestState({ kind: 'idle', message: '' });
    setPreviewingMode(null);
    setSaveMessage('');
    setVoiceSaveMessage('');
    // Only reset the gate and draft when the dialog opens; saving AI settings must not re-lock the parent center.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) {
      stopSpeaking();
      setPreviewingMode(null);
    }
  }, [open]);

  useEffect(() => {
    if (tab !== 'voice') {
      stopSpeaking();
      setPreviewingMode(null);
    }
  }, [tab]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      document.querySelector<HTMLElement>('.settings-panel')?.scrollTo({ top: 0 });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [tab, unlocked]);

  const unlock = () => {
    if (Number(gateAnswer.trim()) === 56) {
      setUnlocked(true);
      setGateError('');
    } else {
      setGateError('答案还不对哦，再算一算 7 × 8。');
    }
  };

  const updateSetting = <Key extends keyof CompanionSettings>(key: Key, value: CompanionSettings[Key]) => {
    onChangeSettings({ ...settings, [key]: value });
  };

  const applyPreset = (preset: (typeof aiPresets)[number]) => {
    setAiDraft((current) => ({
      ...current,
      enabled: true,
      endpoint: preset.endpoint,
      model: preset.model,
    }));
    setTestState({ kind: 'idle', message: '' });
    setSaveMessage('');
  };

  const saveAI = () => {
    const next: AISettings = {
      ...aiDraft,
      endpoint: aiDraft.endpoint.trim(),
      model: aiDraft.model.trim(),
      apiKey: aiDraft.apiKey.trim(),
    };
    if (next.enabled && (!next.endpoint || !next.model)) {
      setTestState({ kind: 'error', message: '启用 AI 大脑前，请先填写接口地址和模型名称。' });
      return;
    }
    setAiDraft(next);
    onSaveAI(next);
    setSaveMessage(next.enabled ? '已保存，自定义 AI 大脑已开启。' : '已保存，当前使用离线探索引擎。');
    setTestState({ kind: 'idle', message: '' });
  };

  const testConnection = async () => {
    setTestState({ kind: 'loading', message: '正在连接 AI 服务，请稍等…' });
    const result = await testAIConnection({
      ...aiDraft,
      enabled: true,
      endpoint: aiDraft.endpoint.trim(),
      model: aiDraft.model.trim(),
      apiKey: aiDraft.apiKey.trim(),
    });
    if (result.ok) {
      setTestState({ kind: 'ok', message: `连接成功！模型 ${result.model} 已回应，记得点击“保存设置”。` });
    } else {
      setTestState({ kind: 'error', message: result.error });
    }
  };

  const updateVoiceDraft = (updater: (current: VoiceSettings) => VoiceSettings) => {
    setVoiceDraft((current) => updater(current));
    setVoiceSaveMessage('');
    setVoiceTestState({ kind: 'idle', message: '' });
  };

  const saveVoiceSettings = () => {
    const next = normalizeVoiceSettings({
      ...voiceDraft,
      tts: {
        ...voiceDraft.tts,
        endpoint: voiceDraft.tts.endpoint.trim(),
        apiKey: voiceDraft.tts.apiKey.trim(),
        model: voiceDraft.tts.model.trim(),
      },
      stt: {
        ...voiceDraft.stt,
        endpoint: voiceDraft.stt.endpoint.trim(),
        apiKey: voiceDraft.stt.apiKey.trim(),
        model: voiceDraft.stt.model.trim(),
      },
    });
    if (next.tts.enabled && !resolveCloudTTS(next, ai)) {
      setVoiceTestState({
        kind: 'error',
        message: '启用云端 TTS 前，请填写接口地址；如果已经在「AI 大脑」里填写 OpenAI 兼容接口，这里也可以留空沿用。',
      });
      return;
    }
    if (next.stt.enabled && !resolveCloudSTT(next, ai)) {
      setVoiceTestState({
        kind: 'error',
        message: '启用云端 STT 前，请填写接口地址；如果已经在「AI 大脑」里填写 OpenAI 兼容接口，这里也可以留空沿用。',
      });
      return;
    }
    setVoiceDraft(next);
    onSaveVoice(next);
    setVoiceSaveMessage(
      next.tts.enabled || next.stt.enabled
        ? '已保存。四种模式会按当前配置自动切换高保真人声，连接失败时会自动回退设备语音。'
        : '已保存。当前使用浏览器 STT 与设备 TTS，开箱即用且不产生云端语音费用。',
    );
    setVoiceTestState({ kind: 'idle', message: '' });
  };

  const previewModeVoice = (modeId: ModeId) => {
    if (previewingMode === modeId) {
      stopSpeaking();
      setPreviewingMode(null);
      setVoiceTestState({ kind: 'idle', message: '' });
      return;
    }
    const draft = normalizeVoiceSettings(voiceDraft);
    setPreviewingMode(modeId);
    setVoiceTestState({
      kind: 'loading',
      message: `正在试听「${MODES[modeId].name}」的${MODES[modeId].voice.label}…`,
    });
    void speakText(MODES[modeId].voice.previewText, modeId, {
      voiceSettings: draft,
      fallbackAI: ai,
      preferCloud: draft.tts.enabled,
      onEngine: (engine) => {
        setVoiceTestState({
          kind: 'ok',
          message:
            engine === 'cloud'
              ? `云端高保真 TTS 试听成功：${MODES[modeId].voice.label}（${draft.tts.voices[modeId]}）。`
              : draft.tts.enabled
                ? '云端 TTS 这次没有接通，已自动切换为设备 TTS；正式回答也会同样自动回退。'
                : `当前使用设备 TTS 试听：${MODES[modeId].voice.label}。开启云端 TTS 可获得跨设备一致的高保真人声。`,
        });
      },
      onEnd: () => setPreviewingMode((current) => (current === modeId ? null : current)),
      onError: (message) => {
        setPreviewingMode(null);
        setVoiceTestState({ kind: 'error', message });
      },
    });
  };

  const aiStatusTitle = aiDraft.enabled
    ? ai.enabled
      ? '自定义 AI 大脑已开启'
      : '自定义 AI 已填入，保存后生效'
    : ai.enabled
      ? '保存后将切回离线探索引擎'
      : '当前使用星芽离线探索引擎';
  const aiStatusDescription = aiDraft.enabled
    ? ai.enabled
      ? `已连接模型：${ai.model || '未填写'}。回答更开放，遇到网络或额度问题会自动切回离线小芽。`
      : '填写接口地址、模型名称和 API Key 后，点击下方“保存设置”即可开启。测试连接不会自动保存。'
    : ai.enabled
      ? '当前已保存的配置仍在使用中；点击“保存设置”后才会真正关闭自定义 AI。'
      : '离线引擎已支持百科问答、分步解题、英语纠错、笑话谜语和情绪陪伴；联网时还会查询中文百科。开启自定义 AI 后，可以自由聊更多开放话题。';

  return (
    <ModalShell open={open} onClose={onClose} className="settings-modal" ariaLabel="家长中心">
      {!unlocked ? (
        <div className="parent-gate">
          <span className="parent-gate-icon">
            <Icon name="shield" size={27} />
          </span>
          <span className="modal-kicker">
            <Icon name="lock" size={14} />
            家长验证
          </span>
          <h2>欢迎来到家长中心</h2>
          <p>这里可以调整孩子的陪伴偏好、语音设置，以及可选的 AI 大脑。请家长完成下面这道小题后继续。</p>
          <label htmlFor="parent-gate-answer">家长验证：7 × 8 = ?</label>
          <div className="parent-gate-input-row">
            <input
              id="parent-gate-answer"
              aria-label="家长验证答案"
              inputMode="numeric"
              value={gateAnswer}
              onChange={(event) => {
                setGateAnswer(event.target.value.replace(/[^\d]/g, '').slice(0, 3));
                setGateError('');
              }}
              onKeyDown={(event) => event.key === 'Enter' && unlock()}
              placeholder="输入答案"
              autoFocus
            />
            <button type="button" onClick={unlock}>
              进入家长中心
              <Icon name="arrowRight" size={17} />
            </button>
          </div>
          {gateError && <p className="parent-gate-error">{gateError}</p>}
          <div className="parent-gate-note">
            <Icon name="info" size={14} />
            这是防误触验证，不是安全密码；请家长保管好自己的 AI API Key。
          </div>
        </div>
      ) : (
        <div className="settings-content">
          <div className="settings-header">
            <div className="settings-title">
              <span className="settings-title-icon">
                <Icon name="shield" size={22} />
              </span>
              <div>
                <span className="modal-kicker">家长已解锁</span>
                <h2>家长中心</h2>
              </div>
            </div>
            <div className="settings-tabs" role="tablist" aria-label="家长中心分类">
              <button type="button" role="tab" aria-selected={tab === 'companion'} className={tab === 'companion' ? 'is-active' : ''} onClick={() => setTab('companion')}>
                <Icon name="heart" size={16} />
                陪伴偏好
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'voice'}
                className={tab === 'voice' ? 'is-active' : ''}
                onClick={() => {
                  setTab('voice');
                  stopSpeaking();
                  setPreviewingMode(null);
                }}
              >
                <Icon name="volume" size={16} />
                语音引擎
                <span className={`tab-status-dot ${voice.tts.enabled || voice.stt.enabled ? 'is-on' : ''}`} />
              </button>
              <button type="button" role="tab" aria-selected={tab === 'ai'} className={tab === 'ai' ? 'is-active' : ''} onClick={() => setTab('ai')}>
                <Icon name="brain" size={16} />
                AI 大脑
                <span className={`tab-status-dot ${ai.enabled ? 'is-on' : ''}`} />
              </button>
              <button type="button" role="tab" aria-selected={tab === 'data'} className={tab === 'data' ? 'is-active' : ''} onClick={() => setTab('data')}>
                <Icon name="lock" size={16} />
                数据与安全
              </button>
            </div>
          </div>

          {tab === 'companion' && (
            <div className="settings-panel companion-panel">
              <section className="settings-section">
                <div className="settings-section-title">
                  <h3>孩子的小档案</h3>
                  <p>小芽会用这个昵称和年级调整称呼与讲解方式。</p>
                </div>
                <div className="profile-edit-row">
                  <label>
                    <span>昵称</span>
                    <input
                      value={profile.name}
                      maxLength={12}
                      placeholder="小小探索家"
                      onChange={(event) => onUpdateProfile({ ...profile, name: event.target.value.slice(0, 12) })}
                    />
                  </label>
                  <div>
                    <span>年级</span>
                    <div className="settings-grade-picker">
                      {[1, 2, 3, 4, 5, 6].map((grade) => (
                        <button
                          key={grade}
                          type="button"
                          className={profile.grade === grade ? 'is-active' : ''}
                          onClick={() => onUpdateProfile({ ...profile, grade })}
                        >
                          {grade} 年级
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </section>

              <section className="settings-section">
                <div className="settings-section-title">
                  <h3>陪伴方式</h3>
                  <p>所有改动立即生效，并只保存在这台设备。</p>
                </div>
                <div className="toggle-list">
                  <ToggleRow
                    title="自动朗读小芽的回答"
                    description="每次收到回答后，用当前模式专属音色读出来；关闭后仍可点单条消息的“听小芽读”。"
                    checked={settings.autoSpeak}
                    onChange={(checked) => updateSetting('autoSpeak', checked)}
                  />
                  <ToggleRow
                    title="界面提示音效"
                    description="在发送消息、获得星星时播放轻柔提示音，不会突然大声响。"
                    checked={settings.soundEffects}
                    onChange={(checked) => updateSetting('soundEffects', checked)}
                  />
                  <ToggleRow
                    title="减少动态效果"
                    description="减弱漂浮、弹跳和呼吸动画，适合容易分心或对动效敏感的孩子。"
                    checked={settings.reduceMotion}
                    onChange={(checked) => updateSetting('reduceMotion', checked)}
                  />
                </div>
              </section>

              <section className="settings-section">
                <div className="settings-section-title">
                  <h3>每日陪伴目标</h3>
                  <p>目标只用于“今日小任务”的进度提示，不会强制锁屏或限制使用。</p>
                </div>
                <div className="goal-picker">
                  {[10, 15, 20, 30].map((goal) => (
                    <button key={goal} type="button" className={settings.dailyGoal === goal ? 'is-active' : ''} onClick={() => updateSetting('dailyGoal', goal)}>
                      <strong>{goal}</strong>
                      <span>分钟 / 天</span>
                    </button>
                  ))}
                </div>
              </section>

              <section className="settings-section voice-profile-section">
                <div className="settings-section-title">
                  <h3>四种模式，四种声音性格</h3>
                  <p>默认由浏览器 STT/TTS 直接可用；在「语音引擎」配置云端高保真服务后，四种模式会自动切换不同人声、语速、语气与呼吸停顿。</p>
                </div>
                <div className="voice-profile-grid">
                  {MODE_ORDER.map((modeId) => (
                    <div key={modeId} className={`voice-profile-card mode-${modeId}`}>
                      <span className="voice-profile-dot" />
                      <div>
                        <strong>{MODES[modeId].name}</strong>
                        <span>{MODES[modeId].voice.label}</span>
                        <small>{MODES[modeId].voice.timbre}</small>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}

          {tab === 'voice' && (
            <div className="settings-panel voice-engine-panel">
              <div className="voice-engine-overview">
                <div className={`voice-engine-card ${voiceDraft.stt.enabled ? 'is-cloud' : ''}`}>
                  <span className="voice-engine-icon">
                    <Icon name="mic" size={20} />
                  </span>
                  <div>
                    <strong>STT 语音输入</strong>
                    <p>
                      {voiceDraft.stt.enabled
                        ? `录音结束后上传到云端识别，模型：${voiceDraft.stt.model || 'gpt-4o-mini-transcribe'}`
                        : '浏览器实时识别，边说话边显示字幕；无需密钥，默认开箱即用。'}
                    </p>
                  </div>
                  <span className="voice-engine-badge">
                    {voiceDraft.stt.enabled ? '云端精准识别' : '浏览器实时识别'}
                  </span>
                </div>
                <div className={`voice-engine-card ${voiceDraft.tts.enabled ? 'is-cloud' : ''}`}>
                  <span className="voice-engine-icon">
                    <Icon name="volume" size={20} />
                  </span>
                  <div>
                    <strong>TTS 语音输出</strong>
                    <p>
                      {voiceDraft.tts.enabled
                        ? `云端高保真人声，模型：${voiceDraft.tts.model || 'gpt-4o-mini-tts'}；四种模式使用不同音色与语气。`
                        : '设备 TTS 自动朗读，按模式切换音色、语速、音高和句间呼吸停顿。'}
                    </p>
                  </div>
                  <span className="voice-engine-badge">
                    {voiceDraft.tts.enabled ? '云端高保真 TTS' : '设备 TTS'}
                  </span>
                </div>
              </div>

              <section className="settings-section">
                <div className="settings-section-title">
                  <h3>云端高保真 TTS · 更接近真人的实时朗读</h3>
                  <p>使用 OpenAI 兼容的 /audio/speech 接口。接口地址和 API Key 留空时，会自动沿用「AI 大脑」里的配置。</p>
                </div>
                <div className="voice-cloud-card">
                  <div className="voice-cloud-toggle">
                    <div>
                      <strong>启用云端高保真 TTS</strong>
                      <p>回答会按当前模式选择专属人声、语速与语气指导；网络或额度异常时自动回退设备 TTS，不打断聊天。</p>
                    </div>
                    <Switch
                      checked={voiceDraft.tts.enabled}
                      onChange={(checked) => {
                        stopSpeaking();
                        setPreviewingMode(null);
                        updateVoiceDraft((current) => ({
                          ...current,
                          tts: { ...current.tts, enabled: checked },
                        }));
                      }}
                      label="启用云端高保真 TTS"
                    />
                  </div>

                  <div className="voice-form-grid">
                    <label>
                      <span>
                        接口地址 <small>OpenAI 兼容 Base URL，可留空沿用 AI 大脑</small>
                      </span>
                      <input
                        value={voiceDraft.tts.endpoint}
                        onChange={(event) =>
                          updateVoiceDraft((current) => ({
                            ...current,
                            tts: { ...current.tts, endpoint: event.target.value },
                          }))
                        }
                        placeholder={ai.endpoint || 'https://api.openai.com/v1'}
                        autoComplete="off"
                        spellCheck={false}
                      />
                    </label>
                    <label>
                      <span>
                        TTS 模型 <small>支持 instructions 的模型真人感更好</small>
                      </span>
                      <input
                        value={voiceDraft.tts.model}
                        onChange={(event) =>
                          updateVoiceDraft((current) => ({
                            ...current,
                            tts: { ...current.tts, model: event.target.value },
                          }))
                        }
                        placeholder="gpt-4o-mini-tts"
                        autoComplete="off"
                        spellCheck={false}
                      />
                    </label>
                    <label className="voice-key-field">
                      <span>
                        TTS API Key <small>仅保存在本机浏览器，可留空沿用 AI 大脑密钥</small>
                      </span>
                      <div className="voice-key-input">
                        <input
                          type={showVoiceTtsKey ? 'text' : 'password'}
                          value={voiceDraft.tts.apiKey}
                          onChange={(event) =>
                            updateVoiceDraft((current) => ({
                              ...current,
                              tts: { ...current.tts, apiKey: event.target.value },
                            }))
                          }
                          placeholder={ai.apiKey ? '已沿用 AI 大脑中的密钥' : 'sk-…（本地服务可留空）'}
                          autoComplete="off"
                          spellCheck={false}
                        />
                        <button
                          type="button"
                          onClick={() => setShowVoiceTtsKey((value) => !value)}
                          aria-label={showVoiceTtsKey ? '隐藏 TTS API Key' : '显示 TTS API Key'}
                        >
                          <Icon name={showVoiceTtsKey ? 'eyeOff' : 'eye'} size={17} />
                        </button>
                      </div>
                    </label>
                  </div>

                  <div className="voice-mode-map-head">
                    <span>四种模式的人声音色映射</span>
                    <button
                      type="button"
                      onClick={() => {
                        stopSpeaking();
                        setPreviewingMode(null);
                        updateVoiceDraft((current) => ({
                          ...current,
                          tts: { ...current.tts, voices: { ...createDefaultVoiceSettings().tts.voices } },
                        }));
                      }}
                    >
                      恢复默认音色
                    </button>
                  </div>
                  <div className="voice-mode-map-list">
                    {MODE_ORDER.map((modeId) => (
                      <div key={modeId} className={`voice-mode-map-row mode-${modeId}`}>
                        <div className="voice-mode-map-info">
                          <span className="voice-profile-dot" />
                          <div>
                            <strong>
                              {MODES[modeId].name} · {MODES[modeId].voice.label}
                            </strong>
                            <small>{MODES[modeId].voice.timbre}</small>
                          </div>
                        </div>
                        <label>
                          <span>音色 ID</span>
                          <input
                            list="xingya-tts-voice-options"
                            value={voiceDraft.tts.voices[modeId]}
                            onChange={(event) =>
                              updateVoiceDraft((current) => ({
                                ...current,
                                tts: {
                                  ...current.tts,
                                  voices: { ...current.tts.voices, [modeId]: event.target.value },
                                },
                              }))
                            }
                            placeholder={MODES[modeId].voice.cloudVoice}
                            autoComplete="off"
                            spellCheck={false}
                          />
                        </label>
                        <button
                          type="button"
                          className={`voice-preview-button ${previewingMode === modeId ? 'is-playing' : ''}`}
                          onClick={() => previewModeVoice(modeId)}
                        >
                          <Icon name={previewingMode === modeId ? 'stop' : 'play'} size={14} />
                          {previewingMode === modeId ? '停止' : '试听'}
                        </button>
                      </div>
                    ))}
                  </div>
                  <datalist id="xingya-tts-voice-options">
                    {OPENAI_VOICE_OPTIONS.map((voiceName) => (
                      <option key={voiceName} value={voiceName} />
                    ))}
                  </datalist>
                  <p className="voice-cloud-note">
                    <Icon name="sparkles" size={14} />
                    试听会立即使用上面的草稿配置；四种模式分别带有不同的语气指导、语速与句间呼吸停顿。
                  </p>
                </div>
              </section>

              <section className="settings-section">
                <div className="settings-section-title">
                  <h3>云端精准 STT · 更准确地听懂孩子</h3>
                  <p>使用 OpenAI 兼容的 /audio/transcriptions 接口。点击话筒后才开始录音，点“说完了”后上传识别。</p>
                </div>
                <div className="voice-cloud-card">
                  <div className="voice-cloud-toggle">
                    <div>
                      <strong>启用云端精准 STT</strong>
                      <p>单次最多录 30 秒；识别失败会给出提示，并在下次点击话筒时自动回退浏览器语音识别。</p>
                    </div>
                    <Switch
                      checked={voiceDraft.stt.enabled}
                      onChange={(checked) =>
                        updateVoiceDraft((current) => ({
                          ...current,
                          stt: { ...current.stt, enabled: checked },
                        }))
                      }
                      label="启用云端精准 STT"
                    />
                  </div>
                  <div className="voice-form-grid">
                    <label>
                      <span>
                        接口地址 <small>可留空沿用 AI 大脑里的 Base URL</small>
                      </span>
                      <input
                        value={voiceDraft.stt.endpoint}
                        onChange={(event) =>
                          updateVoiceDraft((current) => ({
                            ...current,
                            stt: { ...current.stt, endpoint: event.target.value },
                          }))
                        }
                        placeholder={ai.endpoint || 'https://api.openai.com/v1'}
                        autoComplete="off"
                        spellCheck={false}
                      />
                    </label>
                    <label>
                      <span>
                        STT 模型 <small>例如 gpt-4o-mini-transcribe / whisper-1</small>
                      </span>
                      <input
                        value={voiceDraft.stt.model}
                        onChange={(event) =>
                          updateVoiceDraft((current) => ({
                            ...current,
                            stt: { ...current.stt, model: event.target.value },
                          }))
                        }
                        placeholder="gpt-4o-mini-transcribe"
                        autoComplete="off"
                        spellCheck={false}
                      />
                    </label>
                    <label className="voice-key-field">
                      <span>
                        STT API Key <small>仅保存在本机浏览器，可留空沿用 AI 大脑密钥</small>
                      </span>
                      <div className="voice-key-input">
                        <input
                          type={showVoiceSttKey ? 'text' : 'password'}
                          value={voiceDraft.stt.apiKey}
                          onChange={(event) =>
                            updateVoiceDraft((current) => ({
                              ...current,
                              stt: { ...current.stt, apiKey: event.target.value },
                            }))
                          }
                          placeholder={ai.apiKey ? '已沿用 AI 大脑中的密钥' : 'sk-…（本地服务可留空）'}
                          autoComplete="off"
                          spellCheck={false}
                        />
                        <button
                          type="button"
                          onClick={() => setShowVoiceSttKey((value) => !value)}
                          aria-label={showVoiceSttKey ? '隐藏 STT API Key' : '显示 STT API Key'}
                        >
                          <Icon name={showVoiceSttKey ? 'eyeOff' : 'eye'} size={17} />
                        </button>
                      </div>
                    </label>
                  </div>
                  <p className="voice-cloud-note">
                    <Icon name="info" size={14} />
                    浏览器会按当前模式自动附带语言和场景提示词；服务端需要允许浏览器跨域访问（CORS）。保存后回到聊天页点话筒即可测试。
                  </p>
                </div>
              </section>

              {voiceTestState.kind !== 'idle' && (
                <div className={`ai-result-banner is-${voiceTestState.kind}`}>
                  {voiceTestState.kind === 'loading' && <span className="mini-spinner" />}
                  {voiceTestState.kind === 'ok' && <Icon name="check" size={17} />}
                  {voiceTestState.kind === 'error' && <Icon name="info" size={17} />}
                  <span>{voiceTestState.message}</span>
                </div>
              )}
              {voiceSaveMessage && (
                <div className="ai-result-banner is-ok">
                  <Icon name="check" size={17} />
                  <span>{voiceSaveMessage}</span>
                </div>
              )}

              <div className="ai-actions">
                <button
                  type="button"
                  className="secondary-button"
                  onClick={() => {
                    stopSpeaking();
                    setPreviewingMode(null);
                    setVoiceTestState({ kind: 'idle', message: '' });
                  }}
                >
                  <Icon name="stop" size={17} />
                  停止试听
                </button>
                <button type="button" className="primary-button" onClick={saveVoiceSettings}>
                  <Icon name="check" size={17} />
                  保存语音设置
                </button>
              </div>

              <div className="settings-info-box">
                <Icon name="shield" size={18} />
                <div>
                  <strong>语音隐私与回退机制</strong>
                  <p>
                    星芽是纯静态网站，没有自己的后端，API Key 只保存在当前设备浏览器中。不开启云端语音时，STT 与 TTS 完全使用浏览器/设备自带能力；开启云端后，录音和朗读文本会直接发送给你配置的服务商，请使用支持浏览器 CORS 的接口，不要在公共电脑上保存密钥。
                  </p>
                </div>
              </div>
            </div>
          )}

          {tab === 'ai' && (
            <div className="settings-panel ai-panel">
              <div className={`ai-status-card ${aiDraft.enabled ? 'is-enabled' : ''}`}>
                <span className="ai-status-icon">
                  <Icon name={aiDraft.enabled ? 'brain' : 'sparkles'} size={22} />
                </span>
                <div>
                  <strong>{aiStatusTitle}</strong>
                  <p>{aiStatusDescription}</p>
                </div>
                <Switch
                  checked={aiDraft.enabled}
                  onChange={(checked) => {
                    setAiDraft((current) => ({ ...current, enabled: checked }));
                    setSaveMessage('');
                    setTestState({ kind: 'idle', message: '' });
                  }}
                  label="启用自定义 AI 大脑"
                />
              </div>

              <div className="ai-presets">
                <span>快速填入常用服务</span>
                <div>
                  {aiPresets.map((preset) => (
                    <button key={preset.id} type="button" onClick={() => applyPreset(preset)}>
                      {preset.name}
                    </button>
                  ))}
                </div>
              </div>

              <div className="ai-form">
                <label>
                  <span>
                    接口地址 <small>OpenAI 兼容 Base URL</small>
                  </span>
                  <div className="ai-input-with-icon">
                    <Icon name="globe" size={17} />
                    <input
                      value={aiDraft.endpoint}
                      onChange={(event) => {
                        setAiDraft((current) => ({ ...current, endpoint: event.target.value }));
                        setSaveMessage('');
                      }}
                      placeholder="https://api.openai.com/v1"
                      autoComplete="off"
                      spellCheck={false}
                    />
                  </div>
                </label>
                <label>
                  <span>
                    模型名称 <small>例如 gpt-4.1-mini / deepseek-chat</small>
                  </span>
                  <div className="ai-input-with-icon">
                    <Icon name="sparkles" size={17} />
                    <input
                      value={aiDraft.model}
                      onChange={(event) => {
                        setAiDraft((current) => ({ ...current, model: event.target.value }));
                        setSaveMessage('');
                      }}
                      placeholder="deepseek-chat"
                      autoComplete="off"
                      spellCheck={false}
                    />
                  </div>
                </label>
                <label className="ai-key-field">
                  <span>
                    API Key <small>仅保存在本机浏览器</small>
                  </span>
                  <div className="ai-input-with-icon">
                    <Icon name="key" size={17} />
                    <input
                      type={showKey ? 'text' : 'password'}
                      value={aiDraft.apiKey}
                      onChange={(event) => {
                        setAiDraft((current) => ({ ...current, apiKey: event.target.value }));
                        setSaveMessage('');
                      }}
                      placeholder="sk-…（本地模型可留空）"
                      autoComplete="off"
                      spellCheck={false}
                    />
                    <button type="button" onClick={() => setShowKey((value) => !value)} aria-label={showKey ? '隐藏 API Key' : '显示 API Key'}>
                      <Icon name={showKey ? 'eyeOff' : 'eye'} size={17} />
                    </button>
                  </div>
                </label>
              </div>

              {testState.kind !== 'idle' && (
                <div className={`ai-result-banner is-${testState.kind}`}>
                  {testState.kind === 'loading' && <span className="mini-spinner" />}
                  {testState.kind === 'ok' && <Icon name="check" size={17} />}
                  {testState.kind === 'error' && <Icon name="info" size={17} />}
                  <span>{testState.message}</span>
                </div>
              )}
              {saveMessage && (
                <div className="ai-result-banner is-ok">
                  <Icon name="check" size={17} />
                  <span>{saveMessage}</span>
                </div>
              )}

              <div className="ai-actions">
                <button type="button" className="secondary-button" onClick={testConnection} disabled={testState.kind === 'loading'}>
                  <Icon name="wifi" size={17} />
                  {testState.kind === 'loading' ? '正在测试…' : '测试连接'}
                </button>
                <button type="button" className="primary-button" onClick={saveAI}>
                  <Icon name="check" size={17} />
                  保存设置
                </button>
              </div>

              <div className="settings-info-box">
                <Icon name="shield" size={18} />
                <div>
                  <strong>密钥安全与使用说明</strong>
                  <p>
                    API Key 只保存在当前设备的浏览器本地存储中，不会发送到星芽自己的服务器（星芽是纯静态网站，没有后端）。请使用服务商允许浏览器直连（CORS）的接口，不要在公共电脑上保存密钥。开启 AI 后，孩子的提问会直接发送给你配置的模型服务商。
                  </p>
                </div>
              </div>
            </div>
          )}

          {tab === 'data' && (
            <div className="settings-panel data-panel">
              <div className="stats-grid">
                <div className="stat-card">
                  <span className="stat-icon stat-icon-star">
                    <Icon name="star" size={20} />
                  </span>
                  <strong>{stats.stars}</strong>
                  <span>收集的星星</span>
                </div>
                <div className="stat-card">
                  <span className="stat-icon stat-icon-chat">
                    <Icon name="chat" size={20} />
                  </span>
                  <strong>{stats.totalChats}</strong>
                  <span>累计对话轮数</span>
                </div>
                <div className="stat-card">
                  <span className="stat-icon stat-icon-mic">
                    <Icon name="mic" size={20} />
                  </span>
                  <strong>{stats.voiceChats}</strong>
                  <span>语音开聊次数</span>
                </div>
                <div className="stat-card">
                  <span className="stat-icon stat-icon-flame">
                    <Icon name="flame" size={20} />
                  </span>
                  <strong>{stats.streak}</strong>
                  <span>连续陪伴天数</span>
                </div>
              </div>

              <section className="settings-section">
                <div className="settings-section-title">
                  <h3>星芽如何保护孩子</h3>
                  <p>把“最小必要”写进产品，而不是藏在小字里。</p>
                </div>
                <div className="safety-feature-grid">
                  <div>
                    <span>
                      <Icon name="shield" size={19} />
                    </span>
                    <strong>数据留在本机</strong>
                    <p>对话、昵称、星星和偏好只存在当前浏览器；没有账号系统，不上传成长记录。</p>
                  </div>
                  <div>
                    <span>
                      <Icon name="mic" size={19} />
                    </span>
                    <strong>麦克风按需开启</strong>
                    <p>只有点击话筒后才请求语音识别，不后台监听；不请求摄像头、定位或通讯录。启用云端 STT 时，单次录音只发送给家长配置的服务商。</p>
                  </div>
                  <div>
                    <span>
                      <Icon name="heart" size={19} />
                    </span>
                    <strong>适龄安全边界</strong>
                    <p>不索取真实姓名、学校、住址、照片；遇到自伤、欺凌或陌生人索要隐私时，会明确引导找可信任的大人。</p>
                  </div>
                  <div>
                    <span>
                      <Icon name="globe" size={19} />
                    </span>
                    <strong>无广告、无外链社交</strong>
                    <p>没有广告、充值、陌生人聊天和站外跳转；只有家长主动配置的 AI 服务会收到提问。</p>
                  </div>
                </div>
              </section>

              <section className="settings-section">
                <div className="settings-section-title">
                  <h3>本机数据管理</h3>
                  <p>你可以随时导出或彻底清除星芽保存在这台设备上的数据。</p>
                </div>
                <div className="data-actions">
                  <button type="button" className="secondary-button" onClick={onExportData}>
                    <Icon name="download" size={17} />
                    导出本机数据（JSON）
                  </button>
                  <button
                    type="button"
                    className="danger-button"
                    onClick={() => {
                      if (window.confirm('确定要清除本机的全部星芽数据吗？对话记录、星星、徽章和 AI 设置都会被删除，且无法恢复。')) {
                        onResetData();
                      }
                    }}
                  >
                    <Icon name="trash" size={17} />
                    清除全部本机数据
                  </button>
                </div>
              </section>

              <div className="settings-info-box version-box">
                <Icon name="info" size={18} />
                <div>
                  <strong>关于星芽 1.1.0</strong>
                  <p>
                    纯静态 PWA：无需安装服务器，可部署在 GitHub Pages。模式开场白由腾讯云 MiniMax 语音大模型合成，场景插画由腾讯混元图像大模型生成；语音输入支持浏览器 STT 与云端精准 STT，语音输出支持设备 TTS 与云端高保真 TTS，四种模式自动切换人声、语速与语气。开启自定义 AI 后由你配置的大模型生成回答。
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </ModalShell>
  );
}
