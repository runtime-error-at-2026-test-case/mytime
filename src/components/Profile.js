import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useParams } from 'react-router-dom';
import api from '../services/api';
import CommentSection from './CommentSection';
import FollowButton from './FollowButton';
import FollowModal from './FollowModal';
import UserLink from './UserLink';
import { Grid, Heart, MessageCircle, Bookmark, Settings, MapPin, Link as LinkIcon, Calendar } from 'lucide-react';
import { cn } from '../lib/utils';

const Profile = () => {
  const { user: currentUser } = useAuth();
  const { username } = useParams();
  
  const [profileUser, setProfileUser] = useState(null);
  const [userPosts, setUserPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openCommentSections, setOpenCommentSections] = useState({});
  const [likingPosts, setLikingPosts] = useState({});
  const [likedPosts, setLikedPosts] = useState({});
  const [savedPosts, setSavedPosts] = useState({});
  const [followStats, setFollowStats] = useState({
    followers_count: 0,
    following_count: 0
  });
  const [followModal, setFollowModal] = useState({
    isOpen: false,
    type: 'followers',
    userId: null
  });
  const [activeTab, setActiveTab] = useState('posts');

  const isOwnProfile = !username || username === currentUser?.username;

  const fetchFollowStats = useCallback(async (username) => {
    if (!username) return;
    
    try {
      const [followersResponse, followingResponse] = await Promise.all([
        api.get(`/users/${username}/followers`),
        api.get(`/users/${username}/followings`)
      ]);
      
      setFollowStats({
        followers_count: followersResponse.data.count,
        following_count: followingResponse.data.count
      });
    } catch (error) {
      console.error('Error fetching follow stats:', error);
    }
  }, []);

  const toggleComments = (postId) => {
    setOpenCommentSections(prev => ({
      ...prev,
      [postId]: !prev[postId]
    }));
  };

  const handleLikePost = async (postId) => {
    if (!currentUser) return;
    
    setLikingPosts(prev => ({ ...prev, [postId]: true }));
    
    try {
      await api.post(`/posts/${postId}/like`);
      setLikedPosts(prev => ({
        ...prev,
        [postId]: !prev[postId]
      }));
      fetchProfileData();
    } catch (error) {
      console.error('Error liking post:', error);
    } finally {
      setLikingPosts(prev => ({ ...prev, [postId]: false }));
    }
  };

  const handleSavePost = (postId) => {
    setSavedPosts(prev => ({
      ...prev,
      [postId]: !prev[postId]
    }));
  };

  const handleFollowChange = (isFollowing, newFollowerCount) => {
    setFollowStats(prev => ({
      ...prev,
      followers_count: newFollowerCount
    }));
  };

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

  const fetchUserProfile = useCallback(async (targetUsername) => {
    try {
      const response = await api.get(`/users/${targetUsername}/profile`);
      setProfileUser(response.data.user);
      return response.data.user;
    } catch (error) {
      console.error('Error fetching user profile:', error);
      throw error;
    }
  }, []);

  const fetchUserPosts = useCallback(async (targetUsername) => {
    try {
      const response = await api.get(`/users/${targetUsername}/posts`);
      setUserPosts(response.data);
    } catch (error) {
      console.error('Error fetching user posts:', error);
      setUserPosts([]);
    }
  }, []);

  const fetchProfileData = useCallback(async () => {
    try {
      setLoading(true);
      const targetUsername = username || currentUser?.username;
      
      if (!targetUsername) return;
      
      const userData = await fetchUserProfile(targetUsername);
      await fetchUserPosts(targetUsername);
      
      if (userData.username) {
        await fetchFollowStats(userData.username);
      }
      
    } catch (error) {
      setError('Failed to load profile data');
      console.error('Error fetching profile:', error);
    } finally {
      setLoading(false);
    }
  }, [currentUser, username, fetchUserProfile, fetchUserPosts, fetchFollowStats]);

  useEffect(() => {
    if (currentUser) {
      fetchProfileData();
    }
  }, [currentUser, fetchProfileData]);

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto p-4">
        <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg">
          {error}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto py-6 px-4">
      {/* Profile Header */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-6">
        <div className="p-6">
          <div className="flex flex-col md:flex-row items-center md:items-start gap-6">
            {/* Profile Picture */}
            <div className="relative">
              <div className="w-32 h-32 md:w-40 md:h-40 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white text-4xl md:text-5xl font-bold shadow-lg">
                {profileUser?.name?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              {isOwnProfile && (
                <button className="absolute bottom-0 right-0 bg-blue-500 text-white p-2 rounded-full hover:bg-blue-600 transition-colors shadow-md">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </button>
              )}
            </div>

            {/* Profile Info */}
            <div className="flex-1 text-center md:text-left">
              <div className="flex flex-col md:flex-row items-center gap-4 mb-4">
                <h1 className="text-2xl font-bold text-gray-900">{profileUser?.username}</h1>
                {isOwnProfile ? (
                  <button className="px-4 py-1.5 border border-gray-300 rounded-lg font-medium hover:bg-gray-50 transition-colors">
                    Edit Profile
                  </button>
                ) : (
                  <FollowButton 
                    userId={profileUser?.id} 
                    onFollowChange={handleFollowChange}
                  />
                )}
                <button className="p-2 hover:bg-gray-100 rounded-full transition-colors">
                  <Settings className="w-5 h-5 text-gray-600" />
                </button>
              </div>

              {/* Stats */}
              <div className="flex justify-center md:justify-start gap-8 mb-4">
                <div className="text-center">
                  <span className="block font-bold text-gray-900">{userPosts.length}</span>
                  <span className="text-gray-600 text-sm">posts</span>
                </div>
                <div 
                  className="text-center cursor-pointer hover:text-gray-600 transition-colors"
                  onClick={openFollowersModal}
                >
                  <span className="block font-bold text-gray-900">{followStats.followers_count}</span>
                  <span className="text-gray-600 text-sm">followers</span>
                </div>
                <div 
                  className="text-center cursor-pointer hover:text-gray-600 transition-colors"
                  onClick={openFollowingModal}
                >
                  <span className="block font-bold text-gray-900">{followStats.following_count}</span>
                  <span className="text-gray-600 text-sm">following</span>
                </div>
              </div>

              {/* Bio */}
              <div className="text-left">
                <h2 className="font-semibold text-gray-900">{profileUser?.name}</h2>
                {profileUser?.bio && (
                  <p className="text-gray-700 mt-1 whitespace-pre-wrap">{profileUser.bio}</p>
                )}
                <div className="flex flex-wrap gap-2 mt-2 text-gray-600 text-sm">
                  {profileUser?.location && (
                    <span className="flex items-center gap-1">
                      <MapPin className="w-4 h-4" />
                      {profileUser.location}
                    </span>
                  )}
                  {profileUser?.website && (
                    <a 
                      href={profileUser.website} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="flex items-center gap-1 text-blue-600 hover:underline"
                    >
                      <LinkIcon className="w-4 h-4" />
                      {profileUser.website}
                    </a>
                  )}
                  <span className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    Joined {new Date(profileUser?.created_at || Date.now()).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="border-t border-gray-200">
          <div className="flex justify-center">
            <button
              onClick={() => setActiveTab('posts')}
              className={cn(
                "flex items-center gap-2 px-12 py-4 font-medium text-sm transition-colors border-t-2",
                activeTab === 'posts' 
                  ? "border-black text-black" 
                  : "border-transparent text-gray-400 hover:text-gray-600"
              )}
            >
              <Grid className="w-4 h-4" />
              POSTS
            </button>
            <button
              onClick={() => setActiveTab('saved')}
              className={cn(
                "flex items-center gap-2 px-12 py-4 font-medium text-sm transition-colors border-t-2",
                activeTab === 'saved' 
                  ? "border-black text-black" 
                  : "border-transparent text-gray-400 hover:text-gray-600"
              )}
            >
              <Bookmark className="w-4 h-4" />
              SAVED
            </button>
          </div>
        </div>
      </div>

      {/* Posts Grid */}
      {activeTab === 'posts' && (
        <div className="grid grid-cols-3 gap-1 md:gap-6">
          {userPosts.length === 0 ? (
            <div className="col-span-3 bg-white rounded-xl shadow-sm border border-gray-200 p-8 text-center">
              <Grid className="w-16 h-16 mx-auto text-gray-300 mb-4" />
              <p className="text-gray-600">No posts yet</p>
            </div>
          ) : (
            userPosts.map((post) => (
              <div key={post.id} className="relative aspect-square bg-gray-100 group cursor-pointer overflow-hidden rounded-lg">
                {post.image_url ? (
                  <img
                    src={post.image_url}
                    alt="Post"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-purple-100 to-pink-100">
                    <p className="text-gray-600 text-sm p-4 text-center">{post.content?.substring(0, 100)}...</p>
                  </div>
                )}
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-6 text-white">
                  <div className="flex items-center gap-2">
                    <Heart className="w-5 h-5" />
                    <span className="font-semibold">{post.likes_count || 0}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <MessageCircle className="w-5 h-5" />
                    <span className="font-semibold">{post.comments_count || 0}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Saved Posts */}
      {activeTab === 'saved' && (
        <div className="grid grid-cols-3 gap-1 md:gap-6">
          <div className="col-span-3 bg-white rounded-xl shadow-sm border border-gray-200 p-8 text-center">
            <Bookmark className="w-16 h-16 mx-auto text-gray-300 mb-4" />
            <p className="text-gray-600">No saved posts yet</p>
          </div>
        </div>
      )}

      {/* Follow Modal */}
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