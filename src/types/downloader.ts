export type SupportedPlatform = 'tiktok' | 'x';

export type DownloaderMode = 'live' | 'preview';

export type RequestedQuality = 'hd' | 'sd' | 'audio';

export type ValidationErrorCode =
  | 'EMPTY_URL'
  | 'INVALID_URL'
  | 'UNSUPPORTED_PLATFORM'
  | 'INVALID_CLIP_URL'
  | 'CLIP_UNAVAILABLE'
  | 'UNSUPPORTED_FORMAT'
  | 'PREVIEW_DOWNLOAD_DISABLED'
  | 'BACKEND_NOT_CONFIGURED'
  | 'NETWORK_ERROR';

export interface ParsedClipUrl {
  isValid: boolean;
  normalizedUrl: string;
  platform: SupportedPlatform | null;
  clipId: string | null;
  authorHandle: string | null;
  errorCode?: ValidationErrorCode;
  errorMessage?: string;
}

export interface VideoQualityOption {
  id: string;
  label: string;
  sublabel: string;
  format: 'mp4' | 'mp3';
  resolution?: string;
  fileSizeLabel: string;
  watermarkFree: boolean;
  downloadUrl: string;
}

export interface ClipMetadata {
  id: string;
  platform: SupportedPlatform;
  sourceUrl: string;
  title: string;
  authorName: string;
  authorHandle: string;
  durationSeconds: number;
  durationFormatted: string;
  thumbnailUrl: string;
  aspectRatio: 'portrait' | 'landscape';
  qualities: VideoQualityOption[];
  fetchedAt: number;
  isPreviewMode: boolean;
}

export interface HistoryItem {
  id: string;
  platform: SupportedPlatform;
  sourceUrl: string;
  title: string;
  authorHandle: string;
  durationFormatted: string;
  thumbnailUrl: string;
  lastAction: 'fetched' | 'downloaded';
  selectedQualityLabel?: string;
  savedAt: number;
}

export interface DownloadResult {
  filename: string;
  completed: boolean;
  mimeType: string;
  sizeBytes: number;
  blob: Blob;
  file: File;
}

export interface DownloaderServiceError extends Error {
  code: ValidationErrorCode;
}
