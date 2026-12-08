import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-[#1A2521] bg-[#090D0C]">
      <div className="mx-auto flex max-w-5xl flex-col sm:flex-row items-center justify-between gap-3 px-4 py-6 sm:px-6 text-xs text-[#7D8C86]">
        <p>مقاطعي — أداة حفظ مقاطع الفيديو من تيك توك وإكس</p>
        <p className="font-medium text-[#9BA8A2]">
          صُمم وطُوّر بواسطة{' '}
          <span dir="ltr" className="font-mono text-emerald-400">
            Abu_yasser
          </span>
        </p>
      </div>
    </footer>
  );
};
