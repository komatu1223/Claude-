"use client";

import type { ProcessingState } from "@/types";

interface ProcessingStatusProps {
  state: ProcessingState;
}

export default function ProcessingStatus({ state }: ProcessingStatusProps) {
  return (
    <div className="flex flex-col items-center gap-6 animate-slide-up py-4">
      {/* Spinner + icon */}
      <div className="relative flex h-24 w-24 items-center justify-center">
        <svg
          className="absolute inset-0 h-24 w-24 animate-spin-slow text-indigo-200"
          viewBox="0 0 96 96"
          fill="none"
        >
          <circle cx="48" cy="48" r="44" stroke="currentColor" strokeWidth="4" strokeDasharray="276" strokeDashoffset="69" />
        </svg>
        <svg
          className="absolute inset-0 h-24 w-24 -rotate-90 text-indigo-500"
          viewBox="0 0 96 96"
          fill="none"
          style={{ transition: "stroke-dashoffset 0.7s ease" }}
        >
          <circle
            cx="48"
            cy="48"
            r="44"
            stroke="currentColor"
            strokeWidth="4"
            strokeDasharray="276"
            strokeDashoffset={276 - (276 * state.progress) / 100}
            strokeLinecap="round"
          />
        </svg>
        <span className="text-3xl z-10">🤖</span>
      </div>

      {/* Message */}
      <div className="text-center">
        <p className="text-base font-semibold text-gray-800">{state.message}</p>
        <p className="mt-1 text-sm text-gray-500">
          Claude APIが文字起こしを分析して議事録を生成しています
        </p>
      </div>

      {/* Progress bar */}
      <div className="w-full max-w-xs">
        <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-700 ease-out"
            style={{ width: `${state.progress}%` }}
          />
        </div>
        <p className="mt-1.5 text-center text-xs tabular-nums text-gray-400">
          {state.progress}%
        </p>
      </div>

      {/* 処理中のヒント */}
      <p className="text-xs text-gray-400 text-center max-w-xs">
        テキストの長さによって数秒〜30秒ほどかかる場合があります
      </p>
    </div>
  );
}
