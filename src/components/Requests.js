import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { UserPlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import UserLink from './UserLink';
import { useAuth } from '../context/AuthContext';

// Shared with the Navbar badge, so accepting here updates the count there.
// Keyed by user so switching accounts never shows someone else's count.
export const followRequestsQuery = (userId) => ({
  queryKey: ['follow-requests', userId],
  queryFn: () => api.get('/follow-requests').then((r) => r.data),
  refetchInterval: 60 * 1000,
  staleTime: 15 * 1000,
  enabled: Boolean(userId),
});

// Follow requests the logged-in user received. Profiles are private, so people
// only see this user's posts on their profile after a request is accepted.
const Requests = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { data, isLoading, isError, refetch } = useQuery(followRequestsQuery(user?.id));
  const [busy, setBusy] = useState({});

  const respond = async (followerId, action) => {
    setBusy((prev) => ({ ...prev, [followerId]: action }));
    try {
      await api.post(`/follow-requests/${followerId}/${action}`);
    } catch (error) {
      // 404 = already answered elsewhere; refreshing the list is enough
      if (error.response?.status !== 404) {
        alert('Something went wrong. Please try again.');
      }
    } finally {
      setBusy((prev) => ({ ...prev, [followerId]: undefined }));
      queryClient.invalidateQueries({ queryKey: ['follow-requests'] });
    }
  };

  const requests = data?.requests || [];

  return (
    <div className="max-w-2xl mx-auto py-4 sm:py-6 px-3 sm:px-4">
      <div className="text-center my-6 sm:my-8">
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-[0.2em] text-gradient">REQUESTS</h1>
        <p className="text-slate-400 text-sm mt-2">
          People who want to see your posts. They can only see them after you accept.
        </p>
      </div>

      {isLoading ? (
        <div className="text-center text-slate-400 animate-pulse py-10">Checking the signals...</div>
      ) : isError ? (
        <div className="bg-red-500/10 border border-red-500/40 text-red-300 px-4 py-3 rounded">
          Failed to load requests.{' '}
          <button onClick={() => refetch()} className="underline">Try again</button>
        </div>
      ) : requests.length === 0 ? (
        <div className="glass rounded-2xl p-8 text-center">
          <UserPlus className="w-14 h-14 mx-auto text-slate-600 mb-4" aria-hidden="true" />
          <p className="text-slate-400">No follow requests right now.</p>
          <Link to="/users" className="inline-block mt-3 text-nebula-300 hover:underline text-sm">
            Find people to follow
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map((req) => (
            <div
              key={req.id}
              className="flex flex-wrap items-center justify-between gap-3 p-3 sm:p-4 glass rounded-2xl"
            >
              <div className="min-w-0 flex-1">
                <UserLink user={req} />
                {req.bio && <p className="text-xs text-slate-400 mt-1 ml-10 truncate">{req.bio}</p>}
              </div>
              <div className="flex gap-2 flex-shrink-0">
                <button
                  onClick={() => respond(req.id, 'accept')}
                  disabled={Boolean(busy[req.id])}
                  className="btn-cosmic px-4 py-1.5 rounded-full text-sm disabled:opacity-50"
                  aria-label={`Accept follow request from ${req.username}`}
                >
                  {busy[req.id] === 'accept' ? 'Accepting...' : 'Accept'}
                </button>
                <button
                  onClick={() => respond(req.id, 'decline')}
                  disabled={Boolean(busy[req.id])}
                  className="px-4 py-1.5 rounded-full text-sm border border-white/15 text-slate-300 hover:text-rose-300 hover:border-rose-400/40 disabled:opacity-50"
                  aria-label={`Decline follow request from ${req.username}`}
                >
                  {busy[req.id] === 'decline' ? 'Declining...' : 'Decline'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Requests;
