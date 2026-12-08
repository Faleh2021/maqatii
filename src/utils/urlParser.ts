import type {
  ParsedClipUrl,
  SupportedPlatform,
  ValidationErrorCode,
} from '../types/downloader.ts';

const TIKTOK_HOSTS = new Set([
  'tiktok.com',
  'www.tiktok.com',
  'm.tiktok.com',
  'vm.tiktok.com',
  'vt.tiktok.com',
]);

const X_HOSTS = new Set([
  'x.com',
  'www.x.com',
  'mobile.x.com',
  'twitter.com',
  'www.twitter.com',
  'mobile.twitter.com',
]);

export const ERROR_MESSAGES: Record<ValidationErrorCode, string> = {
  EMPTY_URL: 'الرجاء إدخال أو لصق رابط المقطع أولاً.',
  INVALID_URL:
    'الرابط المدخل غير صالح. تأكد من نسخه كاملاً بحيث يبدأ بـ https://.',
  UNSUPPORTED_PLATFORM:
    'هذه المنصة غير مدعومة حالياً. يدعم التطبيق روابط تيك توك (TikTok) وإكس (X) فقط.',
  INVALID_CLIP_URL:
    'الرابط يشير إلى صفحة عامة وليس إلى مقطع فيديو محدد. انسخ رابط المنشور أو الفيديو مباشرة.',
  CLIP_UNAVAILABLE:
    'تعذر الوصول إلى المقطع. قد يكون الحساب خاصاً أو تم حذف المقطع أو تقييده.',
  UNSUPPORTED_FORMAT:
    'صيغة الملف المستلم غير مدعومة أو لا يحتوي المنشور على فيديو صالح للتحميل.',
  PREVIEW_DOWNLOAD_DISABLED:
    'هذا عرض تجريبي للواجهة فقط (لا ينزّل ملفاً). استخدم الجلب الفعلي بعد ضبط نقطة النهاية الخلفية لتنزيل الفيديو.',
  BACKEND_NOT_CONFIGURED:
    'التحميل الفعلي يحتاج إلى ربط خدمة خارجية لاحقاً عبر VITE_DOWNLOADER_API_URL، ويمكنك استخدام «الوضع التجريبي» بالأسفل لتجربة الواجهة والمعاينة فوراً.',
  NETWORK_ERROR:
    'حدث خطأ أثناء الاتصال بالخادم. تحقق من اتصالك بالإنترنت وحاول مجدداً.',
};

export function detectPlatformFromInput(rawInput: string): SupportedPlatform | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  const candidate = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  try {
    const parsed = new URL(candidate);
    const host = parsed.hostname.toLowerCase();
    if (TIKTOK_HOSTS.has(host) || host.endsWith('.tiktok.com')) {
      return 'tiktok';
    }
    if (X_HOSTS.has(host)) {
      return 'x';
    }
    return null;
  } catch {
    const lower = trimmed.toLowerCase();
    if (lower.includes('tiktok.com')) return 'tiktok';
    if (lower.includes('x.com/') || lower.includes('twitter.com/')) return 'x';
    return null;
  }
}

export function parseAndValidateClipUrl(rawInput: string): ParsedClipUrl {
  const trimmed = rawInput.trim();

  if (!trimmed) {
    return {
      isValid: false,
      normalizedUrl: '',
      platform: null,
      clipId: null,
      authorHandle: null,
      errorCode: 'EMPTY_URL',
      errorMessage: ERROR_MESSAGES.EMPTY_URL,
    };
  }

  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  let url: URL;
  try {
    url = new URL(withProtocol);
  } catch {
    return {
      isValid: false,
      normalizedUrl: trimmed,
      platform: null,
      clipId: null,
      authorHandle: null,
      errorCode: 'INVALID_URL',
      errorMessage: ERROR_MESSAGES.INVALID_URL,
    };
  }

  if (!['http:', 'https:'].includes(url.protocol) || !url.hostname.includes('.')) {
    return {
      isValid: false,
      normalizedUrl: trimmed,
      platform: null,
      clipId: null,
      authorHandle: null,
      errorCode: 'INVALID_URL',
      errorMessage: ERROR_MESSAGES.INVALID_URL,
    };
  }

  const host = url.hostname.toLowerCase();
  const path = url.pathname;

  // TikTok validation
  if (TIKTOK_HOSTS.has(host) || host.endsWith('.tiktok.com')) {
    const isShortHost = host === 'vm.tiktok.com' || host === 'vt.tiktok.com';

    if (isShortHost) {
      const code = path.replace(/^\/+|\/+$/g, '');
      if (code.length >= 4) {
        return {
          isValid: true,
          normalizedUrl: url.toString(),
          platform: 'tiktok',
          clipId: code,
          authorHandle: '@tiktok_creator',
        };
      }
      return {
        isValid: false,
        normalizedUrl: url.toString(),
        platform: 'tiktok',
        clipId: null,
        authorHandle: null,
        errorCode: 'INVALID_CLIP_URL',
        errorMessage: ERROR_MESSAGES.INVALID_CLIP_URL,
      };
    }

    // Standard TikTok URL: /@username/video/123456 or /t/ZTR... or /v/123456
    const videoMatch = path.match(/^\/(@[^/]+)\/video\/(\d+)/i);
    const shortPathMatch = path.match(/^\/t\/([A-Za-z0-9_-]{4,})/i);
    const legacyMatch = path.match(/^\/v\/(\d+)/i);

    if (videoMatch) {
      return {
        isValid: true,
        normalizedUrl: url.toString(),
        platform: 'tiktok',
        clipId: videoMatch[2],
        authorHandle: videoMatch[1],
      };
    }

    if (shortPathMatch) {
      return {
        isValid: true,
        normalizedUrl: url.toString(),
        platform: 'tiktok',
        clipId: shortPathMatch[1],
        authorHandle: '@tiktok_creator',
      };
    }

    if (legacyMatch) {
      return {
        isValid: true,
        normalizedUrl: url.toString(),
        platform: 'tiktok',
        clipId: legacyMatch[1],
        authorHandle: '@tiktok_creator',
      };
    }

    return {
      isValid: false,
      normalizedUrl: url.toString(),
      platform: 'tiktok',
      clipId: null,
      authorHandle: null,
      errorCode: 'INVALID_CLIP_URL',
      errorMessage: ERROR_MESSAGES.INVALID_CLIP_URL,
    };
  }

  // X / Twitter validation
  if (X_HOSTS.has(host)) {
    // Matches /:user/status/:id or /i/status/:id
    const statusMatch = path.match(/^\/([A-Za-z0-9_]+)\/status\/(\d+)/i);
    if (statusMatch) {
      const handle =
        statusMatch[1].toLowerCase() === 'i' ? '@x_creator' : `@${statusMatch[1]}`;
      return {
        isValid: true,
        normalizedUrl: url.toString(),
        platform: 'x',
        clipId: statusMatch[2],
        authorHandle: handle,
      };
    }

    return {
      isValid: false,
      normalizedUrl: url.toString(),
      platform: 'x',
      clipId: null,
      authorHandle: null,
      errorCode: 'INVALID_CLIP_URL',
      errorMessage: ERROR_MESSAGES.INVALID_CLIP_URL,
    };
  }

  return {
    isValid: false,
    normalizedUrl: url.toString(),
    platform: null,
    clipId: null,
    authorHandle: null,
    errorCode: 'UNSUPPORTED_PLATFORM',
    errorMessage: ERROR_MESSAGES.UNSUPPORTED_PLATFORM,
  };
}

export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}
