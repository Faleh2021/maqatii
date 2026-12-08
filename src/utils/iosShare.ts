export interface ShareNavigatorLike {
  canShare?: (data?: ShareData) => boolean;
  share?: (data?: ShareData) => Promise<void>;
  userAgent?: string;
}

export type ShareToPhotosOutcome =
  | { status: 'shared' }
  | { status: 'cancelled' }
  | { status: 'unsupported'; fallbackInstruction: string }
  | { status: 'failed'; message: string };

export const IOS_SAVE_TO_PHOTOS_FALLBACK =
  'متصفحك لا يدعم المشاركة المباشرة للفيديو. لحفظ المقطع في ألبوم الصور: افتح تطبيق «الملفات» ← مجلد «التنزيلات» ← اختر الفيديو ← اضغط زر المشاركة ← «حفظ الفيديو».';

export function detectIsIOSDevice(userAgent?: string): boolean {
  const ua = (
    userAgent ??
    (typeof window !== 'undefined' ? window.navigator.userAgent : '')
  ).toLowerCase();
  return /iphone|ipad|ipod/.test(ua);
}

export function canDirectShareVideoFile(
  file: File | null,
  nav?: ShareNavigatorLike
): boolean {
  if (!file) return false;
  const targetNav =
    nav ?? (typeof navigator !== 'undefined' ? navigator : undefined);
  if (!targetNav?.share || !targetNav?.canShare) return false;
  try {
    return targetNav.canShare({ files: [file] });
  } catch {
    return false;
  }
}

export async function shareVideoToPhotos(
  file: File,
  title: string,
  nav?: ShareNavigatorLike
): Promise<ShareToPhotosOutcome> {
  const targetNav =
    nav ?? (typeof navigator !== 'undefined' ? navigator : undefined);

  if (!canDirectShareVideoFile(file, targetNav) || !targetNav?.share) {
    return {
      status: 'unsupported',
      fallbackInstruction: IOS_SAVE_TO_PHOTOS_FALLBACK,
    };
  }

  try {
    await targetNav.share({
      files: [file],
      title,
    });
    return { status: 'shared' };
  } catch (err) {
    const name = (err as { name?: string })?.name;
    if (name === 'AbortError') {
      return { status: 'cancelled' };
    }
    return {
      status: 'failed',
      message:
        'تعذر فتح قائمة المشاركة المباشرة. يمكنك حفظ الفيديو من مجلد التنزيلات عبر زر مشاركة ثم «حفظ الفيديو».',
    };
  }
}
