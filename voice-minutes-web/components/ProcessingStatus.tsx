"use client";

import type { ProcessingState, ProcessingStep } from "@/types";

interface ProcessingStatusProps {
  state: ProcessingState;
}

interface Step {
  key: ProcessingStep;
  label: string;
  icon: string;
}

const STEPS: Step[] = [
  { key: "uploading", label: "アップロード", icon: "⬆️" },
  { key: "transcribing", label: "文字起こし", icon: "🎙️" },
  { key: "generating", label: "議事録生成", icon: "📝" },
  { key: "done", label: "完了", icon: "✅" },
];

const STEP_ORDER: ProcessingStep[] = [
  "idle",
  "uploading",
  "transcribing",
  "generating",
  "done",
];

function getStepStatus(
  stepKey: ProcessingStep,
  currentStep: ProcessingStep
): "done" | "active" | "pending" {
  const stepIdx = STEP_ORDER.indexOf(stepKey);
  const currentIdx = STEP_ORDER.indexOf(currentStep);
  if (currentIdx > stepIdx) return "done";
  if (currentIdx === stepIdx) return "active";
  return "pending";
}

export default function ProcessingStatus({ state }: ProcessingStatusProps) {
  return (
    <div className="w-full animate-slide-up">
      {/* Step indicators */}
      <div className="flex items-center justify-between mb-6">
        {STEPS.map((step, i) => {
          const status = getStepStatus(step.key, state.step);
          return (
            <div key={step.key} className="flex flex-1 items-center">
              <div className="flex flex-col items-center gap-1.5">
                {/* Circle */}
                <div
                  className={[
                    "flex h-10 w-10 items-center justify-center rounded-full text-base transition-all duration-300",
                    status === "done"
                      ? "bg-indigo-600 text-white shadow-md shadow-indigo-200"
                      : status === "active"
                        ? "bg-indigo-100 text-indigo-700 ring-2 ring-indigo-400 animate-pulse-fast"
                        : "bg-gray-100 text-gray-400",
                  ].join(" ")}
                >
                  {status === "done" ? "✓" : step.icon}
                </div>
                <span
                  className={[
                    "text-xs font-medium whitespace-nowrap",
                    status === "active" ? "text-indigo-700" : "text-gray-500",
                  ].join(" ")}
                >
                  {step.label}
                </span>
              </div>
              {/* Connector line */}
              {i < STEPS.length - 1 && (
                <div className="flex-1 mx-2 mb-5">
                  <div
                    className={[
                      "h-0.5 rounded-full transition-all duration-500",
                      getStepStatus(step.key, state.step) === "done"
                        ? "bg-indigo-400"
                        : "bg-gray-200",
                    ].join(" ")}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Progress bar */}
      <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100">
        <div
          className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-700 ease-out"
          style={{ width: `${state.progress}%` }}
        />
      </div>

      {/* Status message */}
      <div className="mt-4 flex items-center justify-center gap-2 text-sm text-gray-600">
        {state.step !== "done" && state.step !== "error" && (
          <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-indigo-500 border-t-transparent" />
        )}
        <span>{state.message}</span>
        {state.step !== "error" && (
          <span className="text-gray-400 tabular-nums">{state.progress}%</span>
        )}
      </div>
    </div>
  );
}
