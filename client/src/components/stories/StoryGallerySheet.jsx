import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Play, X } from 'lucide-react';

export default function StoryGallerySheet({ items, onClose, onNext }) {
  const [tab, setTab] = useState('all');
  const [selectedIndex, setSelectedIndex] = useState(null);

  const filtered = useMemo(() => {
    if (tab === 'all') return items;
    return items.filter((item) => item.type === tab);
  }, [items, tab]);

  if (selectedIndex !== null) {
    const item = items[selectedIndex];
    return (
      <div className="fixed inset-0 z-[200] flex flex-col bg-black text-white">
        <div className="flex items-center justify-between p-3">
          <button type="button" onClick={() => setSelectedIndex(null)} className="rounded-full bg-white/10 p-2">
            <ArrowLeft size={20} />
          </button>
          <p className="text-sm font-bold">Preview</p>
          <button type="button" onClick={onClose} className="rounded-full bg-white/10 p-2">
            <X size={20} />
          </button>
        </div>
        <div className="flex flex-1 items-center justify-center overflow-hidden">
          {item.type === 'video'
            ? <video src={item.url} controls className="max-h-full max-w-full" />
            : <img src={item.url} alt="Story preview" className="max-h-full max-w-full object-contain" />}
        </div>
        <div className="flex justify-end p-4">
          <button
            type="button"
            onClick={() => onNext(item)}
            className="flex items-center gap-2 rounded-full bg-white px-6 py-3 text-sm font-bold text-black"
          >
            Next <ArrowRight size={16} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-[200] flex flex-col bg-black text-white">
      <div className="flex items-center justify-between border-b border-white/10 p-3">
        <button type="button" onClick={onClose} className="rounded-full bg-white/10 p-2">
          <X size={20} />
        </button>
        <p className="text-sm font-bold">Choose a photo or video</p>
        <div className="w-9" />
      </div>
      <div className="flex gap-2 px-3 pt-3">
        {[
          ['all', 'All'],
          ['photo', 'Photos'],
          ['video', 'Videos'],
        ].map(([id, label]) => (
          <button
            type="button"
            key={id}
            onClick={() => setTab(id)}
            className={`rounded-full px-4 py-2 text-xs font-bold ${tab === id ? 'bg-white text-black' : 'bg-white/10 text-white/80'}`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto p-2">
        {filtered.length === 0 ? (
          <p className="py-16 text-center text-sm text-white/50">No media in this tab</p>
        ) : (
          <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-4">
            {filtered.map((item) => (
              <button
                type="button"
                key={item.url}
                onClick={() => setSelectedIndex(items.indexOf(item))}
                className="relative aspect-square overflow-hidden rounded-lg bg-gray-800"
              >
                {item.type === 'video'
                  ? (
                    <>
                      <video src={item.url} muted className="h-full w-full object-cover" />
                      <span className="absolute right-1.5 top-1.5 rounded-full bg-black/60 p-1"><Play size={12} fill="white" /></span>
                    </>
                  )
                  : <img src={item.url} alt="" className="h-full w-full object-cover" />}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
