import type { AISettings, EngineReply, Message, ModeId, Profile } from '../types';
import { MODES } from '../data/modes';

export interface AskAIOptions {
  mode: ModeId;
  input: string;
  history: Message[];
  profile: Profile;
  settings: AISettings;
  signal?: AbortSignal;
}

function endpointToChatUrl(endpoint: string) {
  const base = endpoint.trim().replace(/\/+$/, '');
  if (base.endsWith('/chat/completions')) return base;
  return `${base}/chat/completions`;
}

function stripMarkdown(text: string) {
  return text
    .replace(/^```[\s\S]*?\n|```$/g, '')
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/__(.*?)__/g, '$1')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function buildSystemPrompt(mode: ModeId, profile: Profile) {
  const base = MODES[mode].systemPrompt;
  const grade = Math.min(6, Math.max(1, profile.grade || 3));
  const name = profile.name?.trim() ? `孩子的昵称是“${profile.name.trim()}”。` : '';
  return [
    base,
    `${name}孩子大约读小学 ${grade} 年级，请匹配这个年龄段的词汇和认知水平。`,
    '始终使用健康、适龄、尊重、鼓励的语言。不索取真实姓名、学校、住址、电话、照片等隐私；不引导线下见面或站外联系；不生成暴力、色情、恐怖、歧视、危险挑战或商业广告内容。',
    '输出只保留适合直接朗读的纯文本，不要使用 Markdown 标题、表格、代码块或表情符号堆砌。',
  ].join('\n');
}

function followUpsFor(mode: ModeId): string[] {
  switch (mode) {
    case 'explore':
      return ['还能再告诉我一个有趣的事实吗？', '为什么会这样呢？'];
    case 'english':
      return ['Can we practice one more sentence?', 'Why do we say that?'];
    case 'homework':
      return ['再给我出一道类似的题', '这一步为什么要这样做？'];
    default:
      return ['然后呢？', '再讲一个吧！'];
  }
}

export async function askAI(options: AskAIOptions): Promise<EngineReply> {
  const { mode, input, history, profile, settings, signal } = options;
  if (!settings.endpoint.trim() || !settings.model.trim()) {
    throw new Error('还没有填写 AI 接口地址和模型名称');
  }

  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), 28000);
  const abort = () => controller.abort();
  signal?.addEventListener('abort', abort, { once: true });

  try {
    const recent = history
      .filter((message) => message.id !== 'welcome' && !message.id.startsWith('welcome-'))
      .slice(-8)
      .map((message) => ({ role: message.role, content: message.text }));

    const response = await fetch(endpointToChatUrl(settings.endpoint), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(settings.apiKey.trim() ? { Authorization: `Bearer ${settings.apiKey.trim()}` } : {}),
      },
      body: JSON.stringify({
        model: settings.model.trim(),
        messages: [
          { role: 'system', content: buildSystemPrompt(mode, profile) },
          ...recent,
          { role: 'user', content: input },
        ],
        temperature: mode === 'homework' ? 0.2 : 0.65,
        max_tokens: 620,
        stream: false,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      let detail = '';
      try {
        const payload = await response.json();
        detail = payload?.error?.message || payload?.message || '';
      } catch {
        detail = await response.text().catch(() => '');
      }
      const suffix = detail ? `：${String(detail).slice(0, 120)}` : '';
      if (response.status === 401 || response.status === 403) {
        throw new Error(`API Key 或权限校验没有通过${suffix}`);
      }
      if (response.status === 404) {
        throw new Error(`接口地址或模型名可能不对${suffix}`);
      }
      if (response.status === 429) {
        throw new Error(`请求有点频繁或额度不足${suffix}`);
      }
      throw new Error(`AI 服务返回了 ${response.status}${suffix}`);
    }

    const data = await response.json();
    const rawContent = data?.choices?.[0]?.message?.content ?? data?.choices?.[0]?.text ?? data?.output_text ?? '';
    const content = Array.isArray(rawContent)
      ? rawContent.map((part: { text?: string }) => part?.text ?? '').join('')
      : String(rawContent);
    const cleaned = stripMarkdown(content);
    if (!cleaned) throw new Error('AI 服务没有返回可朗读的内容');

    return {
      text: cleaned,
      followUps: followUpsFor(mode),
      source: 'ai',
    };
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      throw new Error('等待 AI 回复超时了');
    }
    if (error instanceof TypeError) {
      throw new Error('网络没有连通，或该接口不允许网页直接访问（CORS）');
    }
    throw error;
  } finally {
    window.clearTimeout(timeout);
    signal?.removeEventListener('abort', abort);
  }
}

export async function testAIConnection(settings: AISettings): Promise<{ ok: true; model: string } | { ok: false; error: string }> {
  try {
    if (!settings.endpoint.trim() || !settings.model.trim()) {
      return { ok: false, error: '请先填写接口地址和模型名称。' };
    }
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 18000);
    try {
      const response = await fetch(endpointToChatUrl(settings.endpoint), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(settings.apiKey.trim() ? { Authorization: `Bearer ${settings.apiKey.trim()}` } : {}),
        },
        body: JSON.stringify({
          model: settings.model.trim(),
          messages: [{ role: 'user', content: '请只回复两个字母：OK' }],
          max_tokens: 12,
          temperature: 0,
          stream: false,
        }),
        signal: controller.signal,
      });
      if (!response.ok) {
        let detail = '';
        try {
          const payload = await response.json();
          detail = payload?.error?.message || payload?.message || '';
        } catch {
          detail = await response.text().catch(() => '');
        }
        return {
          ok: false,
          error: `连接失败（${response.status}）${detail ? `：${String(detail).slice(0, 100)}` : ''}`,
        };
      }
      return { ok: true, model: settings.model.trim() };
    } finally {
      window.clearTimeout(timer);
    }
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') {
      return { ok: false, error: '连接超时，请检查网络或接口地址。' };
    }
    if (error instanceof TypeError) {
      return { ok: false, error: '连接被拦截：请检查接口地址、网络，或服务是否支持浏览器跨域（CORS）。' };
    }
    return { ok: false, error: error instanceof Error ? error.message : '连接测试失败。' };
  }
}
