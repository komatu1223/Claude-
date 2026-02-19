"use client";

import { useRef, useState, useCallback, useEffect } from "react";

export type RecognitionStatus = "idle" | "recording" | "stopped";

export interface UseSpeechRecognitionResult {
  status: RecognitionStatus;
  /** 確定済みテキストの累積 */
  transcript: string;
  /** 現在認識中の途中テキスト */
  interimTranscript: string;
  /** ブラウザがSpeechRecognitionをサポートしているか */
  isSupported: boolean;
  error: string | null;
  start: () => void;
  stop: () => void;
  reset: () => void;
}

// SpeechRecognition は TypeScript の標準 DOM lib に必ず含まれるとは限らないため any で扱う
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SpeechRecognitionCtor = new () => any;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const w = window as any;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function useSpeechRecognition(lang = "ja-JP"): UseSpeechRecognitionResult {
  const [status, setStatus] = useState<RecognitionStatus>("idle");
  const [transcript, setTranscript] = useState("");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSupported, setIsSupported] = useState(false);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const recognitionRef = useRef<any>(null);
  /** 録音中フラグ（onend で再起動するかどうかの判断用） */
  const shouldRestartRef = useRef(false);
  /** 確定済みテキストを ref で管理（closure stale 回避） */
  const finalTranscriptRef = useRef("");

  // クライアントサイドのみでサポートチェック
  useEffect(() => {
    setIsSupported(getSpeechRecognitionCtor() !== null);
  }, []);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const createRecognition = useCallback((): any => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return null;

    const rec = new Ctor();
    rec.lang = lang;
    rec.continuous = true;       // 長時間録音（Safariは自動停止するが onend で再起動）
    rec.interimResults = true;   // 途中結果をリアルタイム表示
    rec.maxAlternatives = 1;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    rec.onresult = (event: any) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        if (result.isFinal) {
          finalTranscriptRef.current += result[0].transcript;
          setTranscript(finalTranscriptRef.current);
        } else {
          interim += result[0].transcript;
        }
      }
      setInterimTranscript(interim);
    };

    rec.onend = () => {
      // Safari は無音・一定時間経過で自動停止するため、録音中なら再起動する
      if (shouldRestartRef.current) {
        try {
          rec.start();
        } catch {
          // 既に start 済みなどの例外は無視
        }
      } else {
        setInterimTranscript("");
        setStatus("stopped");
      }
    };

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    rec.onerror = (event: any) => {
      const code = event.error;

      // "no-speech" は無音検知。録音中なら再起動するだけで良い
      if (code === "no-speech") return;

      // "aborted" は stop() を呼んだ時などに発生。エラーではない
      if (code === "aborted") return;

      let msg: string;
      switch (code) {
        case "not-allowed":
          msg = "マイクの使用が許可されていません。ブラウザの設定でマイクを許可してください。";
          break;
        case "audio-capture":
          msg = "マイクが見つかりません。マイクが接続されているか確認してください。";
          break;
        case "network":
          msg = "ネットワークエラーが発生しました。接続を確認してください。";
          break;
        case "service-not-allowed":
          msg = "音声認識サービスが許可されていません。HTTPSで接続しているか確認してください。";
          break;
        default:
          msg = `音声認識エラー: ${code}`;
      }
      shouldRestartRef.current = false;
      setError(msg);
      setStatus("stopped");
      setInterimTranscript("");
    };

    return rec;
  }, [lang]);

  const start = useCallback(() => {
    if (!getSpeechRecognitionCtor()) {
      setError("このブラウザは音声認識に対応していません。Chrome、Edge、または Safari をお使いください。");
      return;
    }

    // 以前のインスタンスを破棄
    if (recognitionRef.current) {
      shouldRestartRef.current = false;
      try { recognitionRef.current.abort(); } catch { /* ignore */ }
    }

    finalTranscriptRef.current = "";
    setTranscript("");
    setInterimTranscript("");
    setError(null);

    const rec = createRecognition();
    if (!rec) return;

    recognitionRef.current = rec;
    shouldRestartRef.current = true;

    try {
      rec.start();
      setStatus("recording");
    } catch (e) {
      setError(`録音を開始できませんでした: ${e instanceof Error ? e.message : String(e)}`);
      shouldRestartRef.current = false;
    }
  }, [createRecognition]);

  const stop = useCallback(() => {
    shouldRestartRef.current = false;
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch { /* ignore */ }
    }
    setInterimTranscript("");
    setStatus("stopped");
  }, []);

  const reset = useCallback(() => {
    shouldRestartRef.current = false;
    if (recognitionRef.current) {
      try { recognitionRef.current.abort(); } catch { /* ignore */ }
    }
    finalTranscriptRef.current = "";
    setTranscript("");
    setInterimTranscript("");
    setError(null);
    setStatus("idle");
  }, []);

  // アンマウント時にクリーンアップ
  useEffect(() => {
    return () => {
      shouldRestartRef.current = false;
      try { recognitionRef.current?.abort(); } catch { /* ignore */ }
    };
  }, []);

  return {
    status,
    transcript,
    interimTranscript,
    isSupported,
    error,
    start,
    stop,
    reset,
  };
}
