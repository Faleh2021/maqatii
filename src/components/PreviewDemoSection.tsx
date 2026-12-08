import React from 'react';
import { Eye } from 'lucide-react';
import { SAMPLE_CLIP_URLS } from '../services/downloaderService';
import { TikTokGlyph, XGlyph } from './PlatformIcons';

interface PreviewDemoSectionProps {
  isFetching: boolean;
  onPreviewSample: (sampleUrl: string) => void;
}

export const PreviewDemoSection: React.FC<PreviewDemoSectionProps> = ({
  isFetching,
  onPreviewSample,
}) => {
  return (
    <section
      id="preview-demo"
      aria-labelledby="preview-demo-heading"
      className="mt-8 rounded-2xl border border-[#1E2C27] bg-[#101715] p-5"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#1A2521] pb-3.5">
        <div className="flex items-center gap-2.5">
          <Eye className="h-5 w-5 text-emerald-400 shrink-0" aria-hidden="true" />
          <div>
            <h2
              id="preview-demo-heading"
              className="font-display text-base sm:text-lg font-bold text-[#F1F5F3]"
            >
              الوضع التجريبي
            </h2>
            <p className="text-xs text-[#9BA8A2]">
              عرض تجريبي للواجهة فقط (لا ينزّل ملفاً)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isFetching}
            onClick={() => onPreviewSample(SAMPLE_CLIP_URLS.tiktok)}
            className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl border border-[#25352F] bg-[#151E1B] px-3.5 py-2 text-xs sm:text-sm font-medium text-[#CBD5D0] hover:border-emerald-500/40 hover:text-[#F1F5F3] disabled:opacity-60 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            <TikTokGlyph className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
            <span>معاينة تيك توك</span>
          </button>

          <button
            type="button"
            disabled={isFetching}
            onClick={() => onPreviewSample(SAMPLE_CLIP_URLS.x)}
            className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-xl border border-[#25352F] bg-[#151E1B] px-3.5 py-2 text-xs sm:text-sm font-medium text-[#CBD5D0] hover:border-emerald-500/40 hover:text-[#F1F5F3] disabled:opacity-60 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
          >
            <XGlyph className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
            <span>معاينة إكس</span>
          </button>

          <button
            type="button"
            disabled={isFetching}
            onClick={() => onPreviewSample(SAMPLE_CLIP_URLS.error)}
            className="inline-flex min-h-[44px] items-center whitespace-nowrap rounded-xl border border-[#25352F] bg-[#151E1B] px-3.5 py-2 text-xs sm:text-sm font-medium text-[#9BA8A2] hover:border-red-500/40 hover:text-red-200 disabled:opacity-60 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
          >
            <span>معاينة حالة خطأ</span>
          </button>
        </div>
      </div>
    </section>
  );
};
