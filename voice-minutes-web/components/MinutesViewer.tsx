"use client";

import { useState, useCallback } from "react";
import type { MeetingMinutes } from "@/types";

interface MinutesViewerProps {
  minutes: MeetingMinutes;
  onReset: () => void;
}

function buildMarkdown(m: MeetingMinutes): string {
  const lines: string[] = [];

  lines.push(`# ${m.title}`);
  lines.push(`生成日時: ${new Date().toLocaleString("ja-JP")}`);
  lines.push("");

  lines.push("## 要約");
  lines.push(m.summary);
  lines.push("");

  if (m.bulletPoints.length > 0) {
    lines.push("## 主要ポイント");
    m.bulletPoints.forEach((p) => lines.push(`- ${p}`));
    lines.push("");
  }

  if (m.actionItems.length > 0) {
    lines.push("## アクションアイテム");
    m.actionItems.forEach((item) => {
      const assignee = item.assignee ? ` [${item.assignee}]` : "";
      const due = item.dueDate ? ` (期限: ${item.dueDate})` : "";
      lines.push(`- [ ] ${item.task}${assignee}${due}`);
    });
    lines.push("");
  }

  lines.push("## 文字起こし");
  lines.push(m.transcription);

  return lines.join("\n");
}

export default function MinutesViewer({ minutes, onReset }: MinutesViewerProps) {
  const [tab, setTab] = useState<"minutes" | "transcription">("minutes");
  const [copied, setCopied] = useState(false);

  const markdown = buildMarkdown(minutes);

  const handleCopy = useCallback(async () => {
    await navigator.clipboard.writeText(markdown);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [markdown]);

  const handleDownload = useCallback(() => {
    const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const safeName = minutes.title.replace(/[^a-zA-Z0-9\u3000-\u9FFF\s]/g, "").trim() || "議事録";
    a.download = `${safeName}_${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }, [markdown, minutes.title]);

  return (
    <div className="w-full animate-slide-up">
      {/* Header */}
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-900">{minutes.title}</h2>
          <p className="text-sm text-gray-500 mt-0.5">
            {new Date().toLocaleString("ja-JP", {
              year: "numeric",
              month: "long",
              day: "numeric",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 transition-colors"
          >
            {copied ? (
              <>
                <span>✓</span>
                <span>コピー済み</span>
              </>
            ) : (
              <>
                <CopyIcon />
                <span>コピー</span>
              </>
            )}
          </button>

          <button
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3.5 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 transition-colors"
          >
            <DownloadIcon />
            <span>ダウンロード</span>
          </button>

          <button
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 transition-colors"
          >
            <PlusIcon />
            <span>新しい音声</span>
          </button>
        </div>
      </div>

      {/* Tab switcher */}
      <div className="mb-4 flex gap-1 rounded-xl bg-gray-100 p-1 w-fit">
        <TabButton active={tab === "minutes"} onClick={() => setTab("minutes")}>
          議事録
        </TabButton>
        <TabButton active={tab === "transcription"} onClick={() => setTab("transcription")}>
          文字起こし
        </TabButton>
      </div>

      {tab === "minutes" ? (
        <MinutesContent minutes={minutes} />
      ) : (
        <TranscriptionContent text={minutes.transcription} />
      )}
    </div>
  );
}

// ── Sub-components ──────────────────────────────────────────────────────────

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={[
        "rounded-lg px-4 py-1.5 text-sm font-medium transition-all",
        active
          ? "bg-white text-indigo-700 shadow-sm"
          : "text-gray-600 hover:text-gray-800",
      ].join(" ")}
    >
      {children}
    </button>
  );
}

function MinutesContent({ minutes }: { minutes: MeetingMinutes }) {
  return (
    <div className="flex flex-col gap-5">
      {/* Summary */}
      <Section title="要約" icon="📋">
        <p className="text-gray-700 leading-relaxed whitespace-pre-line">{minutes.summary}</p>
      </Section>

      {/* Bullet points */}
      {minutes.bulletPoints.length > 0 && (
        <Section title="主要ポイント" icon="📌">
          <ul className="flex flex-col gap-2.5">
            {minutes.bulletPoints.map((point, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-[11px] font-bold text-indigo-700">
                  {i + 1}
                </span>
                <span className="text-gray-700 leading-relaxed">{point}</span>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {/* Action items */}
      {minutes.actionItems.length > 0 && (
        <Section title="アクションアイテム" icon="✅">
          <ul className="flex flex-col gap-3">
            {minutes.actionItems.map((item, i) => (
              <li key={i} className="flex items-start gap-3">
                <span className="mt-1 h-4 w-4 shrink-0 rounded border border-gray-300 bg-white" />
                <div className="flex flex-col gap-0.5">
                  <span className="text-gray-800">{item.task}</span>
                  <div className="flex flex-wrap gap-3 text-xs text-gray-500">
                    {item.assignee && (
                      <span className="inline-flex items-center gap-1">
                        <PersonIcon className="h-3 w-3" />
                        {item.assignee}
                      </span>
                    )}
                    {item.dueDate && (
                      <span className="inline-flex items-center gap-1 text-orange-600">
                        <CalendarIcon className="h-3 w-3" />
                        期限: {item.dueDate}
                      </span>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </div>
  );
}

function TranscriptionContent({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="rounded-xl border border-gray-200 bg-gray-50">
      <div className="flex items-center justify-between border-b border-gray-200 px-4 py-2.5">
        <span className="text-sm font-medium text-gray-700">文字起こし全文</span>
        <button
          onClick={async () => {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }}
          className="text-xs text-indigo-600 hover:underline"
        >
          {copied ? "コピー済み ✓" : "コピー"}
        </button>
      </div>
      <p className="p-4 text-sm text-gray-700 leading-loose whitespace-pre-wrap">{text}</p>
    </div>
  );
}

function Section({
  title,
  icon,
  children,
}: {
  title: string;
  icon: string;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-gray-100 bg-white p-5 shadow-sm">
      <h3 className="mb-3.5 flex items-center gap-2 text-base font-semibold text-gray-900">
        <span>{icon}</span>
        {title}
      </h3>
      {children}
    </div>
  );
}

// ── Icons ────────────────────────────────────────────────────────────────────

function CopyIcon() {
  return (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
      <rect x="9" y="9" width="13" height="13" rx="2" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={1.8} viewBox="0 0 24 24">
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  );
}

function PlusIcon() {
  return (
    <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

function PersonIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

function CalendarIcon({ className }: { className?: string }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <line x1="16" y1="2" x2="16" y2="6" />
      <line x1="8" y1="2" x2="8" y2="6" />
      <line x1="3" y1="10" x2="21" y2="10" />
    </svg>
  );
}
