export interface ActionItem {
  task: string;
  assignee: string | null;
  dueDate: string | null;
}

export interface MeetingMinutes {
  title: string;
  summary: string;
  bulletPoints: string[];
  actionItems: ActionItem[];
  transcription: string;
}

// Web Speech API を使うため "uploading" / "transcribing" は不要
export type ProcessingStep =
  | "idle"
  | "generating"
  | "done"
  | "error";

export interface ProcessingState {
  step: ProcessingStep;
  progress: number; // 0–100
  message: string;
}

// API request/response shapes
export interface GenerateMinutesRequest {
  transcription: string;
}

export interface GenerateMinutesResponse {
  minutes: MeetingMinutes;
}

export interface ApiError {
  error: string;
}
