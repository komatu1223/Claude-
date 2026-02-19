"use client";

import { useState, useCallback } from "react";
import AudioUploader from "@/components/AudioUploader";
import ProcessingStatus from "@/components/ProcessingStatus";
import MinutesViewer from "@/components/MinutesViewer";
import type { MeetingMinutes, ProcessingState, TranscribeResponse, GenerateMinutesResponse, ApiError } from "@/types";

type AppState = "idle" | "processing" | "done" | "error";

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

  const handleFileSelect = useCallback(async (file: File) => {
    setAppState("processing");
    setErrorMsg(null);
    setMinutes(null);

    try {
      // Step 1: Upload & transcribe
      setProcessing({ step: "uploading", progress: 10, message: "ファイルをアップロード中..." });

      const formData = new FormData();
      formData.append("audio", file);

      setProcessing({ step: "transcribing", progress: 30, message: "Whisper APIで文字起こし中..." });

      const { transcription } = await fetchJSON<TranscribeResponse>("/api/transcribe", {
        method: "POST",
        body: formData,
      });

      setProcessing({ step: "generating", progress: 65, message: "Claude APIで議事録を生成中..." });

      // Step 2: Generate minutes
      const { minutes: generatedMinutes } = await fetchJSON<GenerateMinutesResponse>(
        "/api/generate-minutes",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ transcription }),
        }
      );

      setProcessing({ step: "done", progress: 100, message: "完了！" });

      // Small delay so user sees 100%
      await new Promise((r) => setTimeout(r, 500));

      setMinutes(generatedMinutes);
      setAppState("done");
    } catch (err) {
      const msg = err instanceof Error ? err.message : "不明なエラーが発生しました。";
      setErrorMsg(msg);
      setProcessing((prev) => ({
        ...prev,
        step: "error",
        message: msg,
      }));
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
      <header className="border-b border-white/60 bg-white/70 backdrop-blur-md sticky top-0 z-10">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-14 items-center gap-3">
            <span className="text-2xl">🎙️</span>
            <span className="font-bold text-gray-900 tracking-tight">ボイスメモ議事録</span>
            <span className="ml-auto rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-medium text-indigo-700">
              Whisper + Claude
            </span>
          </div>
        </div>
      </header>

      {/* ── Main ── */}
      <main className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-10">
        {appState === "idle" && (
          <div className="animate-fade-in">
            {/* Hero */}
            <div className="mb-10 text-center">
              <div className="mb-4 inline-flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-200">
                <span className="text-3xl">📋</span>
              </div>
              <h1 className="text-3xl font-bold tracking-tight text-gray-900 sm:text-4xl">
                音声から議事録を<br className="sm:hidden" />自動生成
              </h1>
              <p className="mt-3 text-base text-gray-600 max-w-xl mx-auto leading-relaxed">
                ボイスメモやm4a/mp3ファイルをアップロードするだけで、
                <strong> OpenAI Whisper</strong> が文字起こしし、
                <strong> Claude</strong> が要約・ポイント・アクションアイテムを抽出します。
              </p>
            </div>

            {/* Upload area */}
            <div className="rounded-2xl bg-white/80 backdrop-blur-sm border border-white shadow-xl shadow-gray-200/60 p-6 sm:p-8">
              <AudioUploader onFileSelect={handleFileSelect} />

              {/* Feature badges */}
              <div className="mt-6 flex flex-wrap justify-center gap-2">
                {[
                  { icon: "🌐", label: "日本語対応" },
                  { icon: "📁", label: "m4a / mp3 / wav" },
                  { icon: "⚡️", label: "高速処理" },
                  { icon: "🔒", label: "APIキーはサーバー側で管理" },
                ].map((b) => (
                  <span
                    key={b.label}
                    className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-medium text-gray-600 shadow-sm"
                  >
                    <span>{b.icon}</span>
                    {b.label}
                  </span>
                ))}
              </div>
            </div>

            {/* How it works */}
            <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-3">
              {[
                {
                  step: "1",
                  title: "音声をアップロード",
                  desc: "ボイスメモやm4a/mp3をドラッグ＆ドロップ、またはクリックして選択",
                  icon: "⬆️",
                  color: "from-blue-50 to-indigo-50",
                },
                {
                  step: "2",
                  title: "Whisperが文字起こし",
                  desc: "OpenAI Whisper APIが高精度で日本語を文字起こし",
                  icon: "🎙️",
                  color: "from-indigo-50 to-violet-50",
                },
                {
                  step: "3",
                  title: "Claudeが議事録に整形",
                  desc: "要約・主要ポイント・アクションアイテムを自動抽出",
                  icon: "🤖",
                  color: "from-violet-50 to-purple-50",
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className={`rounded-xl bg-gradient-to-br ${item.color} border border-white p-5 shadow-sm`}
                >
                  <div className="mb-2 flex items-center gap-2">
                    <span className="text-xl">{item.icon}</span>
                    <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider">
                      Step {item.step}
                    </span>
                  </div>
                  <h3 className="font-semibold text-gray-900 mb-1">{item.title}</h3>
                  <p className="text-sm text-gray-600 leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {appState === "processing" && (
          <div className="rounded-2xl bg-white/80 backdrop-blur-sm border border-white shadow-xl shadow-gray-200/60 p-8 sm:p-10">
            <ProcessingStatus state={processing} />
          </div>
        )}

        {appState === "error" && (
          <div className="animate-fade-in">
            <div className="rounded-2xl bg-white/80 border border-red-100 shadow-xl p-8">
              <div className="flex flex-col items-center gap-4 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-red-100">
                  <span className="text-3xl">⚠️</span>
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-900">エラーが発生しました</h2>
                  <p className="mt-2 text-sm text-gray-600 max-w-md mx-auto leading-relaxed">
                    {errorMsg}
                  </p>
                </div>
                <button
                  onClick={handleReset}
                  className="rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 transition-colors"
                >
                  もう一度試す
                </button>
              </div>
            </div>
          </div>
        )}

        {appState === "done" && minutes && (
          <div className="rounded-2xl bg-white/80 backdrop-blur-sm border border-white shadow-xl shadow-gray-200/60 p-6 sm:p-8">
            <MinutesViewer minutes={minutes} onReset={handleReset} />
          </div>
        )}
      </main>

      {/* ── Footer ── */}
      <footer className="mt-16 border-t border-gray-100 bg-white/50 py-6 text-center text-xs text-gray-400">
        Powered by{" "}
        <a
          href="https://openai.com/research/whisper"
          target="_blank"
          rel="noreferrer"
          className="underline hover:text-gray-600"
        >
          OpenAI Whisper
        </a>{" "}
        &{" "}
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
