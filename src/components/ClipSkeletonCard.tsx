import React from 'react';

export const ClipSkeletonCard: React.FC = () => {
  return (
    <div
      aria-busy="true"
      aria-label="جاري جلب بيانات المقطع"
      className="mx-auto mt-6 max-w-3xl rounded-2xl border border-[#1E2C27] bg-[#101715] p-5"
    >
      <div className="grid gap-5 md:grid-cols-[240px_1fr] items-stretch">
        <div className="h-56 md:h-full min-h-[210px] w-full animate-pulse rounded-xl bg-[#18221F]" />
        <div className="flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="h-3.5 w-44 animate-pulse rounded bg-[#18221F]" />
            <div className="h-6 w-11/12 animate-pulse rounded bg-[#18221F]" />
            <div className="h-5 w-2/3 animate-pulse rounded bg-[#18221F]" />
          </div>
          <div className="grid gap-2.5 sm:grid-cols-3">
            <div className="h-16 animate-pulse rounded-xl bg-[#18221F]" />
            <div className="h-16 animate-pulse rounded-xl bg-[#18221F]" />
            <div className="h-16 animate-pulse rounded-xl bg-[#18221F]" />
          </div>
          <div className="h-12 w-full animate-pulse rounded-xl bg-[#18221F]" />
        </div>
      </div>
    </div>
  );
};
