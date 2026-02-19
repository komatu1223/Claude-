import { NextRequest, NextResponse } from "next/server";
import { generateMinutes, ClaudeError } from "@/lib/claude";
import type { GenerateMinutesRequest, GenerateMinutesResponse, ApiError } from "@/types";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function POST(
  req: NextRequest
): Promise<NextResponse<GenerateMinutesResponse | ApiError>> {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { error: "Claude APIキーが設定されていません。環境変数 ANTHROPIC_API_KEY を設定してください。" },
      { status: 500 }
    );
  }

  let body: GenerateMinutesRequest;
  try {
    body = (await req.json()) as GenerateMinutesRequest;
  } catch {
    return NextResponse.json(
      { error: "リクエストボディの解析に失敗しました。" },
      { status: 400 }
    );
  }

  const { transcription } = body;
  if (!transcription || typeof transcription !== "string" || transcription.trim().length === 0) {
    return NextResponse.json(
      { error: "文字起こしテキストが空です。" },
      { status: 400 }
    );
  }

  if (transcription.length > 100_000) {
    return NextResponse.json(
      { error: "文字起こしテキストが長すぎます（上限: 100,000文字）。" },
      { status: 400 }
    );
  }

  try {
    const minutes = await generateMinutes(transcription, apiKey);
    return NextResponse.json({ minutes });
  } catch (err) {
    if (err instanceof ClaudeError) {
      return NextResponse.json(
        { error: err.message },
        { status: err.statusCode ?? 500 }
      );
    }
    console.error("[generate-minutes] unexpected error:", err);
    return NextResponse.json(
      { error: "議事録生成中に予期しないエラーが発生しました。" },
      { status: 500 }
    );
  }
}
