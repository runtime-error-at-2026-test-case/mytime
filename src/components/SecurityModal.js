import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { LogOut } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import PasswordInput from './PasswordInput';

const EMPTY = { current_password: '', password: '', password_confirmation: '' };
const FIELDS = [
  ['current_password', 'Current password', 'current-password'],
  ['password', 'New password (at least 8 characters)', 'new-password'],
  ['password_confirmation', 'New password again', 'new-password'],
];

const messageFrom = (err, fallback) => {
  const body = err.response?.data;
  return (body?.errors && Object.values(body.errors)[0]?.[0]) || body?.message || fallback;
};

const SecurityModal = ({ onClose }) => {
  const { user, login, logoutEverywhere } = useAuth();
  const [form, setForm] = useState(EMPTY);
  const [showPasswords, setShowPasswords] = useState(false);
  const [busy, setBusy] = useState(''); // '', 'password' or 'logout'
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape' && !busy) onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [busy, onClose]);

  const changePassword = async (e) => {
    e.preventDefault();
    setDone(false);
    if (form.password.length < 8) return setError('The new password must be at least 8 characters.');
    if (form.password !== form.password_confirmation) return setError('The new passwords do not match.');

    setBusy('password');
    setError('');
    try {
      const { data } = await api.post('/password', form);
      // The server ended every old login, so carry on with the new one
      login(data.user, data.access_token);
      setForm(EMPTY);
      setShowPasswords(false);
      setDone(true);
    } catch (err) {
      setError(messageFrom(err, 'Could not change your password. Please try again.'));
    }
    setBusy('');
  };

  const endAllLogins = async () => {
    setBusy('logout');
    setError('');
    try {
      await logoutEverywhere(); // the app then shows the login page
    } catch (err) {
      setError(messageFrom(err, 'Could not log out your devices. Please try again.'));
      setBusy('');
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 bg-space-950/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
      <div
        className="glass p-4 sm:p-6 rounded-2xl w-full max-w-md max-h-full overflow-y-auto"
        role="dialog"
        aria-modal="true"
        aria-label="Password and security"
      >
        <h2 className="text-xl font-bold mb-4">Password & security</h2>

        {error && (
          <div role="alert" className="bg-red-500/10 border border-red-500/40 text-red-300 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}
        {done && (
          <div role="status" className="bg-emerald-500/10 border border-emerald-500/40 text-emerald-300 px-4 py-3 rounded mb-4">
            Password changed. All your other devices were logged out.
          </div>
        )}

        <form onSubmit={changePassword}>
          {/* Tells password managers which account the new password belongs to */}
          <input type="text" name="username" autoComplete="username" value={user?.username || ''} readOnly hidden />
          {FIELDS.map(([field, label, autoComplete]) => (
            <label key={field} className="block mb-3 text-sm text-slate-300">
              {label}
              <div className="mt-1">
                <PasswordInput
                  name={field}
                  value={form[field]}
                  onChange={(e) => setForm({ ...form, [field]: e.target.value })}
                  shown={showPasswords}
                  onToggle={() => setShowPasswords((s) => !s)}
                  autoComplete={autoComplete}
                  required
                  disabled={Boolean(busy)}
                  className="w-full px-4 py-2.5 border border-white/15 rounded-xl text-base"
                />
              </div>
            </label>
          ))}
          <p className="text-xs text-slate-400">Changing your password logs out all your other devices.</p>
          <button type="submit" disabled={Boolean(busy)} className="mt-3 btn-cosmic px-5 py-2 rounded-full">
            {busy === 'password' ? 'Changing...' : 'Change password'}
          </button>
        </form>

        <div className="border-t border-white/10 mt-6 pt-5">
          <h3 className="font-semibold">Log out everywhere</h3>
          <p className="text-sm text-slate-400 mt-1">
            Ends your login on every phone and computer, including this one. Logins also end by themselves after 30 days.
          </p>
          <div className="flex flex-wrap gap-3 mt-3">
            <button
              type="button"
              onClick={confirming ? endAllLogins : () => setConfirming(true)}
              disabled={Boolean(busy)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-rose-400/40 text-sm text-rose-300 hover:bg-rose-500/10 disabled:opacity-50"
            >
              <LogOut size={16} aria-hidden="true" />
              {busy === 'logout' ? 'Logging out...' : confirming ? 'Yes, log out all devices' : 'Log out everywhere'}
            </button>
            {confirming && !busy && (
              <button type="button" onClick={() => setConfirming(false)} className="px-3 py-2 text-sm text-slate-300 hover:text-white">
                Keep me logged in
              </button>
            )}
          </div>
        </div>

        <div className="flex justify-end mt-4">
          <button type="button" onClick={onClose} disabled={Boolean(busy)} className="px-4 py-2 text-slate-300 hover:text-white">
            Close
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default SecurityModal;
