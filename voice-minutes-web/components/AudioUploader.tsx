"use client";

import { useCallback, useState, useRef } from "react";

interface AudioUploaderProps {
  onFileSelect: (file: File) => void;
  disabled?: boolean;
}

const ACCEPTED = [".m4a", ".mp3", ".wav", ".aac", ".ogg", ".webm"];
const ACCEPTED_MIME = [
  "audio/m4a",
  "audio/x-m4a",
  "audio/mp4",
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/aac",
  "audio/ogg",
  "audio/webm",
];

function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function AudioUploader({ onFileSelect, disabled }: AudioUploaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const validate = (file: File): string | null => {
    const ext = "." + file.name.split(".").pop()?.toLowerCase();
    if (!ACCEPTED.includes(ext) && !ACCEPTED_MIME.includes(file.type)) {
      return `非対応のファイル形式です: ${file.name}。${ACCEPTED.join(" / ")} をお使いください。`;
    }
    if (file.size > 25 * 1024 * 1024) {
      return `ファイルサイズが上限（25MB）を超えています: ${formatSize(file.size)}`;
    }
    return null;
  };

  const handleFile = useCallback(
    (file: File) => {
      const err = validate(file);
      if (err) {
        setError(err);
        setSelectedFile(null);
        return;
      }
      setError(null);
      setSelectedFile(file);
      onFileSelect(file);
    },
    [onFileSelect]
  );

  const onDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      if (disabled) return;
      const file = e.dataTransfer.files?.[0];
      if (file) handleFile(file);
    },
    [disabled, handleFile]
  );

  const onDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    if (!disabled) setIsDragging(true);
  };
  const onDragLeave = () => setIsDragging(false);

  const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
    // Reset input so the same file can be re-selected
    e.target.value = "";
  };

  return (
    <div className="w-full">
      <div
        onDrop={onDrop}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onClick={() => !disabled && inputRef.current?.click()}
        className={[
          "relative flex flex-col items-center justify-center gap-4",
          "rounded-2xl border-2 border-dashed p-10 text-center cursor-pointer",
          "transition-all duration-200 select-none",
          isDragging
            ? "border-indigo-500 bg-indigo-50 scale-[1.01]"
            : "border-gray-300 bg-gray-50 hover:border-indigo-400 hover:bg-indigo-50/50",
          disabled ? "opacity-60 cursor-not-allowed pointer-events-none" : "",
        ].join(" ")}
      >
        {/* Icon */}
        <div
          className={[
            "flex h-20 w-20 items-center justify-center rounded-full",
            isDragging ? "bg-indigo-100" : "bg-white shadow-sm border border-gray-100",
          ].join(" ")}
        >
          <MicWaveIcon className={isDragging ? "text-indigo-600" : "text-gray-400"} />
        </div>

        {selectedFile ? (
          <div className="flex flex-col items-center gap-1">
            <p className="font-semibold text-gray-800 text-lg">{selectedFile.name}</p>
            <p className="text-sm text-gray-500">{formatSize(selectedFile.size)}</p>
            <p className="text-xs text-indigo-600 mt-1">別のファイルを選ぶにはここをクリック</p>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2">
            <p className="text-lg font-semibold text-gray-700">
              音声ファイルをドロップ
            </p>
            <p className="text-sm text-gray-500">または クリックして選択</p>
            <p className="text-xs text-gray-400 mt-1">
              {ACCEPTED.join(" / ")} · 最大 25MB
            </p>
          </div>
        )}

        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED.join(",")}
          onChange={onInputChange}
          className="sr-only"
          aria-label="音声ファイルを選択"
        />
      </div>

      {error && (
        <div className="mt-3 flex items-start gap-2 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700 animate-fade-in">
          <span className="mt-0.5 shrink-0">⚠️</span>
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}

function MicWaveIcon({ className }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`h-9 w-9 ${className}`}
    >
      <path d="M12 2a3 3 0 0 1 3 3v7a3 3 0 0 1-6 0V5a3 3 0 0 1 3-3Z" />
      <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
      <line x1="12" x2="12" y1="19" y2="22" />
      <path d="M8 22h8" />
    </svg>
  );
}
