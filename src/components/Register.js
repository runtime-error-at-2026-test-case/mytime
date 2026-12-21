import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { API_URL } from '../services/api';
import { useNavigate, Link } from 'react-router-dom';
import PasswordInput from './PasswordInput';

// Same rule as the backend: letters, numbers, underscores, at least one letter
const USERNAME_PATTERN = /^(?=.*[A-Za-z])[A-Za-z0-9_]+$/;

// Check the form before sending, so phone users see every problem at once
const validate = (data) => {
  const errors = {};
  if (!data.name.trim()) errors.name = 'Enter your name.';
  if (!data.username.trim()) {
    errors.username = 'Choose a username.';
  } else if (!USERNAME_PATTERN.test(data.username.trim())) {
    errors.username = /\s/.test(data.username.trim())
      ? 'Usernames cannot contain spaces. Try an underscore, like john_doe.'
      : 'Use only letters, numbers and underscores, with at least one letter.';
  }
  if (!data.email.trim()) errors.email = 'Enter your email.';
  if (data.password.length < 8) errors.password = 'Password must be at least 8 characters.';
  if (data.password !== data.password_confirmation) {
    errors.password_confirmation = 'Passwords do not match.';
  }
  return errors;
};

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    username: '',
    email: '',
    password: '',
    password_confirmation: ''
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  // One switch for both password fields, so they show or hide together.
  const [showPasswords, setShowPasswords] = useState(false);
  const togglePasswords = () => setShowPasswords((v) => !v);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const clientErrors = validate(formData);
    setFieldErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) return;

    setLoading(true);
    try {
      const payload = {
        ...formData,
        name: formData.name.trim(),
        username: formData.username.trim(),
        email: formData.email.trim(),
      };
      const response = await axios.post(`${API_URL}/register`, payload);

      // Auto-login after successful registration
      login(response.data.user, response.data.access_token);
      navigate('/');
    } catch (error) {
      const serverErrors = error.response?.data?.errors;
      if (serverErrors) {
        // Laravel returns { field: [messages] }; show each under its field
        const mapped = {};
        Object.entries(serverErrors).forEach(([field, messages]) => {
          mapped[field] = Array.isArray(messages) ? messages[0] : String(messages);
        });
        setFieldErrors(mapped);
        setError('Please fix the highlighted fields.');
      } else if (!error.response) {
        setError('Could not reach the server. Check your connection and try again.');
      } else {
        setError(error.response?.data?.message || 'Registration failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
    // Clear a field's error as soon as the user edits it
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const inputClass = (field) =>
    `w-full px-4 py-2.5 border rounded-xl ${
      fieldErrors[field] ? 'border-rose-400/70' : 'border-white/15'
    }`;

  const FieldError = ({ field }) =>
    fieldErrors[field] ? (
      <p id={`${field}-error`} className="text-rose-300 text-xs mt-1.5 px-1">
        {fieldErrors[field]}
      </p>
    ) : null;

  return (
    <div className="max-w-md mx-3 sm:mx-auto mt-8 sm:mt-12 p-6 sm:p-8 glass rounded-3xl">
      <div className="text-center mb-6">
        <div className="mx-auto mb-4 w-14 h-14 rounded-full bg-gradient-to-br from-nebula-300 via-nebula-600 to-indigo-900 shadow-glow" aria-hidden="true" />
        <h2 className="font-display text-2xl font-bold tracking-widest text-gradient">JOIN THE CREW</h2>
        <p className="text-slate-400 text-sm mt-1">Claim your place among the stars</p>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/40 text-red-300 px-4 py-3 rounded mb-4" role="alert">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="mb-4">
          <input
            type="text"
            name="name"
            placeholder="Full Name"
            autoComplete="name"
            className={inputClass('name')}
            value={formData.name}
            onChange={handleChange}
            aria-invalid={Boolean(fieldErrors.name)}
            aria-describedby={fieldErrors.name ? 'name-error' : undefined}
          />
          <FieldError field="name" />
        </div>
        <div className="mb-4">
          <input
            type="text"
            name="username"
            placeholder="Username"
            autoComplete="username"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            className={inputClass('username')}
            value={formData.username}
            onChange={handleChange}
            aria-invalid={Boolean(fieldErrors.username)}
            aria-describedby={fieldErrors.username ? 'username-error' : 'username-hint'}
          />
          {fieldErrors.username ? (
            <FieldError field="username" />
          ) : (
            <p id="username-hint" className="text-slate-500 text-xs mt-1.5 px-1">
              Letters, numbers and underscores only, no spaces (e.g. john_doe)
            </p>
          )}
        </div>
        <div className="mb-4">
          <input
            type="email"
            name="email"
            placeholder="Email"
            autoComplete="email"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            inputMode="email"
            className={inputClass('email')}
            value={formData.email}
            onChange={handleChange}
            aria-invalid={Boolean(fieldErrors.email)}
            aria-describedby={fieldErrors.email ? 'email-error' : undefined}
          />
          <FieldError field="email" />
        </div>
        <div className="mb-4">
          <PasswordInput
            shown={showPasswords}
            onToggle={togglePasswords}
            name="password"
            placeholder="Password"
            autoComplete="new-password"
            className={inputClass('password')}
            value={formData.password}
            onChange={handleChange}
            aria-invalid={Boolean(fieldErrors.password)}
            aria-describedby={fieldErrors.password ? 'password-error' : 'password-hint'}
          />
          {fieldErrors.password ? (
            <FieldError field="password" />
          ) : (
            <p id="password-hint" className="text-slate-500 text-xs mt-1.5 px-1">At least 8 characters</p>
          )}
        </div>
        <div className="mb-6">
          <PasswordInput
            shown={showPasswords}
            onToggle={togglePasswords}
            name="password_confirmation"
            placeholder="Confirm Password"
            autoComplete="new-password"
            className={inputClass('password_confirmation')}
            value={formData.password_confirmation}
            onChange={handleChange}
            aria-invalid={Boolean(fieldErrors.password_confirmation)}
            aria-describedby={fieldErrors.password_confirmation ? 'password_confirmation-error' : undefined}
          />
          <FieldError field="password_confirmation" />
        </div>
        <button
          type="submit"
          className="w-full btn-cosmic py-2.5 rounded-full"
          disabled={loading}
        >
          {loading ? 'Charting your orbit...' : 'Register'}
        </button>

        <div className="mt-4 text-center">
          <p className="text-slate-300">
            Already have an account?{' '}
            <Link to="/login" className="text-nebula-300 hover:underline">
              Login here
            </Link>
          </p>
        </div>
      </form>
    </div>
  );
};

export default Register;
