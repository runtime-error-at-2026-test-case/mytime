import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import axios from 'axios';
import { API_URL } from '../services/api';
import { useNavigate, Link } from 'react-router-dom';

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    username: '',
    email: '',
    password: '',
    password_confirmation: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // Basic validation
    if (formData.password !== formData.password_confirmation) {
      setError('Passwords do not match');
      setLoading(false);
      return;
    }

    try {
      // Call your Laravel register endpoint
      const response = await axios.post(`${API_URL}/register`, formData);
      
      // Auto-login after successful registration
      login(response.data.user, response.data.access_token);
      navigate('/');
      
    } catch (error) {
      setError(
        error.response?.data?.message || 
        error.response?.data?.errors?.[0] || 
        'Registration failed. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  return (
    <div className="max-w-md mx-auto mt-12 p-8 glass rounded-3xl">
      <div className="text-center mb-6">
        <div className="mx-auto mb-4 w-14 h-14 rounded-full bg-gradient-to-br from-nebula-300 via-nebula-600 to-indigo-900 shadow-glow" aria-hidden="true" />
        <h2 className="font-display text-2xl font-bold tracking-widest text-gradient">JOIN THE CREW</h2>
        <p className="text-slate-400 text-sm mt-1">Claim your place among the stars</p>
      </div>
      
      {error && (
        <div className="bg-red-500/10 border border-red-500/40 text-red-300 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}
      
      <form onSubmit={handleSubmit}>
        <div className="mb-4">
          <input
            type="text"
            name="name"
            placeholder="Full Name"
            className="w-full px-4 py-2.5 border border-white/15 rounded-xl"
            value={formData.name}
            onChange={handleChange}
            required
          />
        </div>
        <div className="mb-4">
          <input
            type="text"
            name="username"
            placeholder="Username"
            className="w-full px-4 py-2.5 border border-white/15 rounded-xl"
            value={formData.username}
            onChange={handleChange}
            required
          />
        </div>
        <div className="mb-4">
          <input
            type="email"
            name="email"
            placeholder="Email"
            className="w-full px-4 py-2.5 border border-white/15 rounded-xl"
            value={formData.email}
            onChange={handleChange}
            required
          />
        </div>
        <div className="mb-4">
          <input
            type="password"
            name="password"
            placeholder="Password"
            className="w-full px-4 py-2.5 border border-white/15 rounded-xl"
            value={formData.password}
            onChange={handleChange}
            required
          />
        </div>
        <div className="mb-6">
          <input
            type="password"
            name="password_confirmation"
            placeholder="Confirm Password"
            className="w-full px-4 py-2.5 border border-white/15 rounded-xl"
            value={formData.password_confirmation}
            onChange={handleChange}
            required
          />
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