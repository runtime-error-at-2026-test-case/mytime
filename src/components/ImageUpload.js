import React, { useRef, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { ACCEPTED_TYPES, preparePicture } from '../lib/images';

export const MAX_PICTURES = 10;
const MAX_TOTAL_BYTES = 20 * 1024 * 1024; // the server refuses larger requests

// Small picture button that sits beside the text box. Adding pictures is optional.
export const ImageButton = ({ pictures, onChange, onError, onBusy, disabled }) => {
  const inputRef = useRef(null);
  const [preparing, setPreparing] = useState(false);
  const full = pictures.length >= MAX_PICTURES;

  const handleFiles = async (e) => {
    const files = Array.from(e.target.files);
    e.target.value = ''; // so the same picture can be picked again
    if (!files.length) return;

    setPreparing(true);
    onBusy(true);
    const added = [];
    let problem = '';
    let total = pictures.reduce((sum, p) => sum + p.file.size, 0);

    for (const file of files) {
      if (pictures.length + added.length >= MAX_PICTURES) {
        problem = `You can add up to ${MAX_PICTURES} pictures to one post.`;
        break;
      }
      try {
        const ready = await preparePicture(file);
        if (total + ready.size > MAX_TOTAL_BYTES) {
          problem = 'These pictures are too large together. Please post fewer at once.';
          break;
        }
        total += ready.size;
        added.push({ file: ready, url: URL.createObjectURL(ready) });
      } catch (err) {
        problem = err.message;
      }
    }

    onChange([...pictures, ...added]);
    onError(problem);
    setPreparing(false);
    onBusy(false);
  };

  const label = full ? `Up to ${MAX_PICTURES} pictures` : 'Add pictures';

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        multiple
        accept={ACCEPTED_TYPES.join(',')}
        onChange={handleFiles}
        className="hidden"
        aria-label="Choose pictures"
      />
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        disabled={disabled || preparing || full}
        className="flex-shrink-0 w-11 h-11 flex items-center justify-center rounded-xl border border-white/15 text-nebula-300 hover:bg-white/5 hover:text-nebula-200 transition-colors disabled:opacity-40"
        aria-label={label}
        title={label}
      >
        <ImagePlus size={22} className={preparing ? 'animate-pulse' : ''} aria-hidden="true" />
      </button>
    </>
  );
};

// Small previews of the chosen pictures, each with a remove button.
export const ImagePreviews = ({ pictures, onRemove, disabled }) => {
  if (!pictures.length) return null;

  return (
    <ul className="flex flex-wrap gap-2 mb-3">
      {pictures.map((picture, index) => (
        <li key={picture.url} className="relative w-20 h-20">
          <img
            src={picture.url}
            alt={`Chosen ${index + 1}`}
            className="w-full h-full object-cover rounded-lg border border-white/10"
          />
          <button
            type="button"
            onClick={() => onRemove(picture)}
            disabled={disabled}
            className="absolute top-1 right-1 w-7 h-7 flex items-center justify-center rounded-full bg-space-950/80 text-white hover:bg-red-600 transition-colors disabled:opacity-50"
            aria-label={`Remove picture ${index + 1}`}
          >
            <X size={14} aria-hidden="true" />
          </button>
        </li>
      ))}
    </ul>
  );
};
