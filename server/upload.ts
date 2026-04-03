import { storagePut } from "./storage";
import { randomBytes } from "crypto";

/**
 * توليد random suffix غير قابل للتخمين
 */
function generateRandomSuffix(): string {
  return randomBytes(8).toString("hex");
}

/**
 * رفع فيديو الدرس
 */
export async function uploadLessonVideo(
  lessonId: number,
  fileBuffer: Buffer,
  fileName: string
) {
  try {
    const fileKey = `lessons/${lessonId}/videos/${generateRandomSuffix()}-${fileName}`;
    const result = await storagePut(fileKey, fileBuffer, "video/mp4");
    return result.url;
  } catch (error) {
    console.error("Failed to upload video:", error);
    throw new Error("فشل رفع الفيديو");
  }
}

/**
 * رفع ملف تعليمي (PDF، Word، إلخ)
 */
export async function uploadLessonFile(
  lessonId: number,
  fileBuffer: Buffer,
  fileName: string,
  mimeType: string
) {
  try {
    const fileKey = `lessons/${lessonId}/files/${generateRandomSuffix()}-${fileName}`;
    const result = await storagePut(fileKey, fileBuffer, mimeType);
    return result.url;
  } catch (error) {
    console.error("Failed to upload file:", error);
    throw new Error("فشل رفع الملف");
  }
}

/**
 * حذف ملف من التخزين
 */
export async function deleteStorageFile(fileKey: string) {
  try {
    // ملاحظة: هذه دالة نموذجية - في الواقع نحتاج لتنفيذ حذف فعلي عبر AWS SDK
    console.log(`Deleting file: ${fileKey}`);
    return true;
  } catch (error) {
    console.error("Failed to delete file:", error);
    return false;
  }
}

/**
 * التحقق من حجم الملف
 */
export function validateFileSize(fileSize: number, maxSizeMB: number = 500) {
  const maxSizeBytes = maxSizeMB * 1024 * 1024;
  return fileSize <= maxSizeBytes;
}

/**
 * التحقق من نوع الملف
 */
export function validateFileType(
  mimeType: string,
  allowedTypes: string[]
) {
  return allowedTypes.includes(mimeType);
}
