import { supabase } from './supabase';

export const STUDENT_IMAGES_BUCKET = 'student-images';

const PUBLIC_URL_MARKER = `/storage/v1/object/public/${STUDENT_IMAGES_BUCKET}/`;

export async function uploadStudentImage(sid: number, fileBlob: Blob): Promise<string> {
  const filePath = `students/${sid}-${Date.now()}.jpg`;

  const { error } = await supabase.storage
    .from(STUDENT_IMAGES_BUCKET)
    .upload(filePath, fileBlob, {
      contentType: 'image/jpeg',
      upsert: true,
    });

  if (error) {
    throw new Error(`อัปโหลดรูปภาพไปยัง Storage ไม่สำเร็จ: ${error.message}`);
  }

  const { data } = supabase.storage
    .from(STUDENT_IMAGES_BUCKET)
    .getPublicUrl(filePath);

  return data.publicUrl;
}

export async function deleteStudentImageByUrl(imageUrl: string | null | undefined): Promise<void> {
  if (!imageUrl) return;
  const markerIndex = imageUrl.indexOf(PUBLIC_URL_MARKER);
  if (markerIndex === -1) return;

  const objectPath = decodeURIComponent(imageUrl.slice(markerIndex + PUBLIC_URL_MARKER.length));
  if (!objectPath) return;

  await supabase.storage.from(STUDENT_IMAGES_BUCKET).remove([objectPath]);
}
