import imageCompression from 'browser-image-compression';

export async function compressImage(file) {
  if (!file || !file.type?.startsWith('image/') || file.size < 300 * 1024) {
    return file;
  }

  try {
    const compressed = await imageCompression(file, {
      maxSizeMB: 0.8,
      maxWidthOrHeight: 1920,
      useWebWorker: true,
      initialQuality: 0.85,
      fileType: 'image/jpeg',
      preserveExif: false,
    });
    if (compressed.size >= file.size) return file;
    return new File(
      [compressed],
      file.name.replace(/\.[^.]+$/, '.jpg'),
      { type: 'image/jpeg', lastModified: file.lastModified }
    );
  } catch (error) {
    console.warn('Image compression failed, using original:', error);
    return file;
  }
}
