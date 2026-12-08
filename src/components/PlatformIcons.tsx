import React from 'react';
import type { SupportedPlatform } from '../types/downloader';

interface IconProps {
  className?: string;
}

export const AppBrandMark: React.FC<IconProps> = ({ className = 'w-8 h-8' }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect width="64" height="64" rx="16" fill="#0E1513" />
    <rect
      x="1.5"
      y="1.5"
      width="61"
      height="61"
      rx="14.5"
      stroke="#10B981"
      strokeOpacity="0.32"
      strokeWidth="2"
    />
    <path
      d="M32 18V37"
      stroke="#34D399"
      strokeWidth="4.2"
      strokeLinecap="round"
    />
    <path
      d="M24 30L32 38L40 30"
      stroke="#34D399"
      strokeWidth="4.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M20 45H44"
      stroke="#10B981"
      strokeWidth="4"
      strokeLinecap="round"
    />
  </svg>
);

export const TikTokGlyph: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
    aria-hidden="true"
  >
    <path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5 2.59 2.59 0 0 1-2.59-2.59 2.59 2.59 0 0 1 2.59-2.59c.27 0 .53.04.77.12V9.68a5.7 5.7 0 0 0-.77-.05A5.74 5.74 0 0 0 4.1 15.3a5.74 5.74 0 0 0 5.75 5.7 5.74 5.74 0 0 0 5.75-5.7V8.98a7.35 7.35 0 0 0 4.3 1.38V7.28a4.28 4.28 0 0 1-3.3-1.46Z" />
  </svg>
);

export const XGlyph: React.FC<IconProps> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="currentColor"
    className={className}
    aria-hidden="true"
  >
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
  </svg>
);

export function getPlatformLabel(platform: SupportedPlatform): string {
  return platform === 'tiktok' ? 'تيك توك' : 'منصة إكس';
}
