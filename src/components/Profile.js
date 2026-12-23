import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate, useParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import axios from 'axios';
import api from '../services/api';
import CommentSection from './CommentSection';
import FollowButton from './FollowButton';
import FollowModal from './FollowModal';
import UserLink from './UserLink';
import PostOwnerActions from './PostOwnerActions';
import Avatar from './Avatar';
import EditProfileModal from './EditProfileModal';
import SecurityModal from './SecurityModal';
import PostImages from './PostImages';
import { Lock } from 'lucide-react';

const Profile = () => {
  // Authentication and routing hooks
  const { user: currentUser, updateUser } = useAuth();
  const { username } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  
  // State management
  const [profileUser, setProfileUser] = useState(null);
  const [editingProfile, setEditingProfile] = useState(false);
  const [securityOpen, setSecurityOpen] = useState(false);
  const [isFollowing, setIsFollowing] = useState(false);
  // Profiles are private: 'none' | 'pending' | 'accepted', and whether posts can be shown
  const [followStatus, setFollowStatus] = useState('none');
  const [canViewPosts, setCanViewPosts] = useState(true);
  const [userPosts, setUserPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openCommentSections, setOpenCommentSections] = useState({});
  const [likingPosts, setLikingPosts] = useState({});
  const [followStats, setFollowStats] = useState({
    followers_count: 0,
    following_count: 0
  });
  const [followModal, setFollowModal] = useState({
    isOpen: false,
    type: 'followers',
    userId: null
  });

  // Check if viewing own profile
  const isOwnProfile = !username || username === currentUser?.username;
  const postsLocked = !isOwnProfile && !canViewPosts;

  // Fetch follow stats by user ID (the follow endpoints treat numeric values as IDs)
  const fetchFollowStats = useCallback(async (userId, signal) => {
    if (!userId) return;

    try {
      const [followersResponse, followingResponse] = await Promise.all([
        api.get(`/users/${userId}/followers`, { signal }),
        api.get(`/users/${userId}/followings`, { signal })
      ]);

      setFollowStats({
        followers_count: followersResponse.data.count,
        following_count: followingResponse.data.count
      });
    } catch (error) {
      if (axios.isCancel(error)) return;
      console.error('❌ Error fetching follow stats:', error);
    }
  }, []);

  // Toggle comment section visibility for a specific post
  const toggleComments = (postId) => {
    setOpenCommentSections(prev => ({
      ...prev,
      [postId]: !prev[postId]
    }));
  };

  // Handle post like functionality
  const handleLikePost = async (postId) => {
    if (!currentUser) return;
    
    setLikingPosts(prev => ({ ...prev, [postId]: true }));
    
    try {
      await api.post(`/posts/${postId}/like`);
      fetchProfileData({ silent: true }); // Refresh like counts without blanking the page
    } catch (error) {
      console.error('Error liking post:', error);
      alert('Failed to like post');
    } finally {
      setLikingPosts(prev => ({ ...prev, [postId]: false }));
    }
  };

  // Update follow stats when follow status changes
  const handleFollowChange = (nowFollowing, newFollowerCount, newStatus) => {
    setIsFollowing(nowFollowing);
    setFollowStatus(newStatus || (nowFollowing ? 'accepted' : 'none'));
    // Unfollowing (or only requesting) a private profile hides its posts again
    if (!nowFollowing && !isOwnProfile) {
      setCanViewPosts(false);
      setUserPosts([]);
    }
    setFollowStats(prev => ({
      ...prev,
      followers_count: newFollowerCount
    }));
  };

  const closeProfileEditor = useCallback(() => setEditingProfile(false), []);
  const closeSecurity = useCallback(() => setSecurityOpen(false), []);

  // Show the saved profile everywhere: here, on the user's posts and in the feed
  const handleProfileSaved = (savedUser) => {
    setProfileUser((prev) => ({ ...prev, ...savedUser }));
    setUserPosts((prev) => prev.map((p) => ({ ...p, user: { ...p.user, ...savedUser } })));
    updateUser(savedUser);
    queryClient.invalidateQueries({ queryKey: ['posts'] });
    setEditingProfile(false);
    // The old address stops working when the username changes
    if (username && username !== savedUser.username) navigate('/profile', { replace: true });
  };

  // Modal control functions
  const openFollowersModal = () => {
    if (profileUser?.id) {
      setFollowModal({ isOpen: true, type: 'followers', userId: profileUser.id });
    }
  };

  const openFollowingModal = () => {
    if (profileUser?.id) {
      setFollowModal({ isOpen: true, type: 'followings', userId: profileUser.id });
    }
  };

  const closeFollowModal = () => {
    setFollowModal({ isOpen: false, type: 'followers', userId: null });
  };

  // Fetch user profile data
  const fetchUserProfile = useCallback(async (targetUsername, signal) => {
    const response = await api.get(`/users/${targetUsername}/profile`, { signal });
    setProfileUser(response.data.user);
    setIsFollowing(Boolean(response.data.is_following));
    setFollowStatus(response.data.follow_status || (response.data.is_following ? 'accepted' : 'none'));
    setCanViewPosts(response.data.can_view_posts !== false);
    return response.data.user;
  }, []);

  // Fetch user's posts using dedicated endpoint
  const fetchUserPosts = useCallback(async (targetUsername, signal) => {
    try {
      const response = await api.get(`/users/${targetUsername}/posts`, { signal });
      setUserPosts(response.data);
    } catch (error) {
      if (axios.isCancel(error)) return;
      setUserPosts([]);
      // 403 = private profile the viewer isn't an accepted follower of
      if (error.response?.status === 403) {
        setCanViewPosts(false);
        return;
      }
      console.error('Error fetching user posts:', error);
    }
  }, []);

  // Fetch profile data including posts and follow statistics
  // silent: refresh data in place (after a like/comment) instead of showing the loading screen
  // signal: lets the caller cancel the requests if the page changes or unmounts
  const fetchProfileData = useCallback(async ({ silent = false, signal } = {}) => {
    const targetUsername = username || currentUser?.username;
    if (!targetUsername) return;

    try {
      if (!silent) setLoading(true);
      setError('');

      // Profile and posts don't depend on each other, so load them together;
      // follow stats need the user's ID from the profile.
      const loadProfileAndStats = fetchUserProfile(targetUsername, signal)
        .then(userData => userData?.id && fetchFollowStats(userData.id, signal));

      await Promise.all([loadProfileAndStats, fetchUserPosts(targetUsername, signal)]);
    } catch (error) {
      if (axios.isCancel(error)) return;
      setError('Failed to load profile data');
      console.error('Error fetching profile:', error);
    }
    setLoading(false);
  }, [currentUser?.username, username, fetchUserProfile, fetchUserPosts, fetchFollowStats]);

  // Load when the viewed profile or the logged-in user changes. Depending on the
  // username (not the user object) avoids refetching when the same user is re-set.
  useEffect(() => {
    if (!currentUser?.username) return;

    const controller = new AbortController();
    fetchProfileData({ signal: controller.signal });
    return () => controller.abort();
  }, [currentUser?.username, fetchProfileData]);

  // Loading state UI
  if (loading) {
    return (
      <div className="container mx-auto p-4">
        <div className="flex justify-center items-center h-64">
          <div className="text-slate-300">Locating this star...</div>
        </div>
      </div>
    );
  }

  // Error state UI
  if (error) {
    return (
      <div className="container mx-auto p-4">
        <div className="bg-red-500/10 border border-red-500/40 text-red-300 px-4 py-3 rounded">
          {error}
        </div>
      </div>
    );
  }

  // Main profile UI
  return (
    <div className="container mx-auto px-3 py-4 sm:p-4">
      <div className="max-w-2xl mx-auto">
        
        {/* Profile Header Section */}
        <div className="glass rounded-2xl mb-6 overflow-hidden">
          {/* Cover picture, or the nebula banner when there is none */}
          {profileUser?.cover_url ? (
            <img src={profileUser.cover_url} alt="" className="block w-full aspect-[3/1] object-cover" />
          ) : (
            <div className="h-24 bg-gradient-to-r from-nebula-800 via-indigo-700 to-sky-700 relative">
              <div className="absolute inset-0 banner-stars" aria-hidden="true" />
            </div>
          )}
          <div className="relative p-4 sm:p-6 -mt-12 sm:-mt-14">
          <div className="flex items-start mb-4">
            <Avatar
              user={profileUser}
              className="w-16 h-16 sm:w-20 sm:h-20 text-2xl sm:text-3xl mr-4 sm:mr-6 ring-4 ring-space-800"
            />
            <div className="flex-1 min-w-0 pt-12 sm:pt-14">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h1 className="text-xl sm:text-2xl font-bold break-words">{profileUser?.name}</h1>
                  <p className="text-slate-300 break-all">@{profileUser?.username}</p>
                  {isOwnProfile && profileUser?.email && (
                    <p className="text-slate-400 mt-2 break-all text-sm">{profileUser.email}</p>
                  )}
                  {profileUser?.bio && (
                    <p className="text-slate-200 mt-3 break-words">{profileUser.bio}</p>
                  )}
                </div>
                {/* Follow Button - Only visible on other users' profiles */}
                {!isOwnProfile && profileUser?.id && (
                  <FollowButton 
                    userId={profileUser.id} 
                    initialFollowing={isFollowing}
                    initialRequested={followStatus === 'pending'}
                    onFollowChange={handleFollowChange}
                  />
                )}
              </div>
            </div>
          </div>
          
          {/* Profile Statistics */}
          <div className="flex gap-6 sm:gap-8 text-center mt-4">
            <div>
              <span className="block text-xl font-bold text-star-200">
                {postsLocked ? (profileUser?.posts_count ?? 0) : userPosts.length}
              </span>
              <span className="text-slate-300">Posts</span>
            </div>
            <div 
              className="cursor-pointer hover:text-nebula-300"
              onClick={openFollowersModal}
            >
              <span className="block text-xl font-bold text-star-200">{followStats.followers_count}</span>
              <span className="text-slate-300">Followers</span>
            </div>
            <div 
              className="cursor-pointer hover:text-nebula-300"
              onClick={openFollowingModal}
            >
              <span className="block text-xl font-bold text-star-200">{followStats.following_count}</span>
              <span className="text-slate-300">Following</span>
            </div>
          </div>

          {/* Edit Profile and security buttons - Only visible on own profile */}
          {isOwnProfile && (
            <div className="mt-4 flex flex-wrap gap-3">
              <button
                onClick={() => setEditingProfile(true)}
                className="btn-cosmic px-4 py-2 rounded-full"
              >
                Edit Profile
              </button>
              <button
                onClick={() => setSecurityOpen(true)}
                className="px-4 py-2 rounded-full border border-white/15 text-slate-200 hover:bg-white/5"
              >
                Password & security
              </button>
            </div>
          )}
          </div>
        </div>

        {/* User's Posts Section */}
        <div className="space-y-6">
          <h2 className="text-xl sm:text-2xl font-bold mb-4">
            {isOwnProfile ? 'Your Posts' : 'Posts'}
          </h2>
          
          {postsLocked ? (
            <div className="glass p-6 sm:p-8 rounded-2xl text-center">
              <Lock className="w-10 h-10 mx-auto text-slate-500 mb-3" aria-hidden="true" />
              <p className="text-slate-200 font-semibold">This profile is private</p>
              <p className="text-slate-400 text-sm mt-1 break-words">
                {followStatus === 'pending'
                  ? `Your follow request is waiting for @${profileUser?.username} to accept it.`
                  : `Follow @${profileUser?.username} and wait for them to accept to see their posts.`}
              </p>
            </div>
          ) : userPosts.length === 0 ? (
            <div className="glass p-6 rounded-2xl text-center">
              <p className="text-slate-300">
                {isOwnProfile ? 'You haven\'t posted anything yet.' : 'No posts yet.'}
              </p>
            </div>
          ) : (
            userPosts.map((post) => (
              <div key={post.id} className="glass p-4 sm:p-6 rounded-2xl">
                
                {/* Post Header with Clickable User Link */}
                <div className="flex items-center gap-2 mb-3 min-w-0">
                  <UserLink user={post.user} />
                  <p className="text-xs sm:text-sm text-slate-400 ml-1 sm:ml-3 truncate">
                    {new Date(post.created_at).toLocaleDateString()} at{' '}
                    {new Date(post.created_at).toLocaleTimeString()}
                  </p>
                  <PostOwnerActions
                    post={post}
                    onUpdated={(updated) =>
                      setUserPosts((prev) =>
                        prev.map((p) => (p.id === updated.id ? { ...p, ...updated } : p))
                      )
                    }
                    onDeleted={(postId) =>
                      setUserPosts((prev) => prev.filter((p) => p.id !== postId))
                    }
                  />
                </div>
                
                {/* Post Content */}
                {post.content && (
                  <p className="mb-4 text-slate-200 break-words whitespace-pre-wrap">{post.content}</p>
                )}
                
                <PostImages post={post} />
                
                {/* Post Engagement Statistics */}
                <div className="flex justify-between text-sm text-slate-400 mb-3 border-b border-white/10 pb-3">
                  <span>{post.likes_count || 0} likes</span>
                  <span>{post.comments_count || 0} comments</span>
                </div>
                
                {/* Post Action Buttons */}
                <div className="flex space-x-4 text-slate-400 text-sm">
                  <button 
                    onClick={() => handleLikePost(post.id)}
                    disabled={likingPosts[post.id]}
                    className={`hover:text-nebula-300 flex-1 py-2 ${
                      likingPosts[post.id] ? 'opacity-50' : ''
                    }`}
                  >
                    {likingPosts[post.id] ? 'Liking...' : 'Like'}
                  </button>
                  <button 
                    onClick={() => toggleComments(post.id)}
                    className="hover:text-sky-300 flex-1 py-2"
                  >
                    Comment
                  </button>
                  <button className="hover:text-slate-100 flex-1 py-2">
                    Share
                  </button>
                </div>

                {/* Comment Section (Conditionally Rendered) */}
                <CommentSection 
                  postId={post.id}
                  isOpen={openCommentSections[post.id] || false}
                  onCommentAdded={() => fetchProfileData({ silent: true })}
                />
              </div>
            ))
          )}
        </div>
      </div>

      {editingProfile && profileUser && (
        <EditProfileModal user={profileUser} onClose={closeProfileEditor} onSaved={handleProfileSaved} />
      )}

      {securityOpen && isOwnProfile && <SecurityModal onClose={closeSecurity} />}

      {/* Follow Modal Popup */}
      <FollowModal
        isOpen={followModal.isOpen}
        type={followModal.type}
        userId={followModal.userId}
        onClose={closeFollowModal}
      />
    </div>
  );
};

export default Profile;