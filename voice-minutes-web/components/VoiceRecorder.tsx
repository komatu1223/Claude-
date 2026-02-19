"use client";

import { useState, useEffect } from "react";
import { useSpeechRecognition } from "@/hooks/useSpeechRecognition";

interface VoiceRecorderProps {
  onComplete: (transcript: string) => void;
  disabled?: boolean;
}

export default function VoiceRecorder({ onComplete, disabled }: VoiceRecorderProps) {
  const { status, transcript, interimTranscript, isSupported, error, start, stop, reset } =
    useSpeechRecognition("ja-JP");

  // 確定済みテキストの手動編集用
  const [editableTranscript, setEditableTranscript] = useState("");
  // 録音時間（秒）
  const [elapsed, setElapsed] = useState(0);
  // マウント確認（SSR 対応）
  const [mounted, setMounted] = useState(false);

  useEffect(() => { setMounted(true); }, []);

  // 録音停止時にtranscriptをeditableTranscriptに同期
  useEffect(() => {
    if (status === "stopped") {
      setEditableTranscript(transcript);
    }
  }, [status, transcript]);

  // 経過時間カウンター
  useEffect(() => {
    if (status !== "recording") {
      setElapsed(0);
      return;
    }
    const id = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [status]);

  const handleReset = () => {
    reset();
    setEditableTranscript("");
    setElapsed(0);
  };

  const handleGenerate = () => {
    const text = editableTranscript.trim();
    if (text) onComplete(text);
  };

  const formatTime = (s: number) =>
    `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

  // SSR中はサポートチェックをスキップ
  if (!mounted) return <div className="h-64 animate-pulse rounded-2xl bg-gray-100" />;

  // ブラウザ非対応
  if (!isSupported) {
    return (
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-orange-200 bg-orange-50 p-8 text-center">
        <span className="text-4xl">⚠️</span>
        <div>
          <p className="font-semibold text-orange-800">このブラウザは音声認識に対応していません</p>
          <p className="mt-1 text-sm text-orange-700">
            Chrome / Edge / Safari（iOS 14.5以降）でご利用ください。
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {/* ── 録音コントロール ── */}
      <div
        className={[
          "flex flex-col items-center gap-5 rounded-2xl border-2 p-8 transition-all duration-300",
          status === "recording"
            ? "border-red-300 bg-red-50"
            : "border-gray-200 bg-gray-50",
        ].join(" ")}
      >
        {/* マイクアイコン */}
        <div
          className={[
            "relative flex h-24 w-24 items-center justify-center rounded-full transition-all duration-300",
            status === "recording"
              ? "bg-red-100 shadow-lg shadow-red-200"
              : "bg-white shadow-md border border-gray-100",
          ].join(" ")}
        >
          {status === "recording" && (
            <>
              <span className="absolute inset-0 animate-ping rounded-full bg-red-400 opacity-20" />
              <span className="absolute inset-2 animate-ping rounded-full bg-red-400 opacity-15 animation-delay-150" />
            </>
          )}
          <MicrophoneIcon
            className={[
              "h-10 w-10 transition-colors",
              status === "recording" ? "text-red-600" : "text-gray-400",
            ].join(" ")}
          />
        </div>

        {/* ステータス表示 */}
        <div className="text-center">
          {status === "idle" && (
            <p className="text-base font-medium text-gray-600">
              ボタンを押して録音を開始してください
            </p>
          )}
          {status === "recording" && (
            <div className="flex flex-col items-center gap-1">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-red-500" />
                <span className="font-semibold text-red-700">録音中</span>
              </div>
              <span className="tabular-nums text-sm text-red-600 font-mono">{formatTime(elapsed)}</span>
              <p className="text-xs text-gray-500 mt-1">話し終わったら「録音停止」を押してください</p>
            </div>
          )}
          {status === "stopped" && (
            <p className="text-base font-medium text-green-700">録音完了</p>
          )}
        </div>

        {/* ボタン */}
        <div className="flex gap-3">
          {status === "idle" && (
            <button
              onClick={start}
              disabled={disabled}
              className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-7 py-3.5 text-base font-semibold text-white shadow-md shadow-red-200 active:scale-95 transition-transform disabled:opacity-50"
            >
              <MicrophoneIcon className="h-5 w-5" />
              録音開始
            </button>
          )}

          {status === "recording" && (
            <button
              onClick={stop}
              className="inline-flex items-center gap-2 rounded-xl bg-gray-800 px-7 py-3.5 text-base font-semibold text-white shadow-md active:scale-95 transition-transform"
            >
              <StopIcon className="h-5 w-5" />
              録音停止
            </button>
          )}

          {status === "stopped" && (
            <button
              onClick={handleReset}
              disabled={disabled}
              className="inline-flex items-center gap-2 rounded-xl border border-gray-300 bg-white px-5 py-3 text-sm font-medium text-gray-700 shadow-sm active:scale-95 transition-transform disabled:opacity-50"
            >
              <RefreshIcon className="h-4 w-4" />
              再録音
            </button>
          )}
        </div>
      </div>

      {/* ── リアルタイム文字起こし（録音中） ── */}
      {status === "recording" && (
        <div className="animate-fade-in rounded-xl border border-gray-200 bg-white p-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
            リアルタイム文字起こし
          </p>
          <div className="min-h-[80px] text-sm leading-loose text-gray-700">
            {transcript && (
              <span>{transcript}</span>
            )}
            {interimTranscript && (
              <span className="text-gray-400 italic">{interimTranscript}</span>
            )}
            {!transcript && !interimTranscript && (
              <span className="text-gray-300">話してください…</span>
            )}
          </div>
        </div>
      )}

      {/* ── 録音完了後：確認・編集 ── */}
      {status === "stopped" && (
        <div className="animate-slide-up flex flex-col gap-4">
          <div className="rounded-xl border border-green-200 bg-white p-4">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
                文字起こし結果（編集可能）
              </p>
              <span className="text-xs text-gray-400">
                {editableTranscript.length}文字
              </span>
            </div>
            <textarea
              value={editableTranscript}
              onChange={(e) => setEditableTranscript(e.target.value)}
              disabled={disabled}
              rows={8}
              placeholder="文字起こし結果がここに表示されます"
              className="w-full resize-none rounded-lg bg-gray-50 p-3 text-sm leading-loose text-gray-700 focus:outline-none focus:ring-2 focus:ring-indigo-300 disabled:opacity-60"
            />
            {editableTranscript.trim().length === 0 && (
              <p className="mt-2 text-xs text-orange-600">
                ⚠️ 文字起こし結果が空です。再録音するか、テキストを入力してください。
              </p>
            )}
          </div>

          <button
            onClick={handleGenerate}
            disabled={disabled || editableTranscript.trim().length === 0}
            className="w-full rounded-xl bg-indigo-600 py-4 text-base font-semibold text-white shadow-md shadow-indigo-200 active:scale-[0.99] transition-transform disabled:opacity-50 disabled:cursor-not-allowed"
          >
            📝 議事録を生成する
          </button>
        </div>
      )}

      {/* ── エラー表示 ── */}
      {error && (
        <div className="animate-fade-in flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <span className="mt-0.5 shrink-0">⚠️</span>
          <span>{error}</span>
        </div>
      )}

      {/* ── 使い方ヒント（idle時のみ） ── */}
      {status === "idle" && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-center">
          {[
            { icon: "🎙️", text: "「録音開始」を押してマイクに向かって話す" },
            { icon: "✏️", text: "「録音停止」後に文字起こし結果を確認・編集" },
            { icon: "📋", text: "「議事録を生成する」でClaudeが整形" },
          ].map((tip, i) => (
            <div key={i} className="rounded-xl bg-indigo-50/60 px-4 py-3">
              <p className="text-lg mb-1">{tip.icon}</p>
              <p className="text-xs text-gray-600 leading-relaxed">{tip.text}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Icons ────────────────────────────────────────────────────────────────────

function MicrophoneIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
      <path d="M12 2a3 3 0 0 1 3 3v7a3 3 0 0 1-6 0V5a3 3 0 0 1 3-3Z" />
      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
      <line x1="12" x2="12" y1="19" y2="22" />
      <path d="M8 22h8" />
    </svg>
  );
}

function StopIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24">
      <rect x="4" y="4" width="16" height="16" rx="2" />
    </svg>
  );
}

function RefreshIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
      <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
      <path d="M21 3v5h-5" />
      <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
      <path d="M8 16H3v5" />
    </svg>
  );
}
