import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { postImages } from '../lib/images';

const VISIBLE = 4; // pictures shown in the post; the rest open in the viewer

// Full-screen view: shows each picture whole, whatever its shape.
const Viewer = ({ images, start, onClose }) => {
  const [index, setIndex] = useState(start);
  const many = images.length > 1;

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setIndex((i) => (i + 1) % images.length);
      if (e.key === 'ArrowLeft') setIndex((i) => (i - 1 + images.length) % images.length);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [images.length, onClose]);

  const button = 'absolute w-11 h-11 flex items-center justify-center rounded-full bg-space-900/80 text-white hover:bg-space-700';

  return createPortal(
    <div
      className="fixed inset-0 z-50 bg-space-950/95 flex items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-label="Picture viewer"
      onClick={onClose}
    >
      <img
        src={images[index]}
        alt={`${index + 1} of ${images.length}`}
        className="max-w-full max-h-full object-contain"
        onClick={(e) => e.stopPropagation()}
      />
      <button type="button" autoFocus onClick={onClose} className={`${button} top-3 right-3`} aria-label="Close">
        <X size={22} aria-hidden="true" />
      </button>
      {many && (
        <div onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={() => setIndex((index - 1 + images.length) % images.length)}
            className={`${button} left-3 top-1/2 -translate-y-1/2`}
            aria-label="Previous picture"
          >
            <ChevronLeft size={24} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setIndex((index + 1) % images.length)}
            className={`${button} right-3 top-1/2 -translate-y-1/2`}
            aria-label="Next picture"
          >
            <ChevronRight size={24} aria-hidden="true" />
          </button>
          <span className="absolute bottom-4 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-space-900/80 text-sm text-white">
            {index + 1} / {images.length}
          </span>
        </div>
      )}
    </div>,
    document.body
  );
};

// The pictures of one post. One picture keeps its own shape; several become a grid.
const PostImages = ({ post }) => {
  const [openAt, setOpenAt] = useState(null);
  const [broken, setBroken] = useState([]);
  const images = postImages(post).filter((url) => !broken.includes(url));

  if (!images.length) return null;

  const hide = (url) => setBroken((list) => [...list, url]);
  const single = images.length === 1;

  return (
    <div className={single ? 'mb-4' : 'mb-4 grid grid-cols-2 gap-1 rounded-lg overflow-hidden'}>
      {images.slice(0, VISIBLE).map((url, i) => {
        const hidden = images.length - VISIBLE;
        return (
          <button
            key={url}
            type="button"
            onClick={() => setOpenAt(i)}
            className={`relative block w-full ${
              single ? '' : images.length === 3 && i === 0 ? 'col-span-2 aspect-video' : 'aspect-square'
            }`}
            aria-label={`Open picture ${i + 1} of ${images.length}`}
          >
            <img
              src={url}
              alt=""
              loading="lazy"
              className={
                single
                  ? 'w-full h-auto rounded-lg max-h-96 object-contain border border-white/10'
                  : 'absolute inset-0 w-full h-full object-cover'
              }
              onError={() => hide(url)}
            />
            {i === VISIBLE - 1 && hidden > 0 && (
              <span className="absolute inset-0 flex items-center justify-center bg-space-950/60 text-white text-2xl font-semibold">
                +{hidden}
              </span>
            )}
          </button>
        );
      })}
      {openAt !== null && (
        <Viewer images={images} start={Math.min(openAt, images.length - 1)} onClose={() => setOpenAt(null)} />
      )}
    </div>
  );
};

export default PostImages;
