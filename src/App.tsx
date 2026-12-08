import React, { useCallback, useEffect, useState } from 'react';
import {
  ClipResultCard,
  type DownloadStage,
} from './components/ClipResultCard';
import { ClipSkeletonCard } from './components/ClipSkeletonCard';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { HistorySection } from './components/HistorySection';
import { InstructionsSection } from './components/InstructionsSection';
import { PreviewDemoSection } from './components/PreviewDemoSection';
import { PWAInstallModal } from './components/PWAInstallModal';
import { UrlFetcherCard } from './components/UrlFetcherCard';
import { usePWAInstall } from './hooks/usePWAInstall';
import { downloaderService } from './services/downloaderService';
import type {
  ClipMetadata,
  DownloaderMode,
  DownloaderServiceError,
  HistoryItem,
  RequestedQuality,
  VideoQualityOption,
} from './types/downloader';
import {
  clearHistory,
  loadHistory,
  removeHistoryItem,
  upsertHistoryItem,
} from './utils/historyStorage';
import { shareVideoToPhotos } from './utils/iosShare';
import {
  detectPlatformFromInput,
  parseAndValidateClipUrl,
} from './utils/urlParser';

export default function App() {
  const [urlInput, setUrlInput] = useState('');
  const [requestedQuality, setRequestedQuality] = useState<RequestedQuality>('hd');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isFetching, setIsFetching] = useState(false);
  const [clip, setClip] = useState<ClipMetadata | null>(null);
  const [selectedQualityId, setSelectedQualityId] = useState<string>('');
  const [downloadStage, setDownloadStage] = useState<DownloadStage>('idle');
  const [downloadProgress, setDownloadProgress] = useState<number | null>(null);
  const [downloadErrorMessage, setDownloadErrorMessage] = useState<
    string | null
  >(null);
  const [downloadCompletedMessage, setDownloadCompletedMessage] = useState<
    string | null
  >(null);
  const [preparedFile, setPreparedFile] = useState<File | null>(null);
  const [iosShareInstruction, setIosShareInstruction] = useState<string | null>(
    null
  );
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [showInstallModal, setShowInstallModal] = useState(false);

  const { canPromptInstall, isInstalled, isIOS, install } = usePWAInstall();

  useEffect(() => {
    setHistory(loadHistory());
  }, []);

  const detectedPlatform = detectPlatformFromInput(urlInput);

  const resetDownloadState = useCallback(() => {
    setDownloadStage('idle');
    setDownloadProgress(null);
    setDownloadErrorMessage(null);
    setDownloadCompletedMessage(null);
    setPreparedFile(null);
    setIosShareInstruction(null);
  }, []);

  const fetchClipForUrl = useCallback(
    async (
      targetUrl: string,
      targetMode: DownloaderMode,
      qualityOverride?: RequestedQuality
    ) => {
      const validation = parseAndValidateClipUrl(targetUrl);
      if (!validation.isValid) {
        setErrorMessage(validation.errorMessage ?? 'الرابط المدخل غير صالح.');
        setClip(null);
        return;
      }

      setErrorMessage(null);
      setIsFetching(true);
      setClip(null);
      resetDownloadState();

      try {
        const metadata = await downloaderService.fetchClipMetadata(
          targetUrl,
          targetMode,
          qualityOverride ?? requestedQuality
        );
        setClip(metadata);
        setSelectedQualityId(metadata.qualities[0]?.id ?? '');

        if (!metadata.isPreviewMode) {
          const updatedHistory = upsertHistoryItem({
            id: metadata.id,
            platform: metadata.platform,
            sourceUrl: metadata.sourceUrl,
            title: metadata.title,
            authorHandle: metadata.authorHandle,
            durationFormatted: metadata.durationFormatted,
            thumbnailUrl: metadata.thumbnailUrl,
            lastAction: 'fetched',
            savedAt: Date.now(),
          });
          setHistory(updatedHistory);
        }
      } catch (err) {
        const serviceErr = err as DownloaderServiceError;
        setErrorMessage(
          serviceErr.message || 'تعذر جلب المقطع، يرجى المحاولة مرة أخرى.'
        );
      } finally {
        setIsFetching(false);
      }
    },
    [requestedQuality, resetDownloadState]
  );

  const handleUrlChange = (value: string) => {
    setUrlInput(value);
    if (errorMessage) {
      setErrorMessage(null);
    }
  };

  const handlePasteFromClipboard = async () => {
    try {
      if (!navigator.clipboard?.readText) {
        setErrorMessage(
          'المتصفح لا يسمح باللصق التلقائي هنا. يمكنك اللصق يدوياً داخل الحقل.'
        );
        return;
      }
      const text = await navigator.clipboard.readText();
      if (!text.trim()) {
        setErrorMessage('الحافظة فارغة حالياً. انسخ رابط المقطع أولاً.');
        return;
      }
      setUrlInput(text.trim());
      setErrorMessage(null);
    } catch {
      setErrorMessage(
        'يرجى منح صلاحية قراءة الحافظة أو لصق الرابط يدوياً في الحقل.'
      );
    }
  };

  const handleClear = () => {
    setUrlInput('');
    setErrorMessage(null);
    setClip(null);
    resetDownloadState();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void fetchClipForUrl(urlInput, 'live');
  };

  const handlePreviewSample = (sampleUrl: string) => {
    setUrlInput(sampleUrl);
    void fetchClipForUrl(sampleUrl, 'preview');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleReuseHistoryUrl = (historyUrl: string) => {
    setUrlInput(historyUrl);
    void fetchClipForUrl(historyUrl, 'live');
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleRemoveHistoryItem = (id: string) => {
    setHistory(removeHistoryItem(id));
  };

  const handleClearHistory = () => {
    setHistory(clearHistory());
  };

  const handleDownload = async (quality: VideoQualityOption) => {
    if (!clip) return;

    resetDownloadState();
    setDownloadStage('preparing');

    try {
      const result = await downloaderService.downloadClip(clip, quality, {
        onStageChange: (stage) => setDownloadStage(stage),
        onProgress: (percent) => setDownloadProgress(percent),
      });

      setPreparedFile(result.file);
      setDownloadStage('done');

      const updatedHistory = upsertHistoryItem({
        id: clip.id,
        platform: clip.platform,
        sourceUrl: clip.sourceUrl,
        title: clip.title,
        authorHandle: clip.authorHandle,
        durationFormatted: clip.durationFormatted,
        thumbnailUrl: clip.thumbnailUrl,
        lastAction: 'downloaded',
        selectedQualityLabel: quality.label,
        savedAt: Date.now(),
      });
      setHistory(updatedHistory);

      setDownloadCompletedMessage(
        `تم تنزيل الملف (${result.filename}) بنجاح على جهازك.`
      );
    } catch (err) {
      const serviceErr = err as DownloaderServiceError;
      setDownloadStage('error');
      setDownloadProgress(null);
      setDownloadErrorMessage(
        serviceErr.message || 'تعذر تنزيل الملف. يرجى المحاولة مرة أخرى.'
      );
    }
  };

  const handleSaveToPhotos = async () => {
    if (!preparedFile || !clip) return;
    const outcome = await shareVideoToPhotos(preparedFile, clip.title);

    if (outcome.status === 'shared') {
      setIosShareInstruction(
        'تم فتح قائمة المشاركة؛ اختر «حفظ الفيديو» لإضافته إلى ألبوم الصور.'
      );
    } else if (outcome.status === 'unsupported') {
      setIosShareInstruction(outcome.fallbackInstruction);
    } else if (outcome.status === 'failed') {
      setIosShareInstruction(outcome.message);
    }
  };

  const handleInstallClick = async () => {
    if (canPromptInstall) {
      const accepted = await install();
      if (!accepted) {
        setShowInstallModal(true);
      }
      return;
    }
    setShowInstallModal(true);
  };

  return (
    <div
      id="top"
      className="flex min-h-screen flex-col overflow-x-clip bg-[#090D0C] text-[#F1F5F3]"
    >
      <Header isInstalled={isInstalled} onInstallClick={handleInstallClick} />

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 sm:px-6 sm:py-12 min-w-0">
        <UrlFetcherCard
          url={urlInput}
          detectedPlatform={detectedPlatform}
          requestedQuality={requestedQuality}
          errorMessage={errorMessage}
          isFetching={isFetching}
          onUrlChange={handleUrlChange}
          onRequestedQualityChange={setRequestedQuality}
          onPaste={handlePasteFromClipboard}
          onClear={handleClear}
          onSubmit={handleSubmit}
        />

        {isFetching && <ClipSkeletonCard />}

        {!isFetching && clip && (
          <ClipResultCard
            clip={clip}
            selectedQualityId={selectedQualityId}
            downloadStage={downloadStage}
            downloadProgress={downloadProgress}
            downloadErrorMessage={downloadErrorMessage}
            downloadCompletedMessage={downloadCompletedMessage}
            preparedFile={preparedFile}
            isIOS={isIOS}
            iosShareInstruction={iosShareInstruction}
            onSelectQuality={(id) => {
              setSelectedQualityId(id);
              resetDownloadState();
            }}
            onDownload={handleDownload}
            onSaveToPhotos={handleSaveToPhotos}
            onClosePreview={() => {
              setClip(null);
              resetDownloadState();
            }}
          />
        )}

        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2 items-start min-w-0">
          <HistorySection
            items={history}
            onReuseUrl={handleReuseHistoryUrl}
            onRemoveItem={handleRemoveHistoryItem}
            onClearAll={handleClearHistory}
          />
          <InstructionsSection />
        </div>

        <PreviewDemoSection
          isFetching={isFetching}
          onPreviewSample={handlePreviewSample}
        />
      </main>

      <Footer />

      <PWAInstallModal
        isOpen={showInstallModal}
        isIOS={isIOS}
        onClose={() => setShowInstallModal(false)}
      />
    </div>
  );
}
