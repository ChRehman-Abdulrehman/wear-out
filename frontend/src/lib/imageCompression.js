const MAX_WIDTH = 1400;
const MAX_HEIGHT = 1866;
const QUALITY = 0.82;
const MIN_QUALITY = 0.45;
export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), type, quality);
  });
}

function loadImageElement(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Could not read this image'));
    image.src = url;
  });
}

async function loadImageSource(file) {
  if (typeof createImageBitmap === 'function') {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        release: () => bitmap.close?.(),
      };
    } catch {
      // Fall through to the classic Image loader for browsers with partial createImageBitmap support.
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const image = await loadImageElement(url);
    return {
      source: image,
      width: image.naturalWidth || image.width,
      height: image.naturalHeight || image.height,
      release: () => URL.revokeObjectURL(url),
    };
  } catch (err) {
    URL.revokeObjectURL(url);
    throw err;
  }
}

function renderCanvas(source, width, height, opaque) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return null;
  if (opaque) {
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, width, height);
  }
  context.drawImage(source, 0, 0, width, height);
  return canvas;
}

function extensionForType(type) {
  if (type === 'image/webp') return 'webp';
  if (type === 'image/png') return 'png';
  return 'jpg';
}

function renamedFile(blob, originalName) {
  const base = String(originalName || 'product-photo').replace(/\.[^.]+$/, '') || 'product-photo';
  const name = `${base}.${extensionForType(blob.type)}`;
  try {
    return new File([blob], name, { type: blob.type, lastModified: Date.now() });
  } catch {
    return blob;
  }
}

export async function compressImageFile(file) {
  if (!(file instanceof Blob)) throw new Error('Invalid image file');
  if (!file.type?.startsWith('image/')) throw new Error(`"${file.name || 'File'}" is not an image`);
  if (file.type === 'image/gif') return file;

  const loaded = await loadImageSource(file);
  try {
    if (!loaded.width || !loaded.height) throw new Error(`"${file.name || 'Image'}" has invalid dimensions`);
    const scale = Math.min(1, MAX_WIDTH / loaded.width, MAX_HEIGHT / loaded.height);
    const targetWidth = Math.max(1, Math.round(loaded.width * scale));
    const targetHeight = Math.max(1, Math.round(loaded.height * scale));
    const withinBounds = scale === 1;

    const canvas = renderCanvas(loaded.source, targetWidth, targetHeight, false);
    if (!canvas) return file;

    let blob = await canvasToBlob(canvas, 'image/webp', QUALITY);
    if (blob && blob.type === 'image/png' && file.type !== 'image/png') {
      const jpegCanvas = renderCanvas(loaded.source, targetWidth, targetHeight, true);
      const jpegBlob = jpegCanvas ? await canvasToBlob(jpegCanvas, 'image/jpeg', QUALITY) : null;
      if (jpegBlob) blob = jpegBlob;
    }
    if (!blob) {
      const fallbackCanvas = renderCanvas(loaded.source, targetWidth, targetHeight, true);
      blob = fallbackCanvas ? await canvasToBlob(fallbackCanvas, 'image/jpeg', QUALITY) : null;
    }
    if (!blob) return file;

    let quality = QUALITY;
    while (blob.size > MAX_UPLOAD_BYTES && quality > MIN_QUALITY) {
      quality = Math.max(MIN_QUALITY, quality - 0.12);
      const retryCanvas = renderCanvas(loaded.source, targetWidth, targetHeight, blob.type === 'image/jpeg');
      if (!retryCanvas) break;
      const smaller = await canvasToBlob(retryCanvas, blob.type === 'image/png' ? 'image/jpeg' : blob.type, quality);
      if (!smaller || smaller.size >= blob.size) break;
      blob = smaller;
    }

    if (blob.size > MAX_UPLOAD_BYTES) {
      throw new Error(`"${file.name || 'Image'}" could not be compressed below 8 MB`);
    }
    if (withinBounds && blob.size >= file.size && file.size <= MAX_UPLOAD_BYTES) return file;

    return renamedFile(blob, file.name);
  } finally {
    loaded.release();
  }
}

export async function compressImageFiles(files, { concurrency = 2 } = {}) {
  const list = Array.from(files || []);
  const results = new Array(list.length);
  let cursor = 0;

  async function worker() {
    while (cursor < list.length) {
      const index = cursor;
      cursor += 1;
      results[index] = await compressImageFile(list[index]);
    }
  }

  const workers = Array.from({ length: Math.min(Math.max(1, concurrency), list.length || 1) }, () => worker());
  await Promise.all(workers);
  return results;
}
