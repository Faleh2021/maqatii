import React from 'react';
import { History, RotateCcw, Trash2, X } from 'lucide-react';
import type { HistoryItem } from '../types/downloader';
import { getPlatformLabel, TikTokGlyph, XGlyph } from './PlatformIcons';

interface HistorySectionProps {
  items: HistoryItem[];
  onReuseUrl: (url: string) => void;
  onRemoveItem: (id: string) => void;
  onClearAll: () => void;
}

export const HistorySection: React.FC<HistorySectionProps> = ({
  items,
  onReuseUrl,
  onRemoveItem,
  onClearAll,
}) => {
  return (
    <section
      id="recent-history"
      aria-labelledby="history-heading"
      className="min-w-0 w-full rounded-2xl border border-[#1E2C27] bg-[#101715] p-5"
    >
      <div className="flex items-center justify-between gap-4 border-b border-[#1A2521] pb-3.5">
        <div className="flex items-center gap-2.5">
          <History className="h-5 w-5 text-emerald-400" aria-hidden="true" />
          <h2
            id="history-heading"
            className="font-display text-base sm:text-lg font-bold text-[#F1F5F3]"
          >
            السجل الأخير
          </h2>
          <span className="font-mono text-xs tabular-nums text-[#889690]">
            ({items.length})
          </span>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={onClearAll}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[#9BA8A2] hover:bg-red-500/10 hover:text-red-300 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            <span>مسح السجل</span>
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="py-10 text-center">
          <p className="text-sm font-medium text-[#CBD5D0]">
            لا توجد روابط محفوظة بعد
          </p>
          <p className="mt-1.5 text-xs text-[#889690] leading-relaxed">
            ستظهر هنا آخر المقاطع التي قمت بجلبها أو تحميلها للوصول السريع
            لاحقاً.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-[#1A2521]">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-3 py-3 first:pt-3.5 last:pb-1"
            >
              <button
                type="button"
                onClick={() => onReuseUrl(item.sourceUrl)}
                className="group flex min-w-0 flex-1 items-center gap-3 text-right cursor-pointer rounded-xl p-1 -m-1 hover:bg-[#151E1B] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
              >
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#151E1B] text-emerald-400 border border-[#23322D]">
                  {item.platform === 'tiktok' ? (
                    <TikTokGlyph className="h-4 w-4" />
                  ) : (
                    <XGlyph className="h-4 w-4" />
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-[#F1F5F3] group-hover:text-emerald-300 transition-colors">
                    {item.title}
                  </p>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[#889690]">
                    <span>{getPlatformLabel(item.platform)}</span>
                    <span aria-hidden="true">·</span>
                    <span dir="ltr" className="font-mono">
                      {item.authorHandle}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {item.durationFormatted}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span
                      className={
                        item.lastAction === 'downloaded'
                          ? 'text-emerald-400'
                          : 'text-[#9BA8A2]'
                      }
                    >
                      {item.lastAction === 'downloaded'
                        ? 'تم التحميل'
                        : 'تم الجلب'}
                    </span>
                  </div>
                </div>

                <RotateCcw
                  className="h-4 w-4 shrink-0 text-[#6B7A74] group-hover:text-emerald-400 transition-colors"
                  aria-hidden="true"
                />
              </button>

              <button
                type="button"
                onClick={() => onRemoveItem(item.id)}
                aria-label={`حذف ${item.title} من السجل`}
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-[#6B7A74] hover:bg-[#18221F] hover:text-red-300 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-400"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};
