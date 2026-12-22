import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Camera, Crop, Trash2 } from 'lucide-react';
import api from '../services/api';
import Avatar from './Avatar';
import CropModal from './CropModal';

// Sizes the pictures are saved at
const PICTURES = {
  avatar: { title: 'Adjust profile picture', width: 512, height: 512, round: true, column: 'image_url' },
  cover: { title: 'Adjust cover picture', width: 1500, height: 500, round: false, column: 'cover_url' },
};
const USERNAME_PATTERN = /^(?=.*[A-Za-z])[A-Za-z0-9_]+$/; // same rule as the backend

const EditProfileModal = ({ user, onClose, onSaved }) => {
  const [form, setForm] = useState({ name: user.name || '', username: user.username || '', bio: user.bio || '' });
  // Per picture: undefined = unchanged, null = remove, { original, file, url } = new
  const [pictures, setPictures] = useState({});
  const [cropping, setCropping] = useState(null); // { kind, file }
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const inputs = { avatar: useRef(null), cover: useRef(null) };

  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== 'Escape' || saving) return;
      if (cropping) setCropping(null);
      else onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [cropping, saving, onClose]);

  const shown = (kind) =>
    pictures[kind] === undefined ? user[PICTURES[kind].column] : pictures[kind]?.url;

  const pick = (kind) => (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setError('');
    setCropping({ kind, file });
  };

  const acceptCropped = (file) => {
    const { kind, file: original } = cropping;
    setPictures((p) => ({ ...p, [kind]: { original, file, url: URL.createObjectURL(file) } }));
    setCropping(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const name = form.name.trim();
    const username = form.username.trim();
    if (!name) return setError('Please enter your name.');
    if (!USERNAME_PATTERN.test(username)) {
      return setError('Username may only contain letters, numbers and underscores, and must include a letter.');
    }

    const data = new FormData();
    data.append('name', name);
    data.append('username', username);
    data.append('bio', form.bio.trim());
    Object.keys(PICTURES).forEach((kind) => {
      if (pictures[kind]) data.append(kind, pictures[kind].file);
      if (pictures[kind] === null) data.append(`remove_${kind}`, '1');
    });

    setSaving(true);
    setError('');
    try {
      const response = await api.post('/profile/update', data, { timeout: 120000 });
      onSaved(response.data.user);
    } catch (err) {
      const body = err.response?.data;
      setError(
        (body?.errors && Object.values(body.errors)[0]?.[0]) || body?.message || 'Could not save your profile. Please try again.'
      );
      setSaving(false);
    }
  };

  const pictureButtons = (kind, name) => (
    <div className="flex flex-wrap gap-2">
      <input
        ref={inputs[kind]}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={pick(kind)}
        className="hidden"
        aria-label={`Choose ${name}`}
      />
      <button type="button" onClick={() => inputs[kind].current?.click()} disabled={saving} className={smallButton}>
        <Camera size={16} aria-hidden="true" /> {shown(kind) ? 'Change' : 'Add'} {name}
      </button>
      {pictures[kind] && (
        <button
          type="button"
          onClick={() => setCropping({ kind, file: pictures[kind].original })}
          disabled={saving}
          className={smallButton}
        >
          <Crop size={16} aria-hidden="true" /> Adjust
        </button>
      )}
      {shown(kind) && (
        <button
          type="button"
          onClick={() => setPictures((p) => ({ ...p, [kind]: null }))}
          disabled={saving}
          className={smallButton}
          aria-label={`Remove ${name}`}
        >
          <Trash2 size={16} aria-hidden="true" /> Remove
        </button>
      )}
    </div>
  );

  return createPortal(
    <div className="fixed inset-0 z-50 bg-space-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div
        className="glass p-4 sm:p-6 rounded-2xl w-full max-w-lg max-h-full overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-label="Edit profile"
      >
        {cropping ? (
          <CropModal
            file={cropping.file}
            {...PICTURES[cropping.kind]}
            onCancel={() => setCropping(null)}
            onDone={acceptCropped}
          />
        ) : (
          <form onSubmit={handleSubmit}>
            <h2 className="text-xl font-bold mb-4">Edit Profile</h2>

            {error && (
              <div role="alert" className="bg-red-500/10 border border-red-500/40 text-red-300 px-4 py-3 rounded mb-4">
                {error}
              </div>
            )}

            <div className="aspect-[3/1] rounded-lg overflow-hidden mb-2 bg-gradient-to-r from-nebula-800 via-indigo-700 to-sky-700">
              {shown('cover') && <img src={shown('cover')} alt="Cover" className="w-full h-full object-cover" />}
            </div>
            {pictureButtons('cover', 'cover picture')}

            <div className="flex items-center gap-4 my-5">
              <Avatar user={{ name: form.name, image_url: shown('avatar') }} className="w-20 h-20 text-3xl" />
              {pictureButtons('avatar', 'profile picture')}
            </div>

            {[['name', 'Name', 'name'], ['username', 'Username', 'username']].map(([field, label, autoComplete]) => (
              <label key={field} className="block mb-3 text-sm text-slate-300">
                {label}
                <input
                  type="text"
                  value={form[field]}
                  onChange={(e) => setForm({ ...form, [field]: e.target.value })}
                  maxLength={255}
                  autoComplete={autoComplete}
                  autoCapitalize={field === 'username' ? 'none' : undefined}
                  disabled={saving}
                  className="mt-1 w-full px-4 py-2.5 border border-white/15 rounded-xl text-base"
                />
              </label>
            ))}
            <label className="block text-sm text-slate-300">
              Bio
              <textarea
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                rows="3"
                maxLength={500}
                disabled={saving}
                className="mt-1 w-full px-4 py-2.5 border border-white/15 rounded-xl resize-none text-base"
              />
            </label>
            <p className="text-xs text-slate-400 mt-3">
              Your name, username, bio, profile picture and cover picture can be seen by everyone, even though your posts are private.
            </p>

            <div className="flex justify-end gap-3 mt-4">
              <button type="button" onClick={onClose} disabled={saving} className="px-4 py-2 text-slate-300 hover:text-white">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="btn-cosmic px-5 py-2 rounded-full">
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body
  );
};

const smallButton =
  'inline-flex items-center gap-1.5 px-3 py-2 rounded-full border border-white/15 text-sm text-slate-200 hover:bg-white/5 disabled:opacity-50';

export default EditProfileModal;
