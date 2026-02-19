"use client";

import { useState, useCallback } from "react";
import VoiceRecorder from "@/components/VoiceRecorder";
import ProcessingStatus from "@/components/ProcessingStatus";
import MinutesViewer from "@/components/MinutesViewer";
import type { MeetingMinutes, ProcessingState, GenerateMinutesResponse, ApiError } from "@/types";

type AppState = "idle" | "generating" | "done" | "error";

async function fetchJSON<T>(url: string, options: RequestInit): Promise<T> {
  const res = await fetch(url, options);
  const json = await res.json();
  if (!res.ok) {
    const err = json as ApiError;
    throw new Error(err.error ?? `HTTP ${res.status}`);
  }
  return json as T;
}

export default function Home() {
  const [appState, setAppState] = useState<AppState>("idle");
  const [processing, setProcessing] = useState<ProcessingState>({
    step: "idle",
    progress: 0,
    message: "",
  });
  const [minutes, setMinutes] = useState<MeetingMinutes | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // VoiceRecorder から文字起こし完了通知を受け取り、Claude API を呼ぶ
  const handleTranscriptionComplete = useCallback(async (transcription: string) => {
    setAppState("generating");
    setErrorMsg(null);
    setMinutes(null);
    setProcessing({ step: "generating", progress: 20, message: "議事録を生成中..." });

    // 疑似プログレス（APIは非同期で進捗不明のため）
    const progressTimer = setInterval(() => {
      setProcessing((prev) => {
        if (prev.progress >= 85) { clearInterval(progressTimer); return prev; }
        return { ...prev, progress: prev.progress + 5 };
      });
    }, 1200);

    try {
      const { minutes: generatedMinutes } = await fetchJSON<GenerateMinutesResponse>(
        "/api/generate-minutes",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ transcription }),
        }
      );

      clearInterval(progressTimer);
      setProcessing({ step: "done", progress: 100, message: "完了！" });

      await new Promise((r) => setTimeout(r, 400));

      setMinutes(generatedMinutes);
      setAppState("done");
    } catch (err) {
      clearInterval(progressTimer);
      const msg = err instanceof Error ? err.message : "不明なエラーが発生しました。";
      setErrorMsg(msg);
      setProcessing({ step: "error", progress: 0, message: msg });
      setAppState("error");
    }
  }, []);

  const handleReset = useCallback(() => {
    setAppState("idle");
    setMinutes(null);
    setErrorMsg(null);
    setProcessing({ step: "idle", progress: 0, message: "" });
  }, []);

  return (
    <div className="min-h-screen">
      {/* ── Header ── */}
      <header className="sticky top-0 z-10 border-b border-white/60 bg-white/70 backdrop-blur-md">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <div className="flex h-14 items-center gap-3">
            <span className="text-2xl">🎙️</span>
            <span className="font-bold tracking-tight text-gray-900">ボイスメモ議事録</span>
            <span className="ml-auto rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
              Web Speech API + Claude
            </span>
          </div>
        </div>
      </header>

      {/* ── Main ── */}
      <main className="mx-auto max-w-3xl px-4 sm:px-6 py-8 pb-20">

        {/* ── Idle: 録音画面 ── */}
        {appState === "idle" && (
          <div className="animate-fade-in">
            <div className="mb-8 text-center">
              <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-red-500 to-rose-600 shadow-lg shadow-red-200">
                <span className="text-3xl">🎙️</span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-gray-900 sm:text-3xl">
                マイクで録音して議事録を生成
              </h1>
              <p className="mt-2 text-sm text-gray-500 max-w-lg mx-auto leading-relaxed">
                ブラウザの音声認識（Web Speech API）でリアルタイム文字起こしし、
                Claudeが要約・ポイント・アクションアイテムを抽出します。
                OpenAI APIキーは不要です。
              </p>
            </div>

            <div className="rounded-2xl bg-white/80 backdrop-blur-sm border border-white shadow-xl shadow-gray-200/60 p-6 sm:p-8">
              <VoiceRecorder
                onComplete={handleTranscriptionComplete}
                disabled={appState !== "idle"}
              />
            </div>
          </div>
        )}

        {/* ── Generating: Claude API 呼び出し中 ── */}
        {appState === "generating" && (
          <div className="animate-fade-in rounded-2xl bg-white/80 backdrop-blur-sm border border-white shadow-xl shadow-gray-200/60 p-10">
            <ProcessingStatus state={processing} />
          </div>
        )}

        {/* ── Error ── */}
        {appState === "error" && (
          <div className="animate-fade-in rounded-2xl bg-white border border-red-100 shadow-xl p-8">
            <div className="flex flex-col items-center gap-4 text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-100">
                <span className="text-3xl">⚠️</span>
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900">エラーが発生しました</h2>
                <p className="mt-2 text-sm text-gray-600 max-w-md leading-relaxed">
                  {errorMsg}
                </p>
              </div>
              <button
                onClick={handleReset}
                className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm active:scale-95 transition-transform"
              >
                もう一度試す
              </button>
            </div>
          </div>
        )}

        {/* ── Done: 議事録表示 ── */}
        {appState === "done" && minutes && (
          <div className="animate-slide-up rounded-2xl bg-white/80 backdrop-blur-sm border border-white shadow-xl shadow-gray-200/60 p-6 sm:p-8">
            <MinutesViewer minutes={minutes} onReset={handleReset} />
          </div>
        )}
      </main>

      {/* ── Footer ── */}
      <footer className="border-t border-gray-100 bg-white/50 py-5 text-center text-xs text-gray-400">
        文字起こし:{" "}
        <a
          href="https://developer.mozilla.org/ja/docs/Web/API/Web_Speech_API"
          target="_blank"
          rel="noreferrer"
          className="underline hover:text-gray-600"
        >
          Web Speech API
        </a>
        {" "}/ 議事録生成:{" "}
        <a
          href="https://www.anthropic.com"
          target="_blank"
          rel="noreferrer"
          className="underline hover:text-gray-600"
        >
          Anthropic Claude
        </a>
      </footer>
    </div>
  );
}
