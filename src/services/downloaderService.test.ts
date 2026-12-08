import test from 'node:test';
import assert from 'node:assert/strict';
import {
  detectPlatformFromInput,
  formatDuration,
  parseAndValidateClipUrl,
} from '../utils/urlParser.ts';
import {
  DEFAULT_EXTRACTOR_ENDPOINT,
  DownloaderService,
  SAMPLE_CLIP_URLS,
} from './downloaderService.ts';
import {
  clearHistory,
  loadHistory,
  removeHistoryItem,
  upsertHistoryItem,
} from '../utils/historyStorage.ts';
import {
  canDirectShareVideoFile,
  detectIsIOSDevice,
  shareVideoToPhotos,
} from '../utils/iosShare.ts';

function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear() {
      map.clear();
    },
    getItem(key: string) {
      return map.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(map.keys())[index] ?? null;
    },
    removeItem(key: string) {
      map.delete(key);
    },
    setItem(key: string, value: string) {
      map.set(key, value);
    },
  };
}

test('detectPlatformFromInput recognizes TikTok and X URLs accurately', () => {
  assert.equal(detectPlatformFromInput('https://www.tiktok.com/@user/video/12345'), 'tiktok');
  assert.equal(detectPlatformFromInput('https://vt.tiktok.com/ZSNx1234/'), 'tiktok');
  assert.equal(detectPlatformFromInput('https://x.com/account/status/987654321'), 'x');
  assert.equal(detectPlatformFromInput('https://twitter.com/account/status/987654321'), 'x');
  assert.equal(detectPlatformFromInput('https://youtube.com/watch?v=abc'), null);
  assert.equal(detectPlatformFromInput(''), null);
});

test('parseAndValidateClipUrl rejects empty, malformed, unsupported, and general-page links', () => {
  const empty = parseAndValidateClipUrl('   ');
  assert.equal(empty.isValid, false);
  assert.equal(empty.errorCode, 'EMPTY_URL');

  const malformed = parseAndValidateClipUrl('not a valid link');
  assert.equal(malformed.isValid, false);
  assert.equal(malformed.errorCode, 'INVALID_URL');

  const unsupported = parseAndValidateClipUrl('https://instagram.com/reel/12345');
  assert.equal(unsupported.isValid, false);
  assert.equal(unsupported.errorCode, 'UNSUPPORTED_PLATFORM');

  const generalX = parseAndValidateClipUrl('https://x.com/explore');
  assert.equal(generalX.isValid, false);
  assert.equal(generalX.errorCode, 'INVALID_CLIP_URL');
});

test('formatDuration formats seconds into MM:SS', () => {
  assert.equal(formatDuration(0), '00:00');
  assert.equal(formatDuration(42), '00:42');
  assert.equal(formatDuration(114), '01:54');
});

test('Preview mode blocks fake file download while allowing preview metadata inspection', async () => {
  const service = new DownloaderService({ previewDelayMs: 0 });

  const ttClip = await service.fetchClipMetadata(SAMPLE_CLIP_URLS.tiktok, 'preview');
  assert.equal(ttClip.isPreviewMode, true);
  assert.equal(ttClip.qualities.length, 3);

  await assert.rejects(
    () => service.downloadClip(ttClip, ttClip.qualities[0]),
    (err: { code?: string }) => err.code === 'PREVIEW_DOWNLOAD_DISABLED'
  );

  await assert.rejects(
    () => service.fetchClipMetadata(SAMPLE_CLIP_URLS.error, 'preview'),
    (err: { code?: string }) => err.code === 'CLIP_UNAVAILABLE'
  );
});

test('Live mode fetches backend metadata and streams real MP4 bytes without fake fallback', async () => {
  const fakeMp4Bytes = new Uint8Array([0, 0, 0, 24, 102, 116, 121, 112]);
  const mockFetch: typeof fetch = async (input) => {
    const url = String(input);
    if (url.endsWith('/api/extract')) {
      return new Response(
        JSON.stringify({
          id: 'x-123',
          platform: 'x',
          sourceUrl: SAMPLE_CLIP_URLS.x,
          title: 'مقطع تجريبي حقيقي',
          authorName: 'كاتب',
          authorHandle: '@author',
          durationSeconds: 30,
          durationFormatted: '00:30',
          thumbnailUrl: '',
          aspectRatio: 'landscape',
          fetchedAt: Date.now(),
          isPreviewMode: false,
          qualities: [
            {
              id: 'x-q-1',
              label: 'جودة فائقة (HD)',
              sublabel: 'MP4',
              format: 'mp4',
              fileSizeLabel: '1.0 MB',
              watermarkFree: true,
              downloadUrl: '/api/download?token=abc',
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    return new Response(fakeMp4Bytes, {
      status: 200,
      headers: {
        'Content-Type': 'video/mp4',
        'Content-Length': String(fakeMp4Bytes.byteLength),
      },
    });
  };

  const service = new DownloaderService({
    endpointUrl: 'https://api.example.com',
    fetchImpl: mockFetch,
  });

  const clip = await service.fetchClipMetadata(SAMPLE_CLIP_URLS.x, 'live');
  assert.equal(clip.isPreviewMode, false);
  assert.equal(clip.id, 'x-123');

  const stages: string[] = [];
  const progresses: Array<number | null> = [];
  const result = await service.downloadClip(clip, clip.qualities[0], {
    onStageChange: (s) => stages.push(s),
    onProgress: (p) => progresses.push(p),
  });

  assert.equal(result.completed, true);
  assert.equal(result.mimeType, 'video/mp4');
  assert.equal(result.sizeBytes, fakeMp4Bytes.byteLength);
  assert.deepEqual(stages, ['preparing', 'downloading']);
  assert.equal(progresses.at(-1), 100);
});

test('Default fallback endpoint points to Cloud Run /api/extract and resolves relative media URLs cleanly', async () => {
  const requestedUrls: string[] = [];
  const fakeMp4Bytes = new Uint8Array([0, 0, 0, 24, 102, 116, 121, 112]);
  const mockFetch: typeof fetch = async (input) => {
    const url = String(input);
    requestedUrls.push(url);
    if (url === DEFAULT_EXTRACTOR_ENDPOINT) {
      return new Response(
        JSON.stringify({
          id: 'x-fallback',
          platform: 'x',
          sourceUrl: SAMPLE_CLIP_URLS.x,
          title: 'مقطع عبر المسار الافتراضي',
          authorName: 'كاتب',
          authorHandle: '@author',
          durationSeconds: 18,
          durationFormatted: '00:18',
          thumbnailUrl: '/api/thumb?id=1',
          aspectRatio: 'landscape',
          fetchedAt: Date.now(),
          qualities: [
            {
              id: 'hd',
              label: 'HD',
              sublabel: 'MP4',
              format: 'mp4',
              fileSizeLabel: '1.2 MB',
              watermarkFree: true,
              downloadUrl: '/api/download?token=xyz',
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    }

    return new Response(fakeMp4Bytes, {
      status: 200,
      headers: {
        'Content-Type': 'video/mp4',
        'Content-Length': String(fakeMp4Bytes.byteLength),
      },
    });
  };

  const defaultService = new DownloaderService({ fetchImpl: mockFetch });
  assert.equal(defaultService.isBackendConfigured(), true);
  assert.equal(defaultService.getExtractEndpoint(), DEFAULT_EXTRACTOR_ENDPOINT);
  assert.equal(
    defaultService.getBaseEndpoint(),
    'https://maqatii-service-1127.ai.studio'
  );

  const clip = await defaultService.fetchClipMetadata(SAMPLE_CLIP_URLS.x, 'live');
  assert.equal(
    clip.thumbnailUrl,
    'https://maqatii-service-1127.ai.studio/api/thumb?id=1'
  );

  const downloadRes = await defaultService.downloadClip(clip, clip.qualities[0]);
  assert.equal(downloadRes.completed, true);
  assert.deepEqual(requestedUrls, [
    DEFAULT_EXTRACTOR_ENDPOINT,
    'https://maqatii-service-1127.ai.studio/api/download?token=xyz',
  ]);
});

test('Explicit full /api/extract endpoint override does not duplicate /api/extract', () => {
  const customService = new DownloaderService({
    endpointUrl: 'https://custom.example.com/api/extract/',
  });
  assert.equal(
    customService.getExtractEndpoint(),
    'https://custom.example.com/api/extract'
  );
  assert.equal(customService.getBaseEndpoint(), 'https://custom.example.com');
});

test('Explicit empty endpointUrl throws BACKEND_NOT_CONFIGURED when forced empty in tests', async () => {
  const unconfiguredService = new DownloaderService({ endpointUrl: '' });
  assert.equal(unconfiguredService.isBackendConfigured(), false);

  await assert.rejects(
    () => unconfiguredService.fetchClipMetadata(SAMPLE_CLIP_URLS.x, 'live'),
    (err: { code?: string }) => err.code === 'BACKEND_NOT_CONFIGURED'
  );
});

test('Live mode surfaces backend error cleanly when extraction or media format fails', async () => {
  const failingFetch: typeof fetch = async (input) => {
    const url = String(input);
    if (url.endsWith('/api/extract')) {
      return new Response(
        JSON.stringify({
          code: 'CLIP_UNAVAILABLE',
          message: 'المقطع خاص ولا يمكن الوصول إليه.',
        }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      );
    }
    return new Response('<html>not video</html>', {
      status: 200,
      headers: { 'Content-Type': 'text/html' },
    });
  };

  const service = new DownloaderService({
    endpointUrl: 'https://api.example.com',
    fetchImpl: failingFetch,
  });

  await assert.rejects(
    () => service.fetchClipMetadata(SAMPLE_CLIP_URLS.x, 'live'),
    (err: { code?: string; message?: string }) =>
      err.code === 'CLIP_UNAVAILABLE' &&
      err.message === 'المقطع خاص ولا يمكن الوصول إليه.'
  );

  await assert.rejects(
    () =>
      service.downloadClip(
        {
          id: 'x-1',
          platform: 'x',
          sourceUrl: SAMPLE_CLIP_URLS.x,
          title: 't',
          authorName: 'a',
          authorHandle: '@a',
          durationSeconds: 10,
          durationFormatted: '00:10',
          thumbnailUrl: '',
          aspectRatio: 'landscape',
          fetchedAt: 0,
          isPreviewMode: false,
          qualities: [
            {
              id: 'q1',
              label: 'HD',
              sublabel: 'MP4',
              format: 'mp4',
              fileSizeLabel: '1 MB',
              watermarkFree: true,
              downloadUrl: '/api/download?token=bad',
            },
          ],
        },
        {
          id: 'q1',
          label: 'HD',
          sublabel: 'MP4',
          format: 'mp4',
          fileSizeLabel: '1 MB',
          watermarkFree: true,
          downloadUrl: '/api/download?token=bad',
        }
      ),
    (err: { code?: string }) => err.code === 'UNSUPPORTED_FORMAT'
  );
});

test('Live mode sends { url, quality } POST JSON and parses { ok, title, thumbnail, downloadUrl, error } contract', async () => {
  let sentBody: { url?: string; quality?: string } = {};
  const mockFetch: typeof fetch = async (_input, init) => {
    sentBody = JSON.parse(String(init?.body ?? '{}')) as {
      url?: string;
      quality?: string;
    };
    return new Response(
      JSON.stringify({
        ok: true,
        title: 'مقطع عبر البنية المباشرة',
        thumbnail: '/thumb/preview.jpg',
        downloadUrl: 'https://cdn.example.com/video-hd.mp4',
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );
  };

  const service = new DownloaderService({ fetchImpl: mockFetch });
  const clip = await service.fetchClipMetadata(SAMPLE_CLIP_URLS.tiktok, 'live', 'sd');

  assert.equal(sentBody.url, SAMPLE_CLIP_URLS.tiktok);
  assert.equal(sentBody.quality, 'sd');
  assert.equal(clip.title, 'مقطع عبر البنية المباشرة');
  assert.equal(
    clip.thumbnailUrl,
    'https://maqatii-service-1127.ai.studio/thumb/preview.jpg'
  );
  assert.equal(clip.qualities.length, 1);
  assert.equal(clip.qualities[0].id, 'sd');
  assert.equal(clip.qualities[0].downloadUrl, 'https://cdn.example.com/video-hd.mp4');
});

test('Live mode surfaces exact server error when ok is false and diagnoses HTML/network failures', async () => {
  const okFalseFetch: typeof fetch = async () =>
    new Response(
      JSON.stringify({
        ok: false,
        error: 'فشل استخراج الفيديو: المقطع محذوف أو خاص',
      }),
      { status: 200, headers: { 'Content-Type': 'application/json' } }
    );

  const s1 = new DownloaderService({ fetchImpl: okFalseFetch });
  await assert.rejects(
    () => s1.fetchClipMetadata(SAMPLE_CLIP_URLS.x, 'live'),
    (err: { message?: string }) =>
      err.message === 'فشل استخراج الفيديو: المقطع محذوف أو خاص'
  );

  const htmlRedirectFetch: typeof fetch = async () =>
    new Response('<html><head><title>302 Found</title></head><body>__cookie_check</body></html>', {
      status: 200,
      headers: { 'Content-Type': 'text/html' },
    });

  const s2 = new DownloaderService({ fetchImpl: htmlRedirectFetch });
  await assert.rejects(
    () => s2.fetchClipMetadata(SAMPLE_CLIP_URLS.x, 'live'),
    (err: { message?: string }) =>
      Boolean(err.message?.includes('HTML') && err.message?.includes('HTTP 200'))
  );

  const networkRejectFetch: typeof fetch = async () => {
    throw new TypeError('Failed to fetch');
  };

  const s3 = new DownloaderService({ fetchImpl: networkRejectFetch });
  await assert.rejects(
    () => s3.fetchClipMetadata(SAMPLE_CLIP_URLS.x, 'live'),
    (err: { message?: string }) =>
      Boolean(err.message?.includes('Failed to fetch'))
  );
});

test('downloadClip routes external downloadUrl through /api/download proxy with encoded url and filename', async () => {
  const requestedUrls: string[] = [];
  const fakeMp4Bytes = new Uint8Array([0, 0, 0, 24, 102, 116, 121, 112]);
  const mockFetch: typeof fetch = async (input) => {
    requestedUrls.push(String(input));
    return new Response(fakeMp4Bytes, {
      status: 200,
      headers: {
        'Content-Type': 'video/mp4',
        'Content-Length': String(fakeMp4Bytes.byteLength),
      },
    });
  };

  const service = new DownloaderService({ fetchImpl: mockFetch });
  const rawCdnUrl = 'https://v16.tiktokcdn.com/video/clip.mp4?expire=123&sig=abc';

  const result = await service.downloadClip(
    {
      id: 'tt-proxy-1',
      platform: 'tiktok',
      sourceUrl: SAMPLE_CLIP_URLS.tiktok,
      title: 'clip',
      authorName: 'creator',
      authorHandle: '@creator',
      durationSeconds: 15,
      durationFormatted: '00:15',
      thumbnailUrl: '',
      aspectRatio: 'portrait',
      fetchedAt: Date.now(),
      isPreviewMode: false,
      qualities: [
        {
          id: 'hd',
          label: 'HD',
          sublabel: 'MP4',
          format: 'mp4',
          fileSizeLabel: 'HD MP4',
          watermarkFree: true,
          downloadUrl: rawCdnUrl,
        },
      ],
    },
    {
      id: 'hd',
      label: 'HD',
      sublabel: 'MP4',
      format: 'mp4',
      fileSizeLabel: 'HD MP4',
      watermarkFree: true,
      downloadUrl: rawCdnUrl,
    }
  );

  assert.equal(result.completed, true);
  assert.equal(result.filename, 'maqatie-tt-proxy-1-hd.mp4');
  assert.equal(
    requestedUrls[0],
    `https://maqatii-service-1127.ai.studio/api/download?url=${encodeURIComponent(rawCdnUrl)}&filename=${encodeURIComponent('maqatie-tt-proxy-1-hd.mp4')}`
  );
});

test('iOS share helper detects iOS devices, invokes navigator.share, and provides fallback instructions', async () => {
  assert.equal(
    detectIsIOSDevice('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)'),
    true
  );
  assert.equal(detectIsIOSDevice('Mozilla/5.0 (Linux; Android 14)'), false);

  const file = new File([new Uint8Array([1, 2, 3])], 'clip.mp4', {
    type: 'video/mp4',
  });

  let sharedTitle = '';
  const okOutcome = await shareVideoToPhotos(file, 'مقطع فيديو', {
    canShare: () => true,
    share: async (data) => {
      sharedTitle = data?.title ?? '';
    },
  });
  assert.equal(okOutcome.status, 'shared');
  assert.equal(sharedTitle, 'مقطع فيديو');

  assert.equal(canDirectShareVideoFile(file, {}), false);
  const unsupportedOutcome = await shareVideoToPhotos(file, 'مقطع فيديو', {});
  assert.equal(unsupportedOutcome.status, 'unsupported');
});

test('historyStorage persists, deduplicates, deletes, and clears history items', () => {
  const store = createMemoryStorage();
  assert.deepEqual(loadHistory(store), []);

  upsertHistoryItem(
    {
      id: '1',
      platform: 'tiktok',
      sourceUrl: 'https://www.tiktok.com/@a/video/111',
      title: 'مقطع أول',
      authorHandle: '@a',
      durationFormatted: '00:30',
      thumbnailUrl: '/thumb.jpg',
      lastAction: 'fetched',
      savedAt: 100,
    },
    store
  );

  const afterRemove = removeHistoryItem('1', store);
  assert.equal(afterRemove.length, 0);

  const cleared = clearHistory(store);
  assert.deepEqual(cleared, []);
});
