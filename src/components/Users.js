import React, { useState, useEffect } from 'react';
import api from '../services/api';
import UserLink from './UserLink';
import FollowButton from './FollowButton';

const Users = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const response = await api.get('/users');
      setUsers(response.data);
    } catch (error) {
      setError('Failed to load users');
      console.error('Error fetching users:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div className="text-center p-8">Scanning the sky...</div>;
  if (error) return <div className="text-center p-8 text-rose-400">{error}</div>;

  return (
    <div className="container mx-auto p-4">
      <div className="max-w-2xl mx-auto">
        <div className="text-center my-8">
          <h1 className="font-display text-3xl font-extrabold tracking-[0.25em] text-gradient">STAR MAP</h1>
          <p className="text-slate-400 text-sm mt-2">Discover other explorers and follow their orbits</p>
        </div>
        {users.length === 0 && (
          <div className="glass rounded-2xl p-8 text-center text-slate-400">
            No other explorers in this galaxy yet.
          </div>
        )}
        <div className="space-y-3">
          {users.map(user => (
            <div key={user.id} className="flex items-center justify-between p-4 glass rounded-2xl hover:border-nebula-400/40 transition-colors">
              <UserLink user={user} />
              <FollowButton userId={user.id} initialFollowing={user.is_followed_by_auth} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Users;