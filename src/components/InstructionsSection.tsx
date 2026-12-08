import React from 'react';
import { BookOpen } from 'lucide-react';
import { TikTokGlyph, XGlyph } from './PlatformIcons';

export const InstructionsSection: React.FC = () => {
  return (
    <section
      id="how-to-copy"
      aria-labelledby="guide-heading"
      className="min-w-0 w-full rounded-2xl border border-[#1E2C27] bg-[#101715] p-5"
    >
      <div className="flex items-center gap-2.5 border-b border-[#1A2521] pb-3.5">
        <BookOpen className="h-5 w-5 text-emerald-400" aria-hidden="true" />
        <h2
          id="guide-heading"
          className="font-display text-base sm:text-lg font-bold text-[#F1F5F3]"
        >
          طريقة نسخ الرابط
        </h2>
      </div>

      <div className="mt-4 space-y-4">
        <div className="border-b border-[#1A2521] pb-4">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#F1F5F3]">
            <TikTokGlyph className="h-4 w-4 text-emerald-400" />
            <span>من تطبيق تيك توك (TikTok)</span>
          </div>
          <ol className="mt-2 space-y-1.5 text-xs sm:text-sm text-[#9BA8A2] leading-relaxed list-decimal list-inside">
            <li>افتح المقطع الذي ترغب بحفظه داخل تطبيق تيك توك.</li>
            <li>
              اضغط على زر <strong className="text-[#CBD5D0]">مشاركة</strong>{' '}
              ثم اختر <strong className="text-[#CBD5D0]">نسخ الرابط</strong>.
            </li>
            <li>عد إلى هنا واضغط «لصق» ثم «جلب المقطع».</li>
          </ol>
        </div>

        <div>
          <div className="flex items-center gap-2 text-sm font-semibold text-[#F1F5F3]">
            <XGlyph className="h-4 w-4 text-emerald-400" />
            <span>من تطبيق إكس (X)</span>
          </div>
          <ol className="mt-2 space-y-1.5 text-xs sm:text-sm text-[#9BA8A2] leading-relaxed list-decimal list-inside">
            <li>افتح المنشور الذي يحتوي على الفيديو في منصة إكس.</li>
            <li>
              اضغط أيقونة <strong className="text-[#CBD5D0]">المشاركة</strong>{' '}
              أسفل المنشور واختر{' '}
              <strong className="text-[#CBD5D0]">نسخ الرابط</strong>.
            </li>
            <li>الصق الرابط في الحقل العلوي واختر الدقة المناسبة للتحميل.</li>
          </ol>
        </div>
      </div>
    </section>
  );
};
