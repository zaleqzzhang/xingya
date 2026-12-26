import { expect, test, type Page } from '@playwright/test';

const MOCK_SPEECH_SCRIPT = `
  window.__mockSpeechText = '切换到英语模式';
  window.SpeechRecognition = class {
    constructor() {
      this.lang = '';
      this.continuous = false;
      this.interimResults = true;
      this.maxAlternatives = 1;
      this.onstart = null;
      this.onresult = null;
      this.onerror = null;
      this.onend = null;
      this.onnomatch = null;
    }
    start() {
      if (this.onstart) this.onstart();
      setTimeout(() => {
        const transcript = window.__mockSpeechText || '';
        const result = [{ transcript, confidence: 0.99 }];
        result.isFinal = true;
        const results = [result];
        results.length = 1;
        if (this.onresult) this.onresult({ resultIndex: 0, results });
      }, 90);
      setTimeout(() => {
        if (this.onend) this.onend();
      }, 160);
    }
    stop() {
      if (this.onend) this.onend();
    }
    abort() {}
  };
`;

async function seedProfile(page: Page, name = '小宇') {
  await page.addInitScript(
    ({ profileName }) => {
      if (!localStorage.getItem('xingya.v1.onboarded')) {
        localStorage.setItem('xingya.v1.onboarded', '1');
        localStorage.setItem('xingya.v1.profile', JSON.stringify({ name: profileName, grade: 3 }));
      }
    },
    { profileName: name },
  );
}

function silentWav(durationMs = 180) {
  const sampleRate = 8000;
  const samples = Math.floor((sampleRate * durationMs) / 1000);
  const buffer = Buffer.alloc(44 + samples);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + samples, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate, 28);
  buffer.writeUInt16LE(1, 32);
  buffer.writeUInt16LE(8, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(samples, 40);
  buffer.fill(128, 44);
  return buffer;
}

test('first visit onboarding creates a nickname and enters the app', async ({ page }) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: '怎么称呼你呀？' })).toBeVisible();
  await page.locator('#onboarding-name').fill('小宇');
  await page.locator('.grade-picker button').nth(2).click();
  await page.getByRole('button', { name: /出发，认识小芽/ }).click();
  await expect(page.locator('.topbar-kicker')).toContainText('小宇');
  const stored = await page.evaluate(() => ({
    onboarded: localStorage.getItem('xingya.v1.onboarded'),
    profile: JSON.parse(localStorage.getItem('xingya.v1.profile') || '{}'),
  }));
  expect(stored.onboarded).toBe('1');
  expect(stored.profile).toEqual({ name: '小宇', grade: 3 });
});

test('all four page-switched modes answer with rich, mode-specific cards', async ({ page }) => {
  await seedProfile(page);
  await page.goto('/?mode=explore', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('#mode-hero-title')).toContainText('把“为什么”');
  await page.locator('.auto-speak-toggle').click();

  await page.locator('.right-rail .topic-item').first().click();
  await expect(page.locator('.assistant-bubble').last()).toContainText('大气层');
  await expect(page.locator('.assistant-bubble').last()).toContainText('折射');

  const composer = page.locator('.composer textarea');
  await composer.fill('月亮为什么跟着我走？');
  await composer.press('Enter');
  await expect(page.locator('.assistant-bubble').last()).toContainText('运动视差');

  await page.locator('.sidebar .mode-nav-item.mode-english').click();
  await expect(page.locator('#mode-hero-title')).toContainText('大胆开口');
  await expect(page.locator('.toast, .app-toast').last()).toContainText('英语口语');
  await page.locator('.quick-prompt-chip').first().click();
  await expect(page.locator('.assistant-bubble').last()).toContainText('What’s your favorite animal?');
  await expect(page.locator('.assistant-bubble').last().locator('.vocab-card').first()).toContainText('panda');
  await composer.fill('My favorite animal is the panda because it is cute.');
  await composer.press('Enter');
  await expect(page.locator('.assistant-bubble').last()).toContainText('panda');
  await expect(page.locator('.assistant-bubble').last()).toContainText('wonderful');

  await page.locator('.sidebar .mode-nav-item.mode-homework').click();
  await expect(page.locator('#mode-hero-title')).toContainText('不直接给答案');
  await composer.fill('解方程：2x + 5 = 17');
  await composer.press('Enter');
  await expect(page.locator('.assistant-bubble').last()).toContainText('x = 6');
  await expect(page.locator('.assistant-bubble').last().locator('.answer-card')).toContainText('x = 6');
  await expect(page.locator('.assistant-bubble').last().locator('.message-steps li')).toHaveCount(3);

  await page.locator('.sidebar .mode-nav-item.mode-buddy').click();
  await expect(page.locator('#mode-hero-title')).toContainText('快乐的事');
  await composer.fill('讲个笑话吧！');
  await composer.press('Enter');
  await expect(page.locator('.assistant-bubble').last()).toContainText('……先憋住别笑……');
  await composer.fill('来个脑筋急转弯，考考我！');
  await composer.press('Enter');
  await expect(page.locator('.assistant-bubble').last().locator('.quiz-card')).toBeVisible();
  await page.locator('.assistant-bubble').last().getByRole('button', { name: '看答案' }).click();
  await expect(page.locator('.assistant-bubble').last().locator('.quiz-answer')).toBeVisible();

  const stats = await page.evaluate(() => JSON.parse(localStorage.getItem('xingya.v1.stats') || '{}'));
  expect(stats.totalChats).toBeGreaterThanOrEqual(6);
  expect(stats.stars).toBeGreaterThanOrEqual(12);
  expect(stats.modesEverUsed.sort()).toEqual(['buddy', 'english', 'explore', 'homework']);
  expect(stats.badges).toContain('four-modes');
});

test('parent gate protects settings and custom AI configuration persists locally', async ({ page }) => {
  await seedProfile(page);
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.locator('.sidebar-settings-button').click();
  await expect(page.getByRole('heading', { name: '欢迎来到家长中心' })).toBeVisible();

  await page.locator('#parent-gate-answer').fill('55');
  await page.getByRole('button', { name: /进入家长中心/ }).click();
  await expect(page.locator('.parent-gate-error')).toContainText('答案还不对');
  await page.locator('#parent-gate-answer').fill('56');
  await page.getByRole('button', { name: /进入家长中心/ }).click();
  await expect(page.locator('.settings-title')).toContainText('家长中心');

  await page.getByRole('tab', { name: /AI 大脑/ }).click();
  await page.getByRole('button', { name: 'DeepSeek' }).click();
  await expect(page.locator('.ai-form input').nth(0)).toHaveValue('https://api.deepseek.com/v1');
  await expect(page.locator('.ai-form input').nth(1)).toHaveValue('deepseek-chat');
  await page.getByRole('button', { name: /保存设置/ }).click();
  await expect(page.locator('.ai-result-banner')).toContainText('自定义 AI 大脑已开启');

  const ai = await page.evaluate(() => JSON.parse(localStorage.getItem('xingya.v1.ai') || '{}'));
  expect(ai.enabled).toBe(true);
  expect(ai.endpoint).toBe('https://api.deepseek.com/v1');
  expect(ai.model).toBe('deepseek-chat');

  await page.getByRole('tab', { name: /数据与安全/ }).click();
  await expect(page.locator('.safety-feature-grid')).toContainText('数据留在本机');
  await expect(page.locator('.safety-feature-grid')).toContainText('麦克风按需开启');
  await page.locator('.modal-close-button').click();
  await expect(page.locator('.settings-modal')).toHaveCount(0);
});

test('install dialog previews desktop app and opens the compact widget window', async ({ page }) => {
  await seedProfile(page);
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.locator('.sidebar-install-button').click();
  await expect(page.getByRole('heading', { name: '让小芽住进你的桌面' })).toBeVisible();
  await expect(page.locator('.install-step-card')).toHaveCount(3);
  await page.getByRole('tab', { name: /桌面组件/ }).click();
  await expect(page.locator('.widget-preview-card')).toContainText('今日一问');
  const popupPromise = page.waitForEvent('popup');
  await page.locator('.install-primary-button.widget-primary').click();
  const popup = await popupPromise;
  await popup.waitForLoadState('domcontentloaded');
  expect(popup.url()).toContain('widget.html?mode=explore');
  await expect(popup.locator('.widget-page')).toBeVisible();
  await popup.close();
});

test('mobile layout, page switching, voice mode switching and voice chat work end to end', async ({ browser }) => {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  await page.addInitScript(MOCK_SPEECH_SCRIPT);
  await seedProfile(page);
  await page.goto('/', { waitUntil: 'domcontentloaded' });

  await expect(page.locator('.mobile-nav')).toBeVisible();
  await expect(page.locator('.sidebar')).toBeHidden();
  const overflow = await page.evaluate(() => ({ scrollWidth: document.documentElement.scrollWidth, clientWidth: document.documentElement.clientWidth }));
  expect(overflow.scrollWidth).toBeLessThanOrEqual(overflow.clientWidth);

  await page.locator('.mobile-nav-item.mode-english').click();
  await expect(page.locator('#mode-hero-title')).toContainText('大胆开口');
  await page.locator('.mobile-nav-item.mode-explore').click();
  await expect(page.locator('#mode-hero-title')).toContainText('把“为什么”');
  await page.locator('.auto-speak-toggle').click();

  await page.evaluate(() => {
    (window as unknown as { __mockSpeechText: string }).__mockSpeechText = '切换到英语模式';
  });
  await page.locator('.composer-mic-button').click();
  await expect(page.locator('.voice-overlay')).toBeVisible();
  await expect(page.locator('#mode-hero-title')).toContainText('大胆开口');
  await expect(page.locator('.voice-overlay')).toHaveCount(0);

  await page.evaluate(() => {
    (window as unknown as { __mockSpeechText: string }).__mockSpeechText = 'I like pandas.';
  });
  await page.locator('.composer-mic-button').click();
  await expect(page.locator('.user-bubble').last()).toContainText('I like pandas.');
  await expect(page.locator('.assistant-bubble').last()).toContainText('panda');
  const stats = await page.evaluate(() => JSON.parse(localStorage.getItem('xingya.v1.stats') || '{}'));
  expect(stats.voiceChats).toBe(1);
  await context.close();
});

test('compact widget sends messages and switches mode by voice', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 440, height: 760 } });
  const page = await context.newPage();
  await page.addInitScript(MOCK_SPEECH_SCRIPT);
  await page.goto('/widget.html?mode=buddy', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.widget-hero-kicker')).toContainText('快乐搭子');
  await page.locator('.widget-mode-tabs button.mode-homework').click();
  await expect(page.locator('.widget-hero-kicker')).toContainText('思路点亮老师');
  await page.locator('.widget-composer input').fill('25 × 4 + 18 怎么算？');
  await page.locator('.widget-composer form button').click();
  await expect(page.locator('.widget-chat')).toContainText('118');
  await expect(page.locator('.widget-answer-pill').last()).toContainText('答案：118');

  await page.evaluate(() => {
    (window as unknown as { __mockSpeechText: string }).__mockSpeechText = '切换到探索模式';
  });
  await page.locator('.widget-mic-button').click();
  await expect(page.locator('.voice-overlay')).toBeVisible();
  await expect(page.locator('.widget-hero-kicker')).toContainText('好奇心领航员');
  await expect(page.locator('.voice-overlay')).toHaveCount(0);
  await context.close();
});

test('voice engine settings save per-mode cloud voices and preview high-fidelity TTS', async ({ page }) => {
  await seedProfile(page);
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await page.locator('.sidebar-settings-button').click();
  await page.locator('#parent-gate-answer').fill('56');
  await page.getByRole('button', { name: /进入家长中心/ }).click();
  await page.getByRole('tab', { name: /语音引擎/ }).click();

  await expect(page.locator('.voice-engine-overview')).toContainText('STT 语音输入');
  await expect(page.locator('.voice-engine-overview')).toContainText('TTS 语音输出');
  await expect(page.locator('.voice-engine-overview')).toContainText('浏览器实时识别');
  await expect(page.locator('.voice-engine-overview')).toContainText('设备 TTS');

  const cloudCards = page.locator('.voice-cloud-card');
  await cloudCards.nth(0).getByRole('switch', { name: '启用云端高保真 TTS' }).click();
  const ttsInputs = cloudCards.nth(0).locator('.voice-form-grid input');
  await ttsInputs.nth(0).fill('https://voice.example.test/v1');
  await ttsInputs.nth(1).fill('gpt-4o-mini-tts');
  await ttsInputs.nth(2).fill('test-tts-key');

  const modeRows = page.locator('.voice-mode-map-row');
  await expect(modeRows).toHaveCount(4);
  await expect(modeRows.nth(0).locator('input')).toHaveValue('nova');
  await expect(modeRows.nth(1).locator('input')).toHaveValue('shimmer');
  await expect(modeRows.nth(2).locator('input')).toHaveValue('sage');
  await expect(modeRows.nth(3).locator('input')).toHaveValue('echo');
  await modeRows.nth(0).locator('input').fill('coral');

  await cloudCards.nth(1).getByRole('switch', { name: '启用云端精准 STT' }).click();
  const sttInputs = cloudCards.nth(1).locator('.voice-form-grid input');
  await sttInputs.nth(0).fill('https://voice.example.test/v1');
  await sttInputs.nth(1).fill('gpt-4o-mini-transcribe');
  await sttInputs.nth(2).fill('test-stt-key');

  let ttsPayload: Record<string, unknown> = {};
  let ttsAuthorization = '';
  await page.route('https://voice.example.test/v1/audio/speech', async (route) => {
    ttsPayload = route.request().postDataJSON() as Record<string, unknown>;
    ttsAuthorization = route.request().headers().authorization || '';
    await route.fulfill({
      status: 200,
      contentType: 'audio/wav',
      body: silentWav(),
    });
  });

  await modeRows.nth(0).getByRole('button', { name: /试听/ }).click();
  await expect.poll(() => ttsPayload?.voice).toBe('coral');
  expect(ttsPayload).toMatchObject({
    model: 'gpt-4o-mini-tts',
    voice: 'coral',
    response_format: 'mp3',
  });
  expect(String(ttsPayload.instructions || '')).toContain('邻家姐姐');
  expect(ttsAuthorization).toBe('Bearer test-tts-key');
  await expect(page.locator('.ai-result-banner')).toContainText('云端高保真 TTS 试听成功');

  await page.getByRole('button', { name: /保存语音设置/ }).click();
  await expect(page.locator('.ai-result-banner').last()).toContainText('已保存');
  await expect(page.locator('.voice-engine-overview')).toContainText('云端精准识别');
  await expect(page.locator('.voice-engine-overview')).toContainText('云端高保真 TTS');

  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('xingya.v1.voice') || '{}'));
  expect(stored.tts.enabled).toBe(true);
  expect(stored.tts.endpoint).toBe('https://voice.example.test/v1');
  expect(stored.tts.voices).toEqual({
    explore: 'coral',
    english: 'shimmer',
    homework: 'sage',
    buddy: 'echo',
  });
  expect(stored.stt.enabled).toBe(true);
  expect(stored.stt.model).toBe('gpt-4o-mini-transcribe');
});

test('cloud STT records once, uploads audio and handles a spoken mode switch', async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 860 } });
  const page = await context.newPage();
  await page.addInitScript(() => {
    if (!localStorage.getItem('xingya.v1.onboarded')) {
      localStorage.setItem('xingya.v1.onboarded', '1');
      localStorage.setItem('xingya.v1.profile', JSON.stringify({ name: '小宇', grade: 3 }));
    }
    localStorage.setItem(
      'xingya.v1.voice',
      JSON.stringify({
        stt: {
          enabled: true,
          endpoint: 'https://voice.example.test/v1',
          apiKey: 'test-stt-key',
          model: 'gpt-4o-mini-transcribe',
        },
      }),
    );
    Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
      configurable: true,
      value: async () => ({ getTracks: () => [{ stop() {} }] }),
    });
    class MockMediaRecorder {
      static isTypeSupported(type: string) {
        return type === 'audio/webm';
      }
      state = 'inactive';
      mimeType: string;
      ondataavailable: ((event: { data: Blob }) => void) | null = null;
      onstop: (() => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(_stream: unknown, options?: { mimeType?: string }) {
        this.mimeType = options?.mimeType || 'audio/webm';
      }
      start() {
        this.state = 'recording';
      }
      stop() {
        if (this.state === 'inactive') return;
        this.state = 'inactive';
        this.ondataavailable?.({
          data: new Blob([new Uint8Array(1024)], { type: this.mimeType }),
        });
        setTimeout(() => this.onstop?.(), 15);
      }
    }
    Object.defineProperty(window, 'MediaRecorder', {
      configurable: true,
      value: MockMediaRecorder,
    });
  });

  let uploadHeaders: Record<string, string> = {};
  let uploadBody = '';
  await page.route('https://voice.example.test/v1/audio/transcriptions', async (route) => {
    uploadHeaders = route.request().headers();
    uploadBody = route.request().postDataBuffer()?.toString('latin1') || route.request().postData() || '';
    await new Promise((resolve) => setTimeout(resolve, 120));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({ text: '切换到作业模式' }),
    });
  });

  await page.goto('/?mode=explore', { waitUntil: 'domcontentloaded' });
  await page.locator('.composer-mic-button').click();
  const overlay = page.locator('.voice-overlay');
  await expect(overlay).toBeVisible();
  await expect(overlay.locator('.voice-engine-pill')).toContainText('云端 STT');
  await expect(overlay.locator('.voice-listening-label')).toContainText('小芽正在认真听');
  await expect(overlay.getByRole('button', { name: /说完了/ })).toBeEnabled();

  await overlay.getByRole('button', { name: /说完了/ }).click();
  await expect(overlay.locator('.voice-listening-label')).toContainText('小芽正在识别语音');
  await expect(overlay.getByRole('button', { name: /正在识别/ })).toBeDisabled();
  await expect(page.locator('#mode-hero-title')).toContainText('不直接给答案');
  await expect(overlay).toHaveCount(0);

  expect(uploadHeaders.authorization).toBe('Bearer test-stt-key');
  expect(uploadHeaders['content-type']).toContain('multipart/form-data');
  expect(uploadBody).toContain('name="file"');
  expect(uploadBody).toContain('name="model"');
  expect(uploadBody).toContain('gpt-4o-mini-transcribe');
  expect(uploadBody).toContain('name="language"');
  expect(uploadBody).toContain('name="prompt"');
  await context.close();
});

test('PWA manifest, service worker and offline fallback are available', async ({ page, request }) => {
  await seedProfile(page);
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.app-shell')).toBeVisible();
  const manifestResponse = await request.get('/manifest.webmanifest');
  expect(manifestResponse.ok()).toBe(true);
  const manifest = await manifestResponse.json();
  expect(manifest.short_name).toBe('星芽');
  expect(manifest.display).toBe('standalone');
  expect(manifest.shortcuts).toHaveLength(4);
  expect(manifest.widgets).toHaveLength(1);

  const iconResponse = await request.get('/icons/icon-512.png');
  expect(iconResponse.ok()).toBe(true);
  const ready = await page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    return Boolean(registration.active);
  });
  expect(ready).toBe(true);

  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('.app-shell')).toBeVisible();
  await page.context().setOffline(true);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('.app-shell')).toBeVisible();
  await expect(page.locator('#mode-hero-title')).toBeVisible();
  await page.context().setOffline(false);
});
