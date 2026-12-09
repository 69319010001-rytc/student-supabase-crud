const DEFAULT_MAX_BYTES = 800 * 1024; // 800 KB
const INITIAL_MAX_DIMENSION = 1600;
const MIN_DIMENSION = 200;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์รูปภาพได้'));
    img.src = src;
  });
}

function renderToJpegBlob(
  img: HTMLImageElement,
  width: number,
  height: number,
  quality: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width));
    canvas.height = Math.max(1, Math.round(height));

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      reject(new Error('เบราว์เซอร์ไม่รองรับการประมวลผลรูปภาพ (Canvas 2D)'));
      return;
    }

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('ไม่สามารถแปลงรูปภาพเป็นไฟล์ JPEG ได้'));
          return;
        }
        resolve(blob);
      },
      'image/jpeg',
      quality
    );
  });
}

/**
 * Resize and compress an image file to a JPEG Blob within maxSizeBytes (default 800 KB).
 */
export async function compressImageToBlob(
  file: File,
  maxSizeBytes: number = DEFAULT_MAX_BYTES
): Promise<Blob> {
  if (!file.type.startsWith('image/')) {
    throw new Error('กรุณาเลือกไฟล์รูปภาพเท่านั้น');
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImage(objectUrl);

    let width = img.naturalWidth || img.width;
    let height = img.naturalHeight || img.height;

    if (width > INITIAL_MAX_DIMENSION || height > INITIAL_MAX_DIMENSION) {
      const ratio = Math.min(INITIAL_MAX_DIMENSION / width, INITIAL_MAX_DIMENSION / height);
      width = Math.round(width * ratio);
      height = Math.round(height * ratio);
    }

    while (true) {
      for (let quality = 0.9; quality >= 0.3; quality -= 0.15) {
        const blob = await renderToJpegBlob(img, width, height, Number(quality.toFixed(2)));
        if (blob.size <= maxSizeBytes) {
          return blob;
        }
      }

      if (Math.max(width, height) <= MIN_DIMENSION) {
        break;
      }

      width = Math.round(width * 0.75);
      height = Math.round(height * 0.75);
    }

    const fallback = await renderToJpegBlob(img, width, height, 0.25);
    if (fallback.size > maxSizeBytes) {
      throw new Error('ไม่สามารถลดขนาดรูปภาพให้ต่ำกว่า 800 KB ได้ กรุณาเลือกรูปอื่น');
    }
    return fallback;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
