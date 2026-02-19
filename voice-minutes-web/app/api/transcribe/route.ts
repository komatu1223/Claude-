import { NextRequest, NextResponse } from "next/server";
import { transcribeAudio, WhisperError } from "@/lib/whisper";
import type { TranscribeResponse, ApiError } from "@/types";

export const runtime = "nodejs";
// Allow up to 30s for large audio files
export const maxDuration = 300;

const ALLOWED_TYPES = new Set([
  "audio/m4a",
  "audio/x-m4a",
  "audio/mp4",
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/wave",
  "audio/x-wav",
  "audio/aac",
  "audio/ogg",
  "audio/webm",
]);

export async function POST(
  req: NextRequest
): Promise<NextResponse<TranscribeResponse | ApiError>> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "OpenAI APIキーが設定されていません。環境変数 OPENAI_API_KEY を設定してください。" },
      { status: 500 }
    );
  }

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json(
      { error: "リクエストの解析に失敗しました。" },
      { status: 400 }
    );
  }

  const file = formData.get("audio") as File | null;
  if (!file) {
    return NextResponse.json(
      { error: "音声ファイルが見つかりません。'audio' フィールドでファイルを送信してください。" },
      { status: 400 }
    );
  }

  // Basic type check (extension-based fallback since browser MIME types vary)
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const allowedExts = new Set(["m4a", "mp3", "wav", "aac", "ogg", "webm", "mp4"]);
  if (!ALLOWED_TYPES.has(file.type) && !allowedExts.has(ext)) {
    return NextResponse.json(
      { error: `非対応のファイル形式です: ${file.type || ext}。m4a / mp3 / wav / aac をお使いください。` },
      { status: 415 }
    );
  }

  try {
    const transcription = await transcribeAudio(file, file.name, apiKey);
    return NextResponse.json({ transcription });
  } catch (err) {
    if (err instanceof WhisperError) {
      return NextResponse.json(
        { error: err.message },
        { status: err.statusCode ?? 500 }
      );
    }
    console.error("[transcribe] unexpected error:", err);
    return NextResponse.json(
      { error: "文字起こし中に予期しないエラーが発生しました。" },
      { status: 500 }
    );
  }
}
