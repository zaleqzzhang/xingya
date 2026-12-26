import { useCallback, useEffect, useRef, useState } from 'react';
import type { ResolvedCloudSTT } from '../lib/voice';
import type { VoiceEngine } from '../types';

interface RecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface RecognitionResult {
  isFinal: boolean;
  length: number;
  [index: number]: RecognitionAlternative;
}

interface RecognitionEvent {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: RecognitionResult;
  };
}

interface RecognitionErrorEvent {
  error: string;
  message?: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: RecognitionEvent) => void) | null;
  onerror: ((event: RecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  onnomatch: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type RecognitionConstructor = new () => SpeechRecognitionLike;

function getRecognitionConstructor(): RecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const candidate = window as unknown as {
    SpeechRecognition?: RecognitionConstructor;
    webkitSpeechRecognition?: RecognitionConstructor;
  };
  return candidate.SpeechRecognition || candidate.webkitSpeechRecognition || null;
}

function getMediaSupport() {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const mediaDevices = navigator.mediaDevices as MediaDevices | undefined;
  return Boolean(
    mediaDevices &&
      typeof mediaDevices.getUserMedia === 'function' &&
      typeof MediaRecorder !== 'undefined' &&
      typeof FormData !== 'undefined',
  );
}

function friendlyRecognitionError(code: string) {
  switch (code) {
    case 'not-allowed':
    case 'service-not-allowed':
      return '麦克风权限没有打开。请在浏览器地址栏允许使用麦克风，再试一次。';
    case 'no-speech':
      return '没有听到声音，再点一下小话筒试试。';
    case 'audio-capture':
      return '没有找到可用的麦克风，请检查设备设置，或者用文字输入。';
    case 'network':
      return '语音识别需要网络连接，请检查网络，或者直接用文字输入。';
    case 'language-not-supported':
      return '当前浏览器暂不支持这种语言的语音识别，请换用 Chrome 或 Edge。';
    case 'aborted':
      return '';
    default:
      return '语音识别刚刚走神了，请再试一次，或者用文字输入。';
  }
}

function friendlyMicrophoneError(error: unknown) {
  const name = error instanceof DOMException ? error.name : '';
  if (name === 'NotAllowedError' || name === 'SecurityError') {
    return '麦克风权限没有打开。请在浏览器地址栏允许使用麦克风，再试一次。';
  }
  if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
    return '没有找到可用的麦克风，请检查设备设置，或者用文字输入。';
  }
  if (name === 'NotReadableError' || name === 'TrackStartError') {
    return '麦克风正被其他程序占用，关掉占用它的程序后再试一次。';
  }
  return '麦克风刚刚没有启动成功，请检查设备设置后再试一次。';
}

function chooseRecorderMimeType() {
  if (typeof MediaRecorder === 'undefined' || typeof MediaRecorder.isTypeSupported !== 'function') return '';
  const candidates = [
    'audio/webm;codecs=opus',
    'audio/webm',
    'audio/mp4',
    'audio/ogg;codecs=opus',
  ];
  return candidates.find((type) => MediaRecorder.isTypeSupported(type)) || '';
}

function extensionForMimeType(mimeType: string) {
  const normalized = mimeType.toLowerCase();
  if (normalized.includes('mp4') || normalized.includes('m4a') || normalized.includes('aac')) return 'm4a';
  if (normalized.includes('ogg')) return 'ogg';
  if (normalized.includes('wav')) return 'wav';
  return 'webm';
}

function describeCloudSttError(status: number) {
  if (status === 401 || status === 403) return '密钥无效或没有权限';
  if (status === 404) return '接口地址或模型名称不正确';
  if (status === 413) return '录音太长，超过了服务限制';
  if (status === 429) return '请求太频繁或额度不足';
  if (status >= 500) return '语音服务暂时繁忙';
  return `服务返回了 HTTP ${status}`;
}

export interface UseSpeechRecognitionOptions {
  onFinal: (transcript: string) => void;
  onError?: (message: string) => void;
  onInterim?: (transcript: string) => void;
  cloudSTT?: ResolvedCloudSTT | null;
  sttPrompt?: string;
}

export function useSpeechRecognition({
  onFinal,
  onError,
  onInterim,
  cloudSTT,
  sttPrompt,
}: UseSpeechRecognitionOptions) {
  const [browserSupported] = useState(() => Boolean(getRecognitionConstructor()));
  const [mediaSupported] = useState(() => getMediaSupport());
  const [listening, setListening] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [interim, setInterim] = useState('');
  const [engine, setEngine] = useState<VoiceEngine | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const cloudAbortRef = useRef<AbortController | null>(null);
  const cloudFailedRef = useRef(false);
  const recordTimerRef = useRef<number | null>(null);
  const activeLangRef = useRef('zh-CN');
  const activeEngineRef = useRef<VoiceEngine | null>(null);
  const sessionRef = useRef(0);
  const manualStopRef = useRef(false);
  const deliveredFinalRef = useRef(false);

  const finalRef = useRef(onFinal);
  const errorRef = useRef(onError);
  const interimCallbackRef = useRef(onInterim);
  const cloudSTTRef = useRef(cloudSTT);
  const sttPromptRef = useRef(sttPrompt);
  const cloudConfigKey = cloudSTT ? `${cloudSTT.endpoint}|${cloudSTT.model}|${cloudSTT.apiKey}` : '';
  const lastCloudConfigKeyRef = useRef(cloudConfigKey);

  useEffect(() => {
    finalRef.current = onFinal;
    errorRef.current = onError;
    interimCallbackRef.current = onInterim;
    cloudSTTRef.current = cloudSTT;
    sttPromptRef.current = sttPrompt;
  }, [onFinal, onError, onInterim, cloudSTT, sttPrompt]);

  useEffect(() => {
    if (lastCloudConfigKeyRef.current !== cloudConfigKey) {
      lastCloudConfigKeyRef.current = cloudConfigKey;
      cloudFailedRef.current = false;
    }
  }, [cloudConfigKey]);

  const clearRecordTimer = useCallback(() => {
    if (recordTimerRef.current !== null) {
      window.clearTimeout(recordTimerRef.current);
      recordTimerRef.current = null;
    }
  }, []);

  const releaseStream = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  const abort = useCallback(() => {
    manualStopRef.current = true;
    sessionRef.current += 1;
    clearRecordTimer();
    cloudAbortRef.current?.abort();
    cloudAbortRef.current = null;
    const recorder = recorderRef.current;
    recorderRef.current = null;
    if (recorder) {
      recorder.ondataavailable = null;
      recorder.onstop = null;
      recorder.onerror = null;
      if (recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          // Ignore recorder cleanup failures.
        }
      }
    }
    releaseStream();
    try {
      recognitionRef.current?.abort();
    } catch {
      // Ignore abort failures.
    }
    recognitionRef.current = null;
    activeEngineRef.current = null;
    setListening(false);
    setTranscribing(false);
    setInterim('');
  }, [clearRecordTimer, releaseStream]);

  const transcribeCloud = useCallback(
    async (
      session: number,
      mimeType: string,
      language: string,
      prompt: string,
      cloud: ResolvedCloudSTT,
    ) => {
      clearRecordTimer();
      releaseStream();
      recorderRef.current = null;
      if (session !== sessionRef.current) return;

      const blob = new Blob(chunksRef.current, { type: mimeType || 'audio/webm' });
      chunksRef.current = [];
      if (blob.size < 256) {
        setListening(false);
        setTranscribing(false);
        errorRef.current?.('没有录到清晰的声音，请靠近麦克风再说一次。');
        return;
      }

      setListening(false);
      setTranscribing(true);
      const controller = new AbortController();
      cloudAbortRef.current = controller;
      const timeout = window.setTimeout(() => controller.abort(), 45000);
      const headers: Record<string, string> = {};
      if (cloud.apiKey) headers.Authorization = `Bearer ${cloud.apiKey}`;

      try {
        const form = new FormData();
        form.append('file', blob, `speech.${extensionForMimeType(mimeType)}`);
        form.append('model', cloud.model);
        form.append('language', language.slice(0, 2).toLowerCase());
        form.append('response_format', 'json');
        if (prompt) form.append('prompt', prompt);
        const response = await fetch(cloud.endpoint, {
          method: 'POST',
          headers,
          body: form,
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(describeCloudSttError(response.status));
        const data = (await response.json()) as { text?: string };
        const text = typeof data.text === 'string' ? data.text.trim() : '';
        if (!text) throw new Error('没有识别出清晰的文字');
        if (session !== sessionRef.current) return;
        deliveredFinalRef.current = true;
        setInterim(text);
        setTranscribing(false);
        finalRef.current(text);
      } catch (error) {
        if (session !== sessionRef.current) return;
        setTranscribing(false);
        setListening(false);
        cloudFailedRef.current = true;
        const reason =
          error instanceof DOMException && error.name === 'AbortError'
            ? '识别超时'
            : error instanceof Error && error.message
              ? error.message
              : '网络连接失败或接口不支持浏览器跨域访问';
        const fallbackHint = browserSupported
          ? '再点一次话筒，会自动改用浏览器语音识别。'
          : '请检查语音接口配置，或者直接用文字输入。';
        errorRef.current?.(`云端语音识别没有成功（${reason}）。${fallbackHint}`);
      } finally {
        window.clearTimeout(timeout);
        if (cloudAbortRef.current === controller) cloudAbortRef.current = null;
      }
    },
    [browserSupported, clearRecordTimer, releaseStream],
  );

  const stopCloudRecording = useCallback(
    (language: string, prompt: string, cloud: ResolvedCloudSTT) => {
      clearRecordTimer();
      const recorder = recorderRef.current;
      if (!recorder || recorder.state === 'inactive') return;
      manualStopRef.current = true;
      const session = sessionRef.current;
      const mimeType = recorder.mimeType || chooseRecorderMimeType();
      recorder.onstop = () => {
        void transcribeCloud(session, mimeType, language, prompt, cloud);
      };
      setListening(false);
      setTranscribing(true);
      try {
        recorder.stop();
      } catch {
        setTranscribing(false);
        releaseStream();
        errorRef.current?.('录音结束得不太顺利，请再点一下话筒试一次。');
      }
    },
    [clearRecordTimer, releaseStream, transcribeCloud],
  );

  const startCloud = useCallback(
    (language: string, prompt: string, cloud: ResolvedCloudSTT) => {
      sessionRef.current += 1;
      const session = sessionRef.current;
      manualStopRef.current = false;
      deliveredFinalRef.current = false;
      activeLangRef.current = language;
      activeEngineRef.current = 'cloud';
      setEngine('cloud');
      setInterim('');
      setTranscribing(false);

      void (async () => {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            },
          });
          if (session !== sessionRef.current) {
            stream.getTracks().forEach((track) => track.stop());
            return;
          }
          streamRef.current = stream;
          const mimeType = chooseRecorderMimeType();
          const recorder = mimeType
            ? new MediaRecorder(stream, { mimeType })
            : new MediaRecorder(stream);
          recorderRef.current = recorder;
          chunksRef.current = [];
          recorder.ondataavailable = (event) => {
            if (event.data && event.data.size > 0) chunksRef.current.push(event.data);
          };
          recorder.onerror = () => {
            if (session !== sessionRef.current) return;
            clearRecordTimer();
            releaseStream();
            recorderRef.current = null;
            setListening(false);
            setTranscribing(false);
            errorRef.current?.('录音刚刚中断了，请检查麦克风后再试一次。');
          };
          recorder.start(250);
          setListening(true);
          recordTimerRef.current = window.setTimeout(() => {
            if (session === sessionRef.current) {
              stopCloudRecording(language, prompt, cloud);
            }
          }, 30000);
        } catch (error) {
          if (session !== sessionRef.current) return;
          releaseStream();
          recorderRef.current = null;
          setEngine(null);
          setListening(false);
          setTranscribing(false);
          errorRef.current?.(friendlyMicrophoneError(error));
        }
      })();
    },
    [clearRecordTimer, releaseStream, stopCloudRecording],
  );

  const startBrowser = useCallback(
    (lang: string) => {
      const Constructor = getRecognitionConstructor();
      if (!Constructor) {
        errorRef.current?.(
          '当前浏览器不支持语音识别。请使用最新版 Chrome、Edge 或 Safari，也可以直接用文字输入。',
        );
        return false;
      }
      const recognition = new Constructor();
      recognition.lang = lang;
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognitionRef.current = recognition;
      manualStopRef.current = false;
      deliveredFinalRef.current = false;
      activeLangRef.current = lang;
      activeEngineRef.current = 'browser';
      setEngine('browser');
      setInterim('');
      setTranscribing(false);

      recognition.onstart = () => {
        if (recognitionRef.current !== recognition) return;
        setListening(true);
      };
      recognition.onresult = (event) => {
        if (recognitionRef.current !== recognition) return;
        let interimText = '';
        let finalText = '';
        for (let index = event.resultIndex; index < event.results.length; index += 1) {
          const result = event.results[index];
          const transcript = result?.[0]?.transcript?.trim() || '';
          if (result.isFinal) finalText += transcript;
          else interimText += transcript;
        }
        if (interimText) {
          setInterim(interimText);
          interimCallbackRef.current?.(interimText);
        }
        if (finalText && !deliveredFinalRef.current) {
          deliveredFinalRef.current = true;
          setInterim(finalText);
          setListening(false);
          finalRef.current(finalText.trim());
        }
      };
      recognition.onerror = (event) => {
        if (recognitionRef.current !== recognition) return;
        const message = friendlyRecognitionError(event.error);
        if (message) errorRef.current?.(message);
        setListening(false);
      };
      recognition.onnomatch = () => {
        if (recognitionRef.current !== recognition) return;
        errorRef.current?.('小芽没有听清，再说一遍好吗？');
      };
      recognition.onend = () => {
        if (recognitionRef.current !== recognition) return;
        setListening(false);
        if (!deliveredFinalRef.current && !manualStopRef.current) {
          setInterim('');
        }
      };

      try {
        recognition.start();
        return true;
      } catch {
        errorRef.current?.('麦克风刚刚没有启动成功，请稍等一秒再点一次。');
        setListening(false);
        return false;
      }
    },
    [],
  );

  const start = useCallback(
    (lang: string, options: { prompt?: string } = {}) => {
      abort();
      const cloud = cloudSTTRef.current;
      const prompt = options.prompt || sttPromptRef.current || '';
      if (cloud && mediaSupported && !cloudFailedRef.current) {
        startCloud(lang, prompt, cloud);
        return true;
      }
      if (getRecognitionConstructor()) {
        return startBrowser(lang);
      }
      errorRef.current?.(
        cloud
          ? '当前浏览器不支持录音。请使用最新版 Chrome、Edge 或 Safari，也可以直接用文字输入。'
          : '当前浏览器不支持语音识别。请使用最新版 Chrome、Edge 或 Safari，也可以直接用文字输入。',
      );
      return false;
    },
    [abort, mediaSupported, startBrowser, startCloud],
  );

  const stop = useCallback(() => {
    manualStopRef.current = true;
    const recorder = recorderRef.current;
    const cloud = cloudSTTRef.current;
    if (recorder && recorder.state !== 'inactive' && cloud) {
      const language = activeLangRef.current;
      stopCloudRecording(language, sttPromptRef.current || '', cloud);
      return;
    }
    if (activeEngineRef.current === 'cloud') {
      abort();
      return;
    }
    try {
      recognitionRef.current?.stop();
    } catch {
      setListening(false);
    }
  }, [stopCloudRecording]);

  useEffect(() => {
    return () => {
      sessionRef.current += 1;
      clearRecordTimer();
      cloudAbortRef.current?.abort();
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== 'inactive') {
        recorder.onstop = null;
        try {
          recorder.stop();
        } catch {
          // Ignore cleanup failures.
        }
      }
      releaseStream();
      try {
        recognitionRef.current?.abort();
      } catch {
        // Ignore cleanup failures.
      }
    };
  }, [clearRecordTimer, releaseStream]);

  const supported = browserSupported || Boolean(cloudSTT && mediaSupported);
  return { supported, listening, transcribing, interim, engine, start, stop, abort };
}
