const WHISPER_ENDPOINT = "https://api.openai.com/v1/audio/transcriptions";
const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25MB

export class WhisperError extends Error {
  constructor(
    message: string,
    public statusCode?: number
  ) {
    super(message);
    this.name = "WhisperError";
  }
}

export async function transcribeAudio(
  file: File | Blob,
  fileName: string,
  apiKey: string
): Promise<string> {
  if (file.size > MAX_FILE_SIZE) {
    throw new WhisperError(
      `ファイルサイズが上限（25MB）を超えています。現在: ${(file.size / 1024 / 1024).toFixed(1)}MB`
    );
  }

  const formData = new FormData();
  formData.append("file", file, fileName);
  formData.append("model", "whisper-1");
  formData.append("language", "ja");
  formData.append("response_format", "json");

  const response = await fetch(WHISPER_ENDPOINT, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
    body: formData,
  });

  if (!response.ok) {
    const body = await response.text();
    if (response.status === 401) {
      throw new WhisperError("OpenAI APIキーが無効です。", 401);
    }
    if (response.status === 429) {
      throw new WhisperError("APIのレート制限に達しました。しばらく待ってから再試行してください。", 429);
    }
    throw new WhisperError(
      `Whisper APIエラー (${response.status}): ${body}`,
      response.status
    );
  }

  const data = (await response.json()) as { text: string };
  return data.text;
}
