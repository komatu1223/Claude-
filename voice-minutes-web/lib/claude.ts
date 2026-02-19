import type { MeetingMinutes, ActionItem } from "@/types";

const CLAUDE_ENDPOINT = "https://api.anthropic.com/v1/messages";
const MODEL = "claude-opus-4-6";

export class ClaudeError extends Error {
  constructor(
    message: string,
    public statusCode?: number
  ) {
    super(message);
    this.name = "ClaudeError";
  }
}

function buildPrompt(transcription: string): string {
  return `以下の会議の文字起こしを分析し、議事録をJSON形式で作成してください。

文字起こし：
${transcription}

以下のJSON形式のみを出力してください（他のテキストは含めないこと）：

\`\`\`json
{
  "title": "会議タイトル（内容から適切に推測）",
  "summary": "会議全体の要約（3〜5文、日本語）",
  "bullet_points": [
    "主要な議論ポイント1",
    "主要な議論ポイント2"
  ],
  "action_items": [
    {
      "task": "具体的なタスクの説明",
      "assignee": "担当者名（不明な場合はnull）",
      "due_date": "期限（YYYY-MM-DD形式、不明な場合はnull）"
    }
  ]
}
\`\`\`

注意：
- すべて日本語で記述すること
- bullet_pointsは重要なポイントを3〜7個
- action_itemsは明確な宿題・タスクのみ（なければ空配列）
- JSONのみを出力し、前後に説明文を付けないこと`;
}

interface ClaudeRawMinutes {
  title: string;
  summary: string;
  bullet_points: string[];
  action_items: Array<{
    task: string;
    assignee: string | null;
    due_date: string | null;
  }>;
}

function extractJSON(text: string): string {
  // Try ```json ... ``` block
  const jsonBlockMatch = text.match(/```json\s*([\s\S]*?)\s*```/);
  if (jsonBlockMatch) return jsonBlockMatch[1];

  // Try ``` ... ``` block
  const codeBlockMatch = text.match(/```\s*([\s\S]*?)\s*```/);
  if (codeBlockMatch) return codeBlockMatch[1];

  // Try raw JSON object
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (jsonMatch) return jsonMatch[0];

  return text;
}

function parseMinutesJSON(raw: ClaudeRawMinutes, transcription: string): MeetingMinutes {
  const actionItems: ActionItem[] = (raw.action_items ?? []).map((item) => ({
    task: item.task,
    assignee: item.assignee ?? null,
    dueDate: item.due_date ?? null,
  }));

  return {
    title: raw.title ?? "議事録",
    summary: raw.summary ?? "",
    bulletPoints: raw.bullet_points ?? [],
    actionItems,
    transcription,
  };
}

export async function generateMinutes(
  transcription: string,
  apiKey: string
): Promise<MeetingMinutes> {
  const response = await fetch(CLAUDE_ENDPOINT, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 4096,
      messages: [{ role: "user", content: buildPrompt(transcription) }],
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    if (response.status === 401) {
      throw new ClaudeError("Claude APIキーが無効です。", 401);
    }
    if (response.status === 429) {
      throw new ClaudeError("APIのレート制限に達しました。しばらく待ってから再試行してください。", 429);
    }
    throw new ClaudeError(
      `Claude APIエラー (${response.status}): ${body}`,
      response.status
    );
  }

  const data = await response.json();
  const text: string = data?.content?.[0]?.text ?? "";

  if (!text) {
    throw new ClaudeError("Claude APIから空のレスポンスが返されました。");
  }

  try {
    const jsonText = extractJSON(text);
    const raw = JSON.parse(jsonText) as ClaudeRawMinutes;
    return parseMinutesJSON(raw, transcription);
  } catch {
    // Fallback: return the raw text as the summary
    return {
      title: "議事録",
      summary: text,
      bulletPoints: [],
      actionItems: [],
      transcription,
    };
  }
}
