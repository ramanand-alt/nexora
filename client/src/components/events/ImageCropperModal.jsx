import { useCallback, useState } from 'react';
import Cropper from 'react-easy-crop';
import { Check, Loader2, X } from 'lucide-react';

function createCroppedImage(imageSrc, cropPixels) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(cropPixels.width);
      canvas.height = Math.round(cropPixels.height);
      const context = canvas.getContext('2d');
      if (!context) {
        reject(new Error('Could not prepare the cropped image'));
        return;
      }

      context.drawImage(
        image,
        cropPixels.x,
        cropPixels.y,
        cropPixels.width,
        cropPixels.height,
        0,
        0,
        canvas.width,
        canvas.height
      );
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error('Could not crop the selected image'));
          return;
        }
        resolve(new File([blob], 'event-banner.jpg', { type: 'image/jpeg' }));
      }, 'image/jpeg', 0.9);
    };
    image.onerror = () => reject(new Error('Could not load the selected image'));
    image.src = imageSrc;
  });
}

export default function ImageCropperModal({ imageSrc, aspect = 16 / 9, onCancel, onConfirm }) {
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [cropPixels, setCropPixels] = useState(null);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState('');

  const onCropComplete = useCallback((_area, areaPixels) => {
    setCropPixels(areaPixels);
  }, []);

  const confirmCrop = async () => {
    if (!cropPixels || confirming) return;
    setConfirming(true);
    setError('');
    try {
      await onConfirm(await createCroppedImage(imageSrc, cropPixels));
    } catch (err) {
      setError(err.message || 'Could not upload the cropped image');
    } finally {
      setConfirming(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[500] bg-black/80 flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label="Crop event banner"
    >
      <div className="flex items-center justify-between p-3 text-white">
        <button
          type="button"
          onClick={onCancel}
          disabled={confirming}
          className="p-2 rounded-full hover:bg-white/10 disabled:opacity-50"
          aria-label="Cancel crop"
        >
          <X size={20} />
        </button>
        <p className="text-sm font-bold">Crop banner</p>
        <button
          type="button"
          onClick={confirmCrop}
          disabled={!cropPixels || confirming}
          className="p-2 rounded-full hover:bg-white/10 disabled:opacity-50"
          aria-label="Confirm crop"
        >
          {confirming ? <Loader2 className="animate-spin" size={20} /> : <Check size={20} />}
        </button>
      </div>

      <div className="relative flex-1">
        <Cropper
          image={imageSrc}
          crop={crop}
          zoom={zoom}
          aspect={aspect}
          onCropChange={setCrop}
          onZoomChange={setZoom}
          onCropComplete={onCropComplete}
        />
      </div>

      <div className="p-4 bg-black">
        {error && <p className="mb-2 text-sm text-red-300" role="alert">{error}</p>}
        <input
          type="range"
          min={1}
          max={3}
          step={0.01}
          value={zoom}
          onChange={(event) => setZoom(Number(event.target.value))}
          className="w-full"
          aria-label="Zoom image"
        />
      </div>
    </div>
  );
}
