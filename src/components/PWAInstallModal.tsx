import React from 'react';
import { PlusSquare, Share, X } from 'lucide-react';
import { AppBrandMark } from './PlatformIcons';

interface PWAInstallModalProps {
  isOpen: boolean;
  isIOS: boolean;
  onClose: () => void;
}

export const PWAInstallModal: React.FC<PWAInstallModalProps> = ({
  isOpen,
  isIOS,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-[#1E2C27] bg-[#101715] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <AppBrandMark className="h-11 w-11 shrink-0" />
            <div>
              <h2
                id="pwa-modal-title"
                className="font-display text-lg font-bold text-[#F1F5F3]"
              >
                إضافة «مقاطعي» للشاشة الرئيسية
              </h2>
              <p className="text-xs text-[#9BA8A2]">
                يعمل كتطبيق مستقل بواجهة كاملة وسريعة
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة التثبيت"
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-[#9BA8A2] hover:bg-[#192420] hover:text-[#F1F5F3] transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 space-y-3 border-t border-[#1A2521] pt-5 text-sm text-[#D1DBD6]">
          {isIOS ? (
            <>
              <div className="flex items-start gap-3 rounded-xl bg-[#151E1B] p-3.5">
                <Share
                  className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400"
                  aria-hidden="true"
                />
                <p className="leading-relaxed">
                  1. افتح الموقع في متصفح <strong>Safari</strong> ثم اضغط على
                  زر <strong>المشاركة</strong> في الشريط السفلي.
                </p>
              </div>
              <div className="flex items-start gap-3 rounded-xl bg-[#151E1B] p-3.5">
                <PlusSquare
                  className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400"
                  aria-hidden="true"
                />
                <p className="leading-relaxed">
                  2. مرر للأسفل واختر{' '}
                  <strong>إضافة إلى الصفحة الرئيسية (Add to Home Screen)</strong>{' '}
                  ثم اضغط <strong>إضافة</strong>.
                </p>
              </div>
            </>
          ) : (
            <>
              <div className="rounded-xl bg-[#151E1B] p-3.5 leading-relaxed">
                <strong className="text-emerald-300">على الآيفون (Safari):</strong>{' '}
                اضغط زر المشاركة ثم اختر <strong>إضافة إلى الصفحة الرئيسية</strong>.
              </div>
              <div className="rounded-xl bg-[#151E1B] p-3.5 leading-relaxed">
                <strong className="text-emerald-300">على أندرويد أو سطح المكتب:</strong>{' '}
                افتح قائمة المتصفح (⋮) واختر <strong>تثبيت التطبيق</strong> أو{' '}
                <strong>إضافة إلى الشاشة الرئيسية</strong>.
              </div>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-6 min-h-[44px] w-full rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
        >
          حسناً، فهمت
        </button>
      </div>
    </div>
  );
};
