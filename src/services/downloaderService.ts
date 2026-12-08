import type {
  ClipMetadata,
  DownloaderMode,
  DownloaderServiceError,
  DownloadResult,
  RequestedQuality,
  SupportedPlatform,
  VideoQualityOption,
} from '../types/downloader.ts';
import {
  ERROR_MESSAGES,
  formatDuration,
  parseAndValidateClipUrl,
} from '../utils/urlParser.ts';

export interface DownloaderServiceConfig {
  endpointUrl?: string;
  previewDelayMs?: number;
  fetchImpl?: typeof fetch;
}

export interface DownloadProgressCallbacks {
  onStageChange?: (stage: 'preparing' | 'downloading') => void;
  onProgress?: (percent: number | null) => void;
}

const PREVIEW_THUMBNAILS = {
  tiktok: './src/assets/images/preview_tiktok_coffee_1796728290260.jpg',
  xDesert: './src/assets/images/preview_x_desert_1796728286657.jpg',
  xTech: './src/assets/images/preview_x_tech_1796728288065.jpg',
} as const;

export const SAMPLE_CLIP_URLS = {
  tiktok: 'https://www.tiktok.com/@barista_craft/video/7394812049182736129',
  x: 'https://x.com/saudi_lens/status/1854920184726192831',
  error: 'https://x.com/user/status/4040000000',
} as const;

function createServiceError(
  code: DownloaderServiceError['code'],
  message?: string
): DownloaderServiceError {
  const err = new Error(message ?? ERROR_MESSAGES[code]) as DownloaderServiceError;
  err.name = 'DownloaderServiceError';
  err.code = code;
  return err;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function buildPreviewClip(
  normalizedUrl: string,
  platform: 'tiktok' | 'x',
  clipId: string,
  authorHandle: string
): ClipMetadata {
  if (platform === 'tiktok') {
    const durationSeconds = 42;
    return {
      id: `tt-${clipId}`,
      platform: 'tiktok',
      sourceUrl: normalizedUrl,
      title: 'تحضير القهوة المختصة بالتقطير اليدوي — إضاءة صباحية هادئة',
      authorName: 'حِرَف القهوة',
      authorHandle,
      durationSeconds,
      durationFormatted: formatDuration(durationSeconds),
      thumbnailUrl: PREVIEW_THUMBNAILS.tiktok,
      aspectRatio: 'portrait',
      fetchedAt: Date.now(),
      isPreviewMode: true,
      qualities: [
        {
          id: 'tt-hd-nowm',
          label: 'بدون علامة مائية (HD)',
          sublabel: 'MP4 · 1080×1920 · 60fps',
          format: 'mp4',
          resolution: '1080p',
          fileSizeLabel: '14.8 MB',
          watermarkFree: true,
          downloadUrl: '',
        },
        {
          id: 'tt-sd',
          label: 'جودة قياسية سريعة',
          sublabel: 'MP4 · 720×1280 · حجم أخف',
          format: 'mp4',
          resolution: '720p',
          fileSizeLabel: '6.4 MB',
          watermarkFree: true,
          downloadUrl: '',
        },
        {
          id: 'tt-audio',
          label: 'استخراج الصوت فقط',
          sublabel: 'MP3 · 320 kbps',
          format: 'mp3',
          fileSizeLabel: '1.9 MB',
          watermarkFree: true,
          downloadUrl: '',
        },
      ],
    };
  }

  const useTechThumb = clipId.endsWith('2') || normalizedUrl.includes('tech');
  const durationSeconds = useTechThumb ? 78 : 114;

  return {
    id: `x-${clipId}`,
    platform: 'x',
    sourceUrl: normalizedUrl,
    title: useTechThumb
      ? 'تجهيز مساحة العمل المينيمالية ولوحة المفاتيح الميكانيكية للبرمجة'
      : 'مشهد جوي لكثبان الصحراء عند الغسق بألوان الشفق الهادئة',
    authorName: useTechThumb ? 'تقنية وتصميم' : 'عدسة الصحراء',
    authorHandle,
    durationSeconds,
    durationFormatted: formatDuration(durationSeconds),
    thumbnailUrl: useTechThumb
      ? PREVIEW_THUMBNAILS.xTech
      : PREVIEW_THUMBNAILS.xDesert,
    aspectRatio: 'landscape',
    fetchedAt: Date.now(),
    isPreviewMode: true,
    qualities: [
      {
        id: 'x-1080',
        label: 'جودة فائقة (Full HD)',
        sublabel: 'MP4 · 1920×1080 · صوت نقي',
        format: 'mp4',
        resolution: '1080p',
        fileSizeLabel: '22.4 MB',
        watermarkFree: true,
        downloadUrl: '',
      },
      {
        id: 'x-720',
        label: 'جودة عالية (HD)',
        sublabel: 'MP4 · 1280×720 · متوازن',
        format: 'mp4',
        resolution: '720p',
        fileSizeLabel: '11.2 MB',
        watermarkFree: true,
        downloadUrl: '',
      },
      {
        id: 'x-480',
        label: 'توفير البيانات (SD)',
        sublabel: 'MP4 · 854×480 · مناسب للجوال',
        format: 'mp4',
        resolution: '480p',
        fileSizeLabel: '5.1 MB',
        watermarkFree: true,
        downloadUrl: '',
      },
    ],
  };
}

export const DEFAULT_EXTRACTOR_ENDPOINT =
  'https://maqatii-service-1127.ai.studio/api/extract';
export const DEFAULT_DOWNLOAD_PROXY_ORIGIN =
  'https://maqatii-service-1127.ai.studio';

function isCrossOriginUrl(targetUrl: string): boolean {
  if (typeof window === 'undefined' || !window.location?.origin) return false;
  try {
    return new URL(targetUrl, window.location.href).origin !== window.location.origin;
  } catch {
    return false;
  }
}

function diagnoseFetchFailure(
  error: unknown,
  targetUrl: string,
  actionLabel: string
): DownloaderServiceError {
  if ((error as DownloaderServiceError)?.name === 'DownloaderServiceError') {
    return error as DownloaderServiceError;
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return createServiceError(
      'NETWORK_ERROR',
      'لا يوجد اتصال بالإنترنت حالياً. تحقق من الشبكة وحاول مجدداً.'
    );
  }

  if (error instanceof DOMException && error.name === 'AbortError') {
    return createServiceError(
      'NETWORK_ERROR',
      'انتهت مهلة الاتصال بالخادم قبل استلام الرد. يرجى المحاولة مرة أخرى.'
    );
  }

  const rawDetail =
    error instanceof Error && error.message ? error.message.trim() : '';
  const detailSuffix = rawDetail ? ` (${rawDetail})` : '';

  if (
    isCrossOriginUrl(targetUrl) &&
    (error instanceof TypeError ||
      /failed to fetch|load failed|networkerror|cors/i.test(rawDetail))
  ) {
    return createServiceError(
      'NETWORK_ERROR',
      `تعذر ${actionLabel} بسبب رفض CORS من الخادم أو حظر الوصول عبر المتصفح أو عدم استجابة الخادم${detailSuffix}.`
    );
  }

  return createServiceError(
    'NETWORK_ERROR',
    `تعذر ${actionLabel} بسبب خطأ في الشبكة أو تعذر الوصول للخادم${detailSuffix}.`
  );
}

function buildQualityOptionFromDirectResponse(
  requestedQuality: RequestedQuality,
  downloadUrl: string,
  fileSizeLabel?: string
): VideoQualityOption {
  if (requestedQuality === 'audio') {
    return {
      id: 'audio',
      label: 'استخراج الصوت فقط',
      sublabel: 'MP3 · صوت نقي',
      format: 'mp3',
      fileSizeLabel: fileSizeLabel || 'MP3',
      watermarkFree: true,
      downloadUrl,
    };
  }
  if (requestedQuality === 'sd') {
    return {
      id: 'sd',
      label: 'جودة قياسية (SD)',
      sublabel: 'MP4 · حجم أخف',
      format: 'mp4',
      resolution: '720p',
      fileSizeLabel: fileSizeLabel || 'SD MP4',
      watermarkFree: true,
      downloadUrl,
    };
  }
  return {
    id: 'hd',
    label: 'جودة عالية (HD)',
    sublabel: 'MP4 · جاهز للتحميل',
    format: 'mp4',
    resolution: '1080p',
    fileSizeLabel: fileSizeLabel || 'HD MP4',
    watermarkFree: true,
    downloadUrl,
  };
}

export class DownloaderService {
  private readonly endpointUrl: string;
  private readonly baseOriginUrl: string;
  private readonly previewDelayMs: number;
  private readonly fetchImpl: typeof fetch;

  constructor(config: DownloaderServiceConfig = {}) {
    const envMeta =
      typeof import.meta !== 'undefined'
        ? (import.meta as unknown as { env?: Record<string, string | undefined> })
        : undefined;
    const envEndpoint = envMeta?.env?.VITE_DOWNLOADER_API_URL?.trim();
    const rawEndpoint =
      config.endpointUrl !== undefined
        ? config.endpointUrl.trim()
        : envEndpoint || DEFAULT_EXTRACTOR_ENDPOINT;

    this.endpointUrl = rawEndpoint.replace(/\/+$/, '');
    this.baseOriginUrl = this.endpointUrl.replace(/\/api\/extract$/i, '');
    this.previewDelayMs = config.previewDelayMs ?? 450;
    this.fetchImpl =
      config.fetchImpl ??
      ((input, init) => globalThis.fetch(input, init));
  }

  public isBackendConfigured(): boolean {
    return this.endpointUrl.length > 0;
  }

  public getBaseEndpoint(): string {
    return this.baseOriginUrl;
  }

  public getExtractEndpoint(): string {
    if (!this.endpointUrl) return '/api/extract';
    if (/\/api\/extract$/i.test(this.endpointUrl)) {
      return this.endpointUrl;
    }
    return `${this.endpointUrl}/api/extract`;
  }

  private resolveEndpointPath(path: string): string {
    if (!path) return path;
    if (/^https?:\/\//i.test(path) || path.startsWith('data:') || path.startsWith('blob:')) {
      return path;
    }
    if (!this.baseOriginUrl) return path;
    return `${this.baseOriginUrl}${path.startsWith('/') ? path : `/${path}`}`;
  }

  public buildDownloadFilename(
    clip: Pick<ClipMetadata, 'id'>,
    quality: Pick<VideoQualityOption, 'id' | 'format'>
  ): string {
    const safeSlug = clip.id.replace(/[^a-zA-Z0-9_-]/g, '') || 'clip';
    return `maqatie-${safeSlug}-${quality.id}.${quality.format}`;
  }

  public buildProxyDownloadUrl(downloadUrl: string, filename: string): string {
    const resolvedSource = this.resolveEndpointPath(downloadUrl.trim());
    const proxyBase = `${this.baseOriginUrl || DEFAULT_DOWNLOAD_PROXY_ORIGIN}/api/download`;

    if (
      resolvedSource === proxyBase ||
      resolvedSource.startsWith(`${proxyBase}?`)
    ) {
      return resolvedSource;
    }

    return `${proxyBase}?url=${encodeURIComponent(resolvedSource)}&filename=${encodeURIComponent(filename)}`;
  }

  public async fetchClipMetadata(
    rawUrl: string,
    mode: DownloaderMode = 'live',
    requestedQuality: RequestedQuality = 'hd'
  ): Promise<ClipMetadata> {
    const parsed = parseAndValidateClipUrl(rawUrl);
    if (!parsed.isValid || !parsed.platform || !parsed.clipId) {
      throw createServiceError(
        parsed.errorCode ?? 'INVALID_URL',
        parsed.errorMessage
      );
    }

    if (mode === 'preview') {
      if (this.previewDelayMs > 0) {
        await sleep(this.previewDelayMs);
      }

      const lower = parsed.normalizedUrl.toLowerCase();
      if (
        lower.includes('404') ||
        lower.includes('error') ||
        lower.includes('private') ||
        lower.includes('unavailable')
      ) {
        throw createServiceError('CLIP_UNAVAILABLE');
      }

      return buildPreviewClip(
        parsed.normalizedUrl,
        parsed.platform,
        parsed.clipId,
        parsed.authorHandle ?? '@creator'
      );
    }

    if (!this.isBackendConfigured()) {
      throw createServiceError('BACKEND_NOT_CONFIGURED');
    }

    const extractUrl = this.getExtractEndpoint();
    let response: Response;
    try {
      response = await this.fetchImpl(extractUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: parsed.normalizedUrl,
          quality: requestedQuality,
          platform: parsed.platform,
        }),
      });
    } catch (error) {
      throw diagnoseFetchFailure(error, extractUrl, 'الاتصال بخدمة استخراج المقاطع');
    }

    interface ExtractApiPayload extends Partial<ClipMetadata> {
      ok?: boolean;
      thumbnail?: string;
      downloadUrl?: string;
      duration?: number;
      author?: string;
      fileSizeLabel?: string;
      code?: DownloaderServiceError['code'];
      message?: string;
      error?: string;
    }

    const contentType = (response.headers.get('content-type') ?? '').toLowerCase();
    let rawText = '';
    try {
      rawText = await response.text();
    } catch (error) {
      throw diagnoseFetchFailure(error, extractUrl, 'قراءة استجابة الخادم');
    }

    let payload: ExtractApiPayload | null = null;
    if (rawText.trim()) {
      try {
        payload = JSON.parse(rawText) as ExtractApiPayload;
      } catch {
        payload = null;
      }
    }

    if (!payload) {
      const looksLikeAuthOrHtml =
        response.status === 401 ||
        response.status === 403 ||
        rawText.includes('__cookie_check') ||
        response.url.includes('__cookie_check') ||
        contentType.includes('text/html') ||
        /^\s*</.test(rawText);

      if (looksLikeAuthOrHtml) {
        throw createServiceError(
          'NETWORK_ERROR',
          `استجاب الخادم بصفحة HTML أو تحقق/مصادقة بدلاً من بيانات JSON (HTTP ${response.status}). تأكد أن نقطة النهاية عامة وتسمح بطلبات المتصفح المباشرة.`
        );
      }

      throw createServiceError(
        response.ok ? 'CLIP_UNAVAILABLE' : 'NETWORK_ERROR',
        `استجاب الخادم بصيغة غير صالحة (HTTP ${response.status}${contentType ? ` · ${contentType}` : ''}).`
      );
    }

    const serverError = (payload.error ?? payload.message ?? '').trim();

    if (!response.ok || payload.ok === false) {
      const fallbackCode: DownloaderServiceError['code'] =
        response.status === 404 ||
        response.status === 403 ||
        response.status === 422 ||
        response.status === 400
          ? 'CLIP_UNAVAILABLE'
          : 'NETWORK_ERROR';
      const code: DownloaderServiceError['code'] =
        payload.code && payload.code in ERROR_MESSAGES ? payload.code : fallbackCode;

      const detailedMessage =
        serverError || `رفض الخادم طلب الاستخراج (HTTP ${response.status}).`;
      throw createServiceError(code, detailedMessage);
    }

    const normalizedQualities: VideoQualityOption[] =
      Array.isArray(payload.qualities) && payload.qualities.length > 0
        ? payload.qualities.map((q) => ({
            ...q,
            downloadUrl: q.downloadUrl
              ? this.resolveEndpointPath(q.downloadUrl)
              : '',
          }))
        : typeof payload.downloadUrl === 'string' && payload.downloadUrl.trim().length > 0
          ? [
              buildQualityOptionFromDirectResponse(
                requestedQuality,
                this.resolveEndpointPath(payload.downloadUrl.trim()),
                payload.fileSizeLabel
              ),
            ]
          : [];

    if (normalizedQualities.length === 0) {
      throw createServiceError(
        'CLIP_UNAVAILABLE',
        serverError ||
          'استجاب الخادم بنجاح لكنه لم يُعد رابط التنزيل (downloadUrl) أو صيغ الفيديو.'
      );
    }

    const rawThumbnail = payload.thumbnailUrl ?? payload.thumbnail ?? '';
    const normalizedThumbnail = rawThumbnail.startsWith('/')
      ? this.resolveEndpointPath(rawThumbnail)
      : rawThumbnail;

    const resolvedDurationSeconds =
      typeof payload.durationSeconds === 'number'
        ? payload.durationSeconds
        : typeof payload.duration === 'number'
          ? payload.duration
          : 0;

    const resolvedPlatform: SupportedPlatform =
      payload.platform === 'tiktok' || payload.platform === 'x'
        ? payload.platform
        : parsed.platform;

    return {
      id: payload.id ?? `${resolvedPlatform}-${parsed.clipId}`,
      platform: resolvedPlatform,
      sourceUrl: payload.sourceUrl ?? parsed.normalizedUrl,
      title: (payload.title ?? '').trim() || 'مقطع فيديو جاهز للتحميل',
      authorName:
        payload.authorName ??
        payload.author ??
        (resolvedPlatform === 'tiktok' ? 'TikTok' : 'X'),
      authorHandle: payload.authorHandle ?? parsed.authorHandle ?? '@creator',
      durationSeconds: resolvedDurationSeconds,
      durationFormatted:
        payload.durationFormatted ??
        (resolvedDurationSeconds > 0
          ? formatDuration(resolvedDurationSeconds)
          : '--:--'),
      thumbnailUrl: normalizedThumbnail,
      aspectRatio:
        payload.aspectRatio ??
        (resolvedPlatform === 'tiktok' ? 'portrait' : 'landscape'),
      qualities: normalizedQualities,
      fetchedAt: payload.fetchedAt ?? Date.now(),
      isPreviewMode: false,
    };
  }

  public async downloadClip(
    clip: ClipMetadata,
    quality: VideoQualityOption,
    callbacks: DownloadProgressCallbacks = {}
  ): Promise<DownloadResult> {
    if (clip.isPreviewMode) {
      throw createServiceError(
        'PREVIEW_DOWNLOAD_DISABLED',
        'أنت حالياً في وضع المعاينة التجريبي ولا يتم تنزيل ملف فعلي. انتقل إلى «الوضع الفعلي» لتحميل ملف الفيديو الحقيقي.'
      );
    }

    if (!quality.downloadUrl) {
      throw createServiceError(
        'CLIP_UNAVAILABLE',
        'رابط التنزيل لهذه الجودة غير متاح حالياً.'
      );
    }

    const filename = this.buildDownloadFilename(clip, quality);
    const targetUrl = this.buildProxyDownloadUrl(quality.downloadUrl, filename);

    callbacks.onStageChange?.('preparing');
    callbacks.onProgress?.(null);

    let response: Response;
    try {
      response = await this.fetchImpl(targetUrl, { method: 'GET' });
    } catch (error) {
      throw diagnoseFetchFailure(error, targetUrl, 'تنزيل ملف الفيديو');
    }

    const contentType = (
      response.headers.get('content-type') ?? ''
    ).toLowerCase();

    if (!response.ok) {
      let serverMsg: string | undefined;
      if (contentType.includes('application/json')) {
        try {
          const errJson = (await response.json()) as {
            error?: string;
            message?: string;
          };
          serverMsg = (errJson.error ?? errJson.message)?.trim();
        } catch {
          serverMsg = undefined;
        }
      }
      throw createServiceError(
        response.status === 415 ? 'UNSUPPORTED_FORMAT' : 'CLIP_UNAVAILABLE',
        serverMsg ||
          'تعذر تنزيل ملف الفيديو من الخادم. قد يكون المقطع خاصاً أو انتهت صلاحية الرابط.'
      );
    }

    const isSupportedMedia =
      contentType.startsWith('video/') ||
      contentType.startsWith('audio/') ||
      contentType.includes('application/octet-stream');

    if (!isSupportedMedia) {
      throw createServiceError(
        'UNSUPPORTED_FORMAT',
        `الصيغة المستلمة من الخادم غير مدعومة كملف فيديو أو صوت (${contentType || 'نوع غير معروف'}).`
      );
    }

    callbacks.onStageChange?.('downloading');

    const totalHeader = response.headers.get('content-length');
    const totalBytes = totalHeader ? Number(totalHeader) : 0;

    let blob: Blob;
    if (response.body && typeof response.body.getReader === 'function') {
      const reader = response.body.getReader();
      const chunks: Uint8Array<ArrayBuffer>[] = [];
      let received = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          const copy = new Uint8Array(value.byteLength);
          copy.set(value);
          chunks.push(copy);
          received += value.byteLength;
          if (totalBytes > 0) {
            callbacks.onProgress?.(
              Math.min(99, Math.round((received / totalBytes) * 100))
            );
          }
        }
      }

      const expectedMime =
        quality.format === 'mp3' ? 'audio/mpeg' : 'video/mp4';
      blob = new Blob(chunks, { type: expectedMime });
    } else {
      const rawBlob = await response.blob();
      const expectedMime =
        quality.format === 'mp3' ? 'audio/mpeg' : 'video/mp4';
      blob =
        rawBlob.type && rawBlob.type !== 'application/octet-stream'
          ? rawBlob
          : new Blob([rawBlob], { type: expectedMime });
    }

    if (blob.size === 0) {
      throw createServiceError(
        'CLIP_UNAVAILABLE',
        'تم استلام ملف فارغ من الخادم. يرجى المحاولة مرة أخرى.'
      );
    }

    callbacks.onProgress?.(100);

    const mimeType = quality.format === 'mp3' ? 'audio/mpeg' : 'video/mp4';
    const file = new File([blob], filename, { type: mimeType });

    if (typeof document !== 'undefined') {
      const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = filename;
      anchor.rel = 'noopener';
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
    }

    return {
      filename,
      completed: true,
      mimeType,
      sizeBytes: blob.size,
      blob,
      file,
    };
  }
}

export const downloaderService = new DownloaderService();
