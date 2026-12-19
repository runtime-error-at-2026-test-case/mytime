import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Planet with an orbiting moon, used as the brand mark
const Logo = () => (
  <span className="relative inline-flex w-9 h-9 items-center justify-center" aria-hidden="true">
    <span className="absolute inset-0 rounded-full border border-nebula-300/40 orbit-spin">
      <span className="absolute -top-1 left-1/2 -ml-1 w-2 h-2 rounded-full bg-star-300 shadow-glow-star" />
    </span>
    <span className="w-5 h-5 rounded-full bg-gradient-to-br from-nebula-300 via-nebula-600 to-indigo-900 shadow-glow" />
  </span>
);

const linkClass = ({ isActive }) =>
  `px-3 py-1.5 rounded-full text-sm transition-colors ${
    isActive ? 'bg-white/10 text-white' : 'text-slate-300 hover:text-white hover:bg-white/5'
  }`;

const Navbar = () => {
  const { user, logout } = useAuth();

  return (
    <nav className="sticky top-0 z-40 bg-space-950/70 backdrop-blur-md border-b border-white/10">
      <div className="container mx-auto px-4 h-16 flex justify-between items-center">
        <Link to="/" className="flex items-center gap-2">
          <Logo />
          <span className="font-display text-xl font-extrabold tracking-[0.2em] text-gradient">COSMOS</span>
        </Link>
        <div className="flex items-center gap-1">
          {user ? (
            <>
              <NavLink to="/" end className={linkClass}>Feed</NavLink>
              <NavLink to="/explore" className={linkClass}>Explore</NavLink>
              <NavLink to="/users" className={linkClass}>People</NavLink>
              <NavLink to="/profile" end className={linkClass}>@{user.username}</NavLink>
              <button
                onClick={logout}
                className="ml-2 px-3 py-1.5 rounded-full text-sm text-slate-400 border border-white/10 hover:text-rose-300 hover:border-rose-400/40 transition-colors"
              >
                Logout
              </button>
            </>
          ) : (
            <>
              <NavLink to="/login" className={linkClass}>Login</NavLink>
              <NavLink to="/register" className={({ isActive }) => `btn-cosmic px-4 py-1.5 rounded-full text-sm ${isActive ? 'ring-2 ring-nebula-300/50' : ''}`}>
                Join the crew
              </NavLink>
            </>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
