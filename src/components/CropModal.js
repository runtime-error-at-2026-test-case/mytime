import React, { useCallback, useEffect, useRef, useState } from 'react';
import { RotateCw } from 'lucide-react';
import { canvasToFile, fileToCanvas } from '../lib/images';

const MAX_ZOOM = 4;
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

// Lets the user move, zoom and turn a picture inside a frame. What the frame
// shows is exactly what gets saved: preview and result are the same canvas.
// Position (x, y) is measured in frame widths from the centre.
const CropModal = ({ file, title, width, height, round = false, onCancel, onDone }) => {
  const canvasRef = useRef(null);
  const pointers = useRef(new Map());
  const [source, setSource] = useState(null);
  const [view, setView] = useState({ zoom: 1, turns: 0, x: 0, y: 0 });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let active = true;
    fileToCanvas(file)
      .then((canvas) => active && setSource(canvas))
      .catch((err) => active && setError(err.message));
    return () => { active = false; };
  }, [file]);

  // zoom 1 fills the frame; the smallest zoom shows the whole picture
  const measure = useCallback((turns) => {
    const [w, h] = turns % 2 ? [source.height, source.width] : [source.width, source.height];
    const fill = Math.max(width / w, height / h);
    return { w, h, fill, minZoom: Math.min(width / w, height / h) / fill };
  }, [source, width, height]);

  const change = useCallback((update) => {
    if (!source) return;
    setView((old) => {
      const next = { ...old, ...update(old) };
      const { w, h, fill, minZoom } = measure(next.turns);
      const zoom = clamp(next.zoom, minZoom, MAX_ZOOM);
      const limitX = Math.abs(w * fill * zoom - width) / 2 / width;
      const limitY = Math.abs(h * fill * zoom - height) / 2 / width;
      return { ...next, zoom, x: clamp(next.x, -limitX, limitX), y: clamp(next.y, -limitY, limitY) };
    });
  }, [source, measure, width, height]);

  useEffect(() => {
    if (!source) return;
    const ctx = canvasRef.current.getContext('2d');
    const scale = measure(view.turns).fill * view.zoom;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = '#0b1026';
    ctx.fillRect(0, 0, width, height);
    ctx.imageSmoothingQuality = 'high';
    ctx.translate(width / 2 + view.x * width, height / 2 + view.y * width);
    ctx.rotate((view.turns * Math.PI) / 2);
    ctx.scale(scale, scale);
    ctx.drawImage(source, -source.width / 2, -source.height / 2);
  }, [source, view, measure, width, height]);

  const onPointerDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
  };

  const onPointerMove = (e) => {
    const last = pointers.current.get(e.pointerId);
    if (!last) return;
    const frame = e.currentTarget.getBoundingClientRect().width;
    const point = { x: e.clientX, y: e.clientY };
    const other = [...pointers.current].find(([id]) => id !== e.pointerId)?.[1];
    pointers.current.set(e.pointerId, point);

    if (other) {
      // Two fingers: pinch to zoom
      const before = Math.hypot(last.x - other.x, last.y - other.y);
      const after = Math.hypot(point.x - other.x, point.y - other.y);
      if (before > 0) change((v) => ({ zoom: (v.zoom * after) / before }));
    } else {
      change((v) => ({ x: v.x + (point.x - last.x) / frame, y: v.y + (point.y - last.y) / frame }));
    }
  };

  const onPointerEnd = (e) => pointers.current.delete(e.pointerId);

  const onKeyDown = (e) => {
    const step = { ArrowLeft: [-0.02, 0], ArrowRight: [0.02, 0], ArrowUp: [0, -0.02], ArrowDown: [0, 0.02] }[e.key];
    if (!step) return;
    e.preventDefault();
    change((v) => ({ x: v.x + step[0], y: v.y + step[1] }));
  };

  const save = async () => {
    setSaving(true);
    try {
      onDone(await canvasToFile(canvasRef.current, 'picture'));
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  return (
    <div>
      <h2 className="text-xl font-bold mb-1">{title}</h2>
      <p className="text-sm text-slate-400 mb-4">Drag the picture to move it. Zoom with the slider or two fingers.</p>

      {error && (
        <div className="bg-red-500/10 border border-red-500/40 text-red-300 px-4 py-3 rounded mb-4">{error}</div>
      )}

      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        tabIndex={0}
        aria-label="Picture position. Use the arrow keys to move it."
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onKeyDown={onKeyDown}
        className={`block mx-auto bg-space-900 ring-2 ring-white/20 cursor-move touch-none ${
          round ? 'rounded-full w-full max-w-[16rem]' : 'rounded-lg w-full'
        }`}
      />

      <div className="flex items-center gap-3 mt-4">
        <input
          type="range"
          min={source ? measure(view.turns).minZoom : 0}
          max={MAX_ZOOM}
          step="any"
          value={view.zoom}
          onChange={(e) => {
            const zoom = Number(e.target.value);
            change(() => ({ zoom }));
          }}
          disabled={!source}
          aria-label="Zoom"
          className="flex-1 min-w-0 h-11 accent-violet-500"
        />
        <button
          type="button"
          onClick={() => change((v) => ({ turns: (v.turns + 1) % 4, zoom: 1, x: 0, y: 0 }))}
          disabled={!source}
          className="flex-shrink-0 w-11 h-11 flex items-center justify-center rounded-xl border border-white/15 text-slate-300 hover:bg-white/5"
          aria-label="Turn picture"
          title="Turn picture"
        >
          <RotateCw size={20} aria-hidden="true" />
        </button>
      </div>

      <div className="flex justify-end gap-3 mt-4">
        <button type="button" onClick={onCancel} className="px-4 py-2 text-slate-300 hover:text-white">
          Cancel
        </button>
        <button type="button" onClick={save} disabled={!source || saving} className="btn-cosmic px-5 py-2 rounded-full">
          Use picture
        </button>
      </div>
    </div>
  );
};

export default CropModal;
