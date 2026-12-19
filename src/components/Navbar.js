import React from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Home, Compass, Users, User, LogOut } from 'lucide-react';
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
  `px-3 py-1.5 rounded-full text-sm transition-colors whitespace-nowrap ${
    isActive ? 'bg-white/10 text-white' : 'text-slate-300 hover:text-white hover:bg-white/5'
  }`;

const tabClass = ({ isActive }) =>
  `flex flex-col items-center justify-center gap-0.5 flex-1 py-2 text-[11px] transition-colors ${
    isActive ? 'text-nebula-300' : 'text-slate-400 hover:text-white'
  }`;

const Navbar = () => {
  const { user, logout } = useAuth();

  return (
    <>
      <nav className="sticky top-0 z-40 bg-space-950/70 backdrop-blur-md border-b border-white/10">
        <div className="container mx-auto px-3 sm:px-4 h-14 sm:h-16 flex justify-between items-center gap-2">
          <Link to="/" className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-shrink-0">
            <Logo />
            <span className="font-display text-base sm:text-xl font-extrabold tracking-[0.12em] sm:tracking-[0.2em] text-gradient">COSMOS</span>
          </Link>
          <div className="flex items-center gap-1 min-w-0">
            {user ? (
              <>
                {/* Tablet and desktop: links in the top bar */}
                <div className="hidden md:flex items-center gap-1">
                  <NavLink to="/" end className={linkClass}>Feed</NavLink>
                  <NavLink to="/explore" className={linkClass}>Explore</NavLink>
                  <NavLink to="/users" className={linkClass}>People</NavLink>
                  <NavLink to="/profile" end className={linkClass}>
                    <span className="inline-block max-w-[10rem] truncate align-bottom">@{user.username}</span>
                  </NavLink>
                </div>
                <button
                  onClick={logout}
                  aria-label="Logout"
                  className="ml-1 sm:ml-2 p-2 md:px-3 md:py-1.5 rounded-full text-sm text-slate-400 border border-white/10 hover:text-rose-300 hover:border-rose-400/40 transition-colors flex items-center gap-1.5"
                >
                  <LogOut className="w-4 h-4 md:hidden" />
                  <span className="hidden md:inline">Logout</span>
                </button>
              </>
            ) : (
              <>
                <NavLink
                  to="/login"
                  className={({ isActive }) =>
                    `px-2 sm:px-3 py-1.5 rounded-full text-sm transition-colors whitespace-nowrap ${
                      isActive ? 'bg-white/10 text-white' : 'text-slate-300 hover:text-white hover:bg-white/5'
                    }`
                  }
                >
                  Login
                </NavLink>
                <NavLink
                  to="/register"
                  className={({ isActive }) =>
                    `btn-cosmic px-2.5 sm:px-4 py-1.5 rounded-full text-xs sm:text-sm whitespace-nowrap ${isActive ? 'ring-2 ring-nebula-300/50' : ''}`
                  }
                >
                  Join the crew
                </NavLink>
              </>
            )}
          </div>
        </div>
      </nav>

      {/* Phones: bottom tab bar */}
      {user && (
        <nav
          className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-space-950/90 backdrop-blur-md border-t border-white/10"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
          aria-label="Main"
        >
          <div className="flex">
            <NavLink to="/" end className={tabClass}>
              <Home className="w-5 h-5" />
              Feed
            </NavLink>
            <NavLink to="/explore" className={tabClass}>
              <Compass className="w-5 h-5" />
              Explore
            </NavLink>
            <NavLink to="/users" className={tabClass}>
              <Users className="w-5 h-5" />
              People
            </NavLink>
            <NavLink to="/profile" end className={tabClass}>
              <User className="w-5 h-5" />
              Profile
            </NavLink>
          </div>
        </nav>
      )}
    </>
  );
};

export default Navbar;
