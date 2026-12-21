import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { API_URL } from '../services/api';
import { useNavigate, Link } from 'react-router-dom';

const Login = () => {
  const [formData, setFormData] = useState({
    login: '', // Changed from 'email' to 'login'
    password: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [lockedUntil, setLockedUntil] = useState(0);
  const [now, setNow] = useState(Date.now());

  // Tick once a second while a lockout is running, so the countdown updates.
  useEffect(() => {
    if (lockedUntil <= Date.now()) return undefined;
    const id = setInterval(() => {
      setNow(Date.now());
      if (Date.now() >= lockedUntil) {
        setLockedUntil(0);
        setError('');
      }
    }, 1000);
    return () => clearInterval(id);
  }, [lockedUntil]);

  const secondsLeft = Math.max(0, Math.ceil((lockedUntil - now) / 1000));
  const isLocked = secondsLeft > 0;
  const countdown = `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`;

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Call your Laravel login endpoint with 'login' field
      const response = await axios.post(`${API_URL}/login`, {
        login: formData.login, // Send as 'login'
        password: formData.password
      });
      
      login(response.data.user, response.data.access_token);
      navigate('/');
      
    } catch (error) {
      if (error.response?.status === 429) {
        const retry = Number(error.response.data?.retry_after) || 600;
        setNow(Date.now());
        setLockedUntil(Date.now() + retry * 1000);
        setError('Too many failed attempts. For your safety, login is paused.');
        return;
      }
      setError(error.response?.data?.message || error.response?.data?.error || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-3 sm:mx-auto mt-8 sm:mt-16 p-6 sm:p-8 glass rounded-3xl">
      <div className="text-center mb-6">
        <div className="mx-auto mb-4 w-14 h-14 rounded-full bg-gradient-to-br from-nebula-300 via-nebula-600 to-indigo-900 shadow-glow" aria-hidden="true" />
        <h2 className="font-display text-2xl font-bold tracking-widest text-gradient">WELCOME BACK</h2>
        <p className="text-slate-400 text-sm mt-1">Sign in to return to your orbit</p>
      </div>
      
      {error && (
        <div className="bg-red-500/10 border border-red-500/40 text-red-300 px-4 py-3 rounded mb-4">
          {error}
          {isLocked && (
            <span className="block mt-1 text-sm">Try again in <strong>{countdown}</strong>.</span>
          )}
        </div>
      )}
      
      <form onSubmit={handleSubmit}>
        <div className="mb-4">
          <input
            type="text" // Changed from 'email' to 'text'
            placeholder="Email or Username"
            className="w-full px-4 py-2.5 border border-white/15 rounded-xl"
            value={formData.login}
            onChange={(e) => setFormData({...formData, login: e.target.value})}
            required
          />
        </div>
        <div className="mb-4">
          <input
            type="password"
            placeholder="Password"
            className="w-full px-4 py-2.5 border border-white/15 rounded-xl"
            value={formData.password}
            onChange={(e) => setFormData({...formData, password: e.target.value})}
            required
          />
        </div>
        <button 
          type="submit" 
          className="w-full btn-cosmic py-2.5 rounded-full"
          disabled={loading || isLocked}
        >
          {loading ? 'Launching...' : isLocked ? `Locked (${countdown})` : 'Login'}
        </button>

        <p className="mt-5 text-center text-sm text-slate-400">
          New to the cosmos?{' '}
          <Link to="/register" className="text-nebula-300 hover:text-nebula-200">
            Create an account
          </Link>
        </p>
      </form>
    </div>
  );
};

export default Login;