// Picture helpers that run in the browser, before anything is uploaded.

export const ACCEPTED_TYPES = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // the backend's limit per picture

const MAX_PIXELS = 4_000_000; // about 2300 x 1700
const MAX_EDGE = 8000;

const canvasToBlob = (canvas, type, quality) =>
  new Promise((resolve) => canvas.toBlob(resolve, type, quality));

export const canvasToFile = async (canvas, name) => {
  let blob = await canvasToBlob(canvas, 'image/webp', 0.88);
  // Browsers that can't write WEBP return a PNG, which may be far too big
  if (blob && blob.type !== 'image/webp' && blob.size > MAX_UPLOAD_BYTES / 4) {
    blob = await canvasToBlob(canvas, 'image/jpeg', 0.88);
  }
  if (!blob) throw new Error('This picture could not be read. Please try another one.');
  const extension = blob.type.split('/')[1].replace('jpeg', 'jpg');
  return new File([blob], `${name}.${extension}`, { type: blob.type });
};

// Draws a picture file on a canvas, the right way up, reduced if it is very large.
// Limiting the total pixels (not the sides) keeps long screenshots readable.
export const fileToCanvas = async (file) => {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise((resolve, reject) => {
      img.onload = resolve;
      img.onerror = () => reject(new Error('This picture could not be read. Please try another one.'));
      img.src = url;
    });
    const { naturalWidth: w, naturalHeight: h } = img;
    const scale = Math.min(1, Math.sqrt(MAX_PIXELS / (w * h)), MAX_EDGE / Math.max(w, h));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
};

// Makes a picture ready to post. Redrawing it removes the hidden details phones
// store in photos (place, time, phone model) and the original file name.
// GIFs are sent as they are, because redrawing would stop the animation.
export const preparePicture = async (file) => {
  if (!ACCEPTED_TYPES.includes(file.type)) {
    throw new Error('Pictures must be JPEG, PNG, GIF or WEBP.');
  }
  if (file.type === 'image/gif') {
    if (file.size > MAX_UPLOAD_BYTES) throw new Error('A GIF must be smaller than 5MB.');
    return new File([file], 'picture.gif', { type: file.type });
  }
  return canvasToFile(await fileToCanvas(file), 'picture');
};

// All pictures of a post. Older posts only have image_url.
export const postImages = (post) =>
  post.image_urls?.length ? post.image_urls : post.image_url ? [post.image_url] : [];
