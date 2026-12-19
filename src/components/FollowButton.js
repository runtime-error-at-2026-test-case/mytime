import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { useQueryClient } from '@tanstack/react-query';

// Profiles are private, so "Follow" sends a request the other person must accept.
// status: 'none' (Follow) -> 'pending' (Requested) -> 'accepted' (Following).
// Clicking "Requested" cancels the request; clicking "Following" unfollows.
const toStatus = (following, requested) =>
  following ? 'accepted' : requested ? 'pending' : 'none';

const FollowButton = ({ userId, initialFollowing = false, initialRequested = false, onFollowChange, small = false }) => {
  const { user: currentUser } = useAuth();
  const queryClient = useQueryClient();
  const [status, setStatus] = useState(toStatus(initialFollowing, initialRequested));
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setStatus(toStatus(initialFollowing, initialRequested));
  }, [initialFollowing, initialRequested, userId]);

  // Don't show button for own profile or if not logged in
  if (!currentUser || currentUser.id === userId) {
    return null;
  }

  const handleFollow = async () => {
    if (status === 'accepted' && !window.confirm('Unfollow? Their profile is private, so you would need to send a new request to see their posts again.')) {
      return;
    }

    setLoading(true);
    try {
      const response = await api.post(`/users/${userId}/follow`);
      const newStatus = response.data.status || (response.data.following ? 'accepted' : 'none');
      setStatus(newStatus);

      // Feed shows followed users' posts, so drop the cached feed
      queryClient.invalidateQueries({ queryKey: ['posts'] });

      if (onFollowChange) {
        onFollowChange(newStatus === 'accepted', response.data.follower_count, newStatus);
      }
    } catch (error) {
      console.error('Error updating follow:', error.response?.data || error.message);
      alert('Failed to update follow status. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const look = {
    none: 'btn-cosmic',
    pending: 'bg-white/5 text-slate-300 border border-white/15 hover:bg-white/10',
    accepted: 'bg-space-600 text-slate-200 hover:bg-space-500',
  }[status];

  const label = { none: 'Follow', pending: 'Requested', accepted: 'Following' }[status];
  const aria = {
    none: 'Send follow request',
    pending: 'Cancel follow request',
    accepted: 'Unfollow user',
  }[status];

  const size = small ? 'px-3 py-1 text-xs' : 'px-4 py-2 text-sm';

  return (
    <button
      onClick={handleFollow}
      disabled={loading}
      className={`${size} rounded-full font-medium transition-colors whitespace-nowrap ${look} ${
        loading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
      }`}
      aria-label={aria}
      title={status === 'pending' ? 'Waiting for them to accept. Click to cancel.' : undefined}
    >
      {loading ? 'Please wait...' : label}
    </button>
  );
};

export default FollowButton;
