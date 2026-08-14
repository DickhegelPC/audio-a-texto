export interface TranscriptionRecord {
  id: string;
  title: string;
  transcript: string;
  createdAt: string;
  durationSeconds: number;
  sourceType: "microphone" | "file";
  fileName?: string;
  fileSizeBytes?: number;
  mimeType: string;
  language: string;
  mode: "accurate" | "timestamps" | "dialogue" | "clean";
  audioUrl?: string; // Blob or Object URL for current session playback
  aiSummary?: string;
  aiKeyPoints?: string;
}

export type TranscriptionMode = "accurate" | "timestamps" | "dialogue" | "clean";

export interface TranscriptionSettings {
  language: string;
  mode: TranscriptionMode;
  customPrompt: string;
  enableLiveSpeechPreview: boolean;
}

export interface AudioProcessingState {
  isProcessing: boolean;
  progressMessage: string;
  error: string | null;
}
