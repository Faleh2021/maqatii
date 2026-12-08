import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  Film,
  ImageDown,
  Info,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import type { ClipMetadata, VideoQualityOption } from '../types/downloader';
import { downloaderService } from '../services/downloaderService';
import { getPlatformLabel, TikTokGlyph, XGlyph } from './PlatformIcons';

export type DownloadStage = 'idle' | 'preparing' | 'downloading' | 'done' | 'error';

interface ClipResultCardProps {
  clip: ClipMetadata;
  selectedQualityId: string;
  downloadStage: DownloadStage;
  downloadProgress: number | null;
  downloadErrorMessage: string | null;
  downloadCompletedMessage: string | null;
  preparedFile: File | null;
  isIOS: boolean;
  iosShareInstruction: string | null;
  onSelectQuality: (qualityId: string) => void;
  onDownload: (quality: VideoQualityOption) => void;
  onSaveToPhotos: () => void;
  onClosePreview: () => void;
}

export const ClipResultCard: React.FC<ClipResultCardProps> = ({
  clip,
  selectedQualityId,
  downloadStage,
  downloadProgress,
  downloadErrorMessage,
  downloadCompletedMessage,
  preparedFile,
  isIOS,
  iosShareInstruction,
  onSelectQuality,
  onDownload,
  onSaveToPhotos,
  onClosePreview,
}) => {
  const [imageError, setImageError] = useState(false);

  const selectedQuality =
    clip.qualities.find((q) => q.id === selectedQualityId) ?? clip.qualities[0];
  const isBusy =
    downloadStage === 'preparing' || downloadStage === 'downloading';
  const showSaveToPhotos =
    !clip.isPreviewMode &&
    isIOS &&
    Boolean(preparedFile) &&
    preparedFile?.type.startsWith('video/');
  const safeDirectDownloadUrl =
    !clip.isPreviewMode &&
    selectedQuality?.downloadUrl &&
    /^https?:\/\//i.test(selectedQuality.downloadUrl.trim())
      ? downloaderService.buildProxyDownloadUrl(
          selectedQuality.downloadUrl.trim(),
          downloaderService.buildDownloadFilename(clip, selectedQuality)
        )
      : null;

  return (
    <section
      aria-label="نتيجة جلب المقطع"
      data-testid="clip-result-card"
      className="mx-auto mt-6 max-w-3xl rounded-2xl border border-[#1E2C27] bg-[#101715] p-5 shadow-xl shadow-black/25"
    >
      <div className="grid grid-cols-1 gap-5 md:grid-cols-[240px_1fr] items-stretch min-w-0">
        {/* Thumbnail container with resilient CSS fallback */}
        <div className="relative overflow-hidden rounded-xl border border-[#22322C] bg-[#151E1B] min-h-[200px] min-w-0 flex items-center justify-center">
          {!imageError && clip.thumbnailUrl ? (
            <img
              src={clip.thumbnailUrl}
              alt={clip.title}
              referrerPolicy="no-referrer"
              onError={() => setImageError(true)}
              className="h-full w-full max-h-72 md:max-h-full object-cover"
            />
          ) : (
            <div className="flex flex-col items-center justify-center gap-2 p-6 text-center text-[#889690]">
              <Film className="h-8 w-8 text-emerald-400/70" aria-hidden="true" />
              <span className="text-xs leading-relaxed">{clip.title}</span>
            </div>
          )}

          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
          <div className="absolute bottom-2.5 right-2.5 left-2.5 flex items-center justify-between text-xs text-white/95">
            <span className="inline-flex items-center gap-1.5 font-medium">
              {clip.platform === 'tiktok' ? (
                <TikTokGlyph className="h-3.5 w-3.5 text-emerald-400" />
              ) : (
                <XGlyph className="h-3.5 w-3.5 text-emerald-400" />
              )}
              <span>{getPlatformLabel(clip.platform)}</span>
            </span>
            <span className="font-mono tabular-nums font-medium">
              {clip.durationFormatted}
            </span>
          </div>
        </div>

        {/* Details, Quality Options, and Download CTA */}
        <div className="flex min-w-0 flex-col justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#9BA8A2]">
              <span className="font-medium text-emerald-300">
                {getPlatformLabel(clip.platform)}
              </span>
              <span aria-hidden="true">·</span>
              <span dir="ltr" className="font-mono">
                {clip.authorHandle}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                المدة {clip.durationFormatted}
              </span>
            </div>

            <h2 className="mt-2 font-display text-lg sm:text-xl font-bold text-[#F1F5F3] leading-snug">
              {clip.title}
            </h2>
          </div>

          {/* Quality Selection */}
          <div>
            <div className="mb-2 flex items-center justify-between text-xs text-[#9BA8A2]">
              <span>اختر الجودة والصيغة</span>
              {selectedQuality.watermarkFree && (
                <span className="inline-flex items-center gap-1 text-emerald-300">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>بدون علامة مائية</span>
                </span>
              )}
            </div>

            <div className="grid gap-2 sm:grid-cols-3">
              {clip.qualities.map((quality) => {
                const isSelected = quality.id === selectedQuality.id;
                return (
                  <button
                    key={quality.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => onSelectQuality(quality.id)}
                    className={`min-h-[60px] rounded-xl border px-3 py-2.5 text-right transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                      isSelected
                        ? 'border-emerald-500 bg-emerald-500/12 text-[#F1F5F3]'
                        : 'border-[#23322D] bg-[#151E1B] text-[#CBD5D0] hover:border-emerald-500/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold truncate">
                        {quality.label}
                      </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-2 text-[11px] text-[#889690] font-mono tabular-nums">
                      <span dir="ltr">{quality.fileSizeLabel}</span>
                      <span className="uppercase">{quality.format}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Action area: Preview-only banner OR real download controls */}
          {clip.isPreviewMode ? (
            <div className="space-y-3 rounded-xl border border-[#24342E] bg-[#131C19] p-3.5">
              <div className="flex items-start gap-2.5 text-xs text-[#CBD5D0] leading-relaxed">
                <Info
                  className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400"
                  aria-hidden="true"
                />
                <span>
                  <strong>عرض تجريبي للواجهة فقط (لا ينزّل ملفاً)</strong> —
                  هذه البطاقة توضّح شكل النتيجة عند ربط التطبيق بنقطة النهاية
                  الخلفية.
                </span>
              </div>
              <button
                type="button"
                onClick={onClosePreview}
                className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl border border-[#2A3B34] bg-[#17221E] px-4 py-2 text-xs sm:text-sm font-medium text-[#CBD5D0] hover:border-emerald-500/40 hover:text-[#F1F5F3] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                إغلاق العرض التجريبي
              </button>
            </div>
          ) : (
            <div className="space-y-2.5">
              <button
                type="button"
                disabled={isBusy}
                onClick={() => onDownload(selectedQuality)}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-500 active:scale-[0.99] disabled:opacity-75 disabled:cursor-not-allowed transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                {downloadStage === 'preparing' ? (
                  <>
                    <Loader2
                      className="h-4 w-4 animate-spin shrink-0"
                      aria-hidden="true"
                    />
                    <span>جاري تحضير الملف من الخادم...</span>
                  </>
                ) : downloadStage === 'downloading' ? (
                  <>
                    <Loader2
                      className="h-4 w-4 animate-spin shrink-0"
                      aria-hidden="true"
                    />
                    <span className="tabular-nums">
                      {downloadProgress !== null
                        ? `جاري تنزيل الفيديو... ${downloadProgress}%`
                        : 'جاري تنزيل ملف الفيديو...'}
                    </span>
                  </>
                ) : (
                  <>
                    <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">
                      تنزيل الملف ({selectedQuality.label} ·{' '}
                      <span dir="ltr" className="inline-block">
                        {selectedQuality.fileSizeLabel}
                      </span>
                      )
                    </span>
                  </>
                )}
              </button>

              {isBusy && (
                <div
                  aria-label="تقدم التنزيل"
                  role="progressbar"
                  aria-valuenow={downloadProgress ?? undefined}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  className="h-2 w-full overflow-hidden rounded-full bg-[#18221F]"
                >
                  <div
                    className={`h-full bg-emerald-500 transition-[width] duration-200 ${
                      downloadProgress === null ? 'w-1/2 animate-pulse' : ''
                    }`}
                    style={
                      downloadProgress !== null
                        ? { width: `${downloadProgress}%` }
                        : undefined
                    }
                  />
                </div>
              )}

              {downloadStage === 'error' && downloadErrorMessage && (
                <div className="space-y-2.5">
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2.5 text-xs text-red-200 leading-relaxed"
                  >
                    <AlertCircle
                      className="mt-0.5 h-4 w-4 shrink-0 text-red-400"
                      aria-hidden="true"
                    />
                    <span className="break-words">{downloadErrorMessage}</span>
                  </div>

                  {safeDirectDownloadUrl && (
                    <a
                      href={safeDirectDownloadUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      referrerPolicy="no-referrer"
                      data-testid="direct-mp4-fallback-link"
                      className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/45 bg-emerald-500/12 px-4 py-2.5 text-sm font-semibold text-emerald-300 hover:bg-emerald-500/20 hover:text-emerald-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                    >
                      <ExternalLink
                        className="h-4 w-4 shrink-0"
                        aria-hidden="true"
                      />
                      <span>فتح رابط MP4 المباشر</span>
                    </a>
                  )}
                </div>
              )}

              {downloadStage === 'done' && downloadCompletedMessage && (
                <div
                  role="status"
                  className="flex items-center gap-2 text-xs font-medium text-emerald-300"
                >
                  <CheckCircle2
                    className="h-4 w-4 shrink-0 text-emerald-400"
                    aria-hidden="true"
                  />
                  <span>{downloadCompletedMessage}</span>
                </div>
              )}

              {showSaveToPhotos && (
                <button
                  type="button"
                  onClick={onSaveToPhotos}
                  className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/12 px-4 py-2.5 text-sm font-semibold text-emerald-300 hover:bg-emerald-500/20 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
                >
                  <ImageDown className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>حفظ في الصور</span>
                </button>
              )}

              {iosShareInstruction && (
                <div
                  role="status"
                  className="rounded-xl border border-[#24342E] bg-[#131C19] px-3.5 py-2.5 text-xs text-[#CBD5D0] leading-relaxed"
                >
                  {iosShareInstruction}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
