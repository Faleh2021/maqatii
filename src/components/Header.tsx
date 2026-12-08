import React from 'react';
import { Smartphone } from 'lucide-react';
import { AppBrandMark } from './PlatformIcons';

interface HeaderProps {
  isInstalled: boolean;
  onInstallClick: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  isInstalled,
  onInstallClick,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-[#1A2521] bg-[#090D0C]/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-8 px-4 sm:px-6">
        <a
          href="#top"
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-[#F1F5F3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 rounded-lg"
        >
          <AppBrandMark className="h-8 w-8 shrink-0" />
          <span className="font-display text-lg font-bold tracking-tight">
            مقاطعي
          </span>
        </a>

        <nav
          aria-label="التنقل الرئيسي"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-[#9BA8A2]"
        >
          <a
            href="#recent-history"
            className="whitespace-nowrap shrink-0 py-1 hover:text-[#F1F5F3] transition-colors duration-150"
          >
            السجل الأخير
          </a>
          <a
            href="#how-to-copy"
            className="whitespace-nowrap shrink-0 py-1 hover:text-[#F1F5F3] transition-colors duration-150"
          >
            طريقة الاستخدام
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          {!isInstalled && (
            <button
              type="button"
              onClick={onInstallClick}
              className="inline-flex min-h-[44px] items-center gap-2 whitespace-nowrap shrink-0 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2 text-xs sm:text-sm font-medium text-emerald-300 hover:bg-emerald-500/20 hover:border-emerald-400/50 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 cursor-pointer"
            >
              <Smartphone className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>تثبيت التطبيق</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
