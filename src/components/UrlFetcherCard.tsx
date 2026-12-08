import React from 'react';
import {
  AlertCircle,
  ClipboardPaste,
  Loader2,
  Search,
  X,
} from 'lucide-react';
import type { RequestedQuality, SupportedPlatform } from '../types/downloader';
import { getPlatformLabel, TikTokGlyph, XGlyph } from './PlatformIcons';

interface UrlFetcherCardProps {
  url: string;
  detectedPlatform: SupportedPlatform | null;
  requestedQuality: RequestedQuality;
  errorMessage: string | null;
  isFetching: boolean;
  onUrlChange: (value: string) => void;
  onRequestedQualityChange: (quality: RequestedQuality) => void;
  onPaste: () => void;
  onClear: () => void;
  onSubmit: (e: React.FormEvent) => void;
}

const QUALITY_OPTIONS: Array<{ value: RequestedQuality; label: string }> = [
  { value: 'hd', label: 'عالية HD' },
  { value: 'sd', label: 'قياسية SD' },
  { value: 'audio', label: 'صوت MP3' },
];

export const UrlFetcherCard: React.FC<UrlFetcherCardProps> = ({
  url,
  detectedPlatform,
  requestedQuality,
  errorMessage,
  isFetching,
  onUrlChange,
  onRequestedQualityChange,
  onPaste,
  onClear,
  onSubmit,
}) => {
  return (
    <section
      aria-labelledby="hero-heading"
      className="mx-auto max-w-3xl text-center"
    >
      <h1
        id="hero-heading"
        className="mx-auto max-w-2xl font-display text-[1.45rem] sm:text-4xl lg:text-[2.65rem] font-bold tracking-tight text-[#F1F5F3] leading-[1.38]"
      >
        <span className="block">
          حمّل مقاطع{' '}
          <span className="text-emerald-400">تيك توك وإكس</span>
        </span>
        <span className="block">بجودة عالية</span>
      </h1>
      <p className="mx-auto mt-3 max-w-xl text-sm sm:text-base text-[#9BA8A2] leading-relaxed">
        الصق رابط المقطع أدناه للتعرّف التلقائي على المنصة، ثم اختر الجودة
        المناسبة وحمّل الفيديو مباشرة على جهازك.
      </p>

      <form
        onSubmit={onSubmit}
        noValidate
        className="mt-7 rounded-2xl border border-[#1E2C27] bg-[#101715] p-4 sm:p-5 text-right shadow-xl shadow-black/30"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <label
            htmlFor="clip-url-input"
            className="text-xs sm:text-sm font-medium text-[#CBD5D0]"
          >
            رابط المقطع
          </label>

          {detectedPlatform && (
            <div
              data-testid="detected-platform-badge"
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/35 bg-emerald-500/12 px-2.5 py-1 text-xs font-medium text-emerald-300"
            >
              {detectedPlatform === 'tiktok' ? (
                <TikTokGlyph className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <XGlyph className="h-3.5 w-3.5 shrink-0" />
              )}
              <span className="whitespace-nowrap">
                تم التعرف: {getPlatformLabel(detectedPlatform)}
              </span>
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 min-w-0">
          <div className="relative flex-1 min-w-0">
            <input
              id="clip-url-input"
              type="url"
              dir="ltr"
              value={url}
              onChange={(e) => onUrlChange(e.target.value)}
              placeholder="https://www.tiktok.com/@user/video/... أو https://x.com/..."
              autoComplete="off"
              spellCheck={false}
              aria-invalid={Boolean(errorMessage)}
              aria-describedby={errorMessage ? 'url-error-message' : undefined}
              className={`h-12 w-full min-w-0 rounded-xl border bg-[#151E1B] px-4 text-left font-mono text-sm text-[#F1F5F3] placeholder:text-[#5F6E68] transition-colors focus:outline-none focus:ring-2 ${
                errorMessage
                  ? 'border-red-500/60 focus:border-red-400 focus:ring-red-500/30'
                  : 'border-[#25352F] focus:border-emerald-500 focus:ring-emerald-500/25'
              }`}
            />
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0 min-w-0">
            <button
              type="button"
              onClick={onPaste}
              aria-label="لصق من الحافظة"
              className="inline-flex min-h-[48px] flex-1 sm:flex-none items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-[#25352F] bg-[#151E1B] px-3 text-sm font-medium text-[#CBD5D0] hover:border-emerald-500/40 hover:text-[#F1F5F3] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              <ClipboardPaste className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>لصق</span>
            </button>

            {url.length > 0 && (
              <button
                type="button"
                onClick={onClear}
                aria-label="مسح الرابط"
                className="inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl border border-[#25352F] bg-[#151E1B] px-3 text-sm font-medium text-[#9BA8A2] hover:border-red-500/40 hover:text-red-300 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
              >
                <X className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="sr-only sm:not-sr-only sm:mr-1.5">مسح</span>
              </button>
            )}

            <button
              type="submit"
              disabled={isFetching}
              className="inline-flex min-h-[48px] flex-[1.5] sm:flex-none items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-emerald-600 px-4 sm:px-5 text-sm font-semibold text-white hover:bg-emerald-500 active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              {isFetching ? (
                <>
                  <Loader2
                    className="h-4 w-4 animate-spin shrink-0"
                    aria-hidden="true"
                  />
                  <span>جاري الجلب...</span>
                </>
              ) : (
                <>
                  <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>جلب المقطع</span>
                </>
              )}
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#1A2622] pt-3">
          <span className="text-xs text-[#9BA8A2]">الجودة المطلوبة عند الجلب:</span>
          <div
            role="group"
            aria-label="الجودة المطلوبة"
            className="inline-flex flex-wrap items-center gap-1.5"
          >
            {QUALITY_OPTIONS.map((option) => {
              const isActive = requestedQuality === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => onRequestedQualityChange(option.value)}
                  className={`min-h-[34px] rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                    isActive
                      ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                      : 'border-[#25352F] bg-[#151E1B] text-[#9BA8A2] hover:border-emerald-500/35 hover:text-[#F1F5F3]'
                  }`}
                >
                  {option.label}
                </button>
              );
            })}
          </div>
        </div>

        {errorMessage && (
          <div
            id="url-error-message"
            role="alert"
            className="mt-3.5 flex items-start gap-2.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs sm:text-sm text-red-200 leading-relaxed"
          >
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-red-400"
              aria-hidden="true"
            />
            <span className="break-words">{errorMessage}</span>
          </div>
        )}
      </form>
    </section>
  );
};
