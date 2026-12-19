import React, { useState, useEffect } from 'react';
import { Search, X } from 'lucide-react';
import api from '../services/api';
import UserLink from './UserLink';
import FollowButton from './FollowButton';

const matches = (user, query) => {
  if (!query) return true;
  const q = query.toLowerCase();
  return (
    user.name?.toLowerCase().includes(q) ||
    user.username?.toLowerCase().includes(q) ||
    user.bio?.toLowerCase().includes(q)
  );
};

const Users = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [input, setInput] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    api.get('/users', { signal: controller.signal })
      .then((response) => {
        setUsers(response.data);
        setLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError('Failed to load users');
        console.error('Error fetching users:', err);
        setLoading(false);
      });

    return () => controller.abort();
  }, []);

  // Results update as you type; the Search button (or Enter) applies it too
  const handleSearch = (e) => {
    e.preventDefault();
    setQuery(input.trim());
  };

  const handleChange = (e) => {
    setInput(e.target.value);
    setQuery(e.target.value.trim());
  };

  const clearSearch = () => {
    setInput('');
    setQuery('');
  };

  const visibleUsers = users.filter((user) => matches(user, query));

  if (loading) return <div className="text-center p-8 text-slate-400 animate-pulse">Scanning the sky...</div>;
  if (error) return <div className="text-center p-8 text-rose-400">{error}</div>;

  return (
    <div className="container mx-auto px-3 sm:px-4 py-4">
      <div className="max-w-2xl mx-auto">
        <div className="text-center my-6 sm:my-8">
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-[0.2em] sm:tracking-[0.25em] text-gradient">STAR MAP</h1>
          <p className="text-slate-400 text-sm mt-2">Discover other explorers and follow their orbits</p>
        </div>

        <form onSubmit={handleSearch} className="flex gap-2 mb-5" role="search">
          <div className="relative flex-1 min-w-0">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 w-5 h-5 pointer-events-none" />
            <input
              type="search"
              placeholder="Search by name or username"
              value={input}
              onChange={handleChange}
              aria-label="Search people"
              className="w-full pl-10 pr-9 py-2.5 rounded-xl border border-white/10"
            />
            {input && (
              <button
                type="button"
                onClick={clearSearch}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <button type="submit" className="btn-cosmic px-4 sm:px-5 py-2.5 rounded-xl text-sm flex-shrink-0">
            Search
          </button>
        </form>

        {users.length === 0 ? (
          <div className="glass rounded-2xl p-8 text-center text-slate-400">
            No other explorers in this galaxy yet.
          </div>
        ) : visibleUsers.length === 0 ? (
          <div className="glass rounded-2xl p-8 text-center text-slate-400">
            No one matches "{query}".
          </div>
        ) : (
          <>
            <p className="text-xs text-slate-500 mb-2 px-1">
              {query ? `${visibleUsers.length} of ${users.length} explorers` : `${users.length} explorers`}
            </p>
            <div className="space-y-3">
              {visibleUsers.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center justify-between gap-3 p-3 sm:p-4 glass rounded-2xl hover:border-nebula-400/40 transition-colors"
                >
                  <div className="min-w-0 flex-1">
                    <UserLink user={user} />
                    {user.bio && (
                      <p className="text-xs text-slate-400 mt-1 ml-10 truncate">{user.bio}</p>
                    )}
                  </div>
                  <div className="flex-shrink-0">
                    <FollowButton
                      userId={user.id}
                      initialFollowing={user.is_followed_by_auth}
                      initialRequested={user.is_requested_by_auth}
                    />
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Users;
