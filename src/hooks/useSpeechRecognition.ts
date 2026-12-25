import { useCallback, useEffect, useRef, useState } from 'react';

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

export interface UseSpeechRecognitionOptions {
  onFinal: (transcript: string) => void;
  onError?: (message: string) => void;
  onInterim?: (transcript: string) => void;
}

export function useSpeechRecognition({ onFinal, onError, onInterim }: UseSpeechRecognitionOptions) {
  const [supported] = useState(() => Boolean(getRecognitionConstructor()));
  const [listening, setListening] = useState(false);
  const [interim, setInterim] = useState('');
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const finalRef = useRef(onFinal);
  const errorRef = useRef(onError);
  const interimCallbackRef = useRef(onInterim);
  const manualStopRef = useRef(false);
  const deliveredFinalRef = useRef(false);

  useEffect(() => {
    finalRef.current = onFinal;
    errorRef.current = onError;
    interimCallbackRef.current = onInterim;
  }, [onFinal, onError, onInterim]);

  const stop = useCallback(() => {
    manualStopRef.current = true;
    try {
      recognitionRef.current?.stop();
    } catch {
      setListening(false);
    }
  }, []);

  const abort = useCallback(() => {
    manualStopRef.current = true;
    try {
      recognitionRef.current?.abort();
    } catch {
      // Ignore abort failures.
    }
    setListening(false);
    setInterim('');
  }, []);

  const start = useCallback(
    (lang: string) => {
      const Constructor = getRecognitionConstructor();
      if (!Constructor) {
        errorRef.current?.('当前浏览器不支持语音识别。请使用最新版 Chrome、Edge 或 Safari，也可以直接用文字输入。');
        return false;
      }
      try {
        recognitionRef.current?.abort();
      } catch {
        // Ignore stale instance cleanup errors.
      }
      const recognition = new Constructor();
      recognition.lang = lang;
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;
      recognitionRef.current = recognition;
      manualStopRef.current = false;
      deliveredFinalRef.current = false;
      setInterim('');

      recognition.onstart = () => {
        setListening(true);
      };
      recognition.onresult = (event) => {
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
          finalRef.current(finalText.trim());
        }
      };
      recognition.onerror = (event) => {
        const message = friendlyRecognitionError(event.error);
        if (message) errorRef.current?.(message);
        setListening(false);
      };
      recognition.onnomatch = () => {
        errorRef.current?.('小芽没有听清，再说一遍好吗？');
      };
      recognition.onend = () => {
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

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        // Ignore cleanup failures.
      }
    };
  }, []);

  return { supported, listening, interim, start, stop, abort };
}
