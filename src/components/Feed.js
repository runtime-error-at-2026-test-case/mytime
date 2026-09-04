// components/Feed.js
import React, { useState, useEffect } from 'react';
import api from '../services/api';
import CommentSection from './CommentSection';
import UserLink from './UserLink';
import ImageUpload from './ImageUpload';
import { Heart, MessageCircle, Share2, Bookmark, MoreHorizontal, Send } from 'lucide-react';
import { cn } from '../lib/utils';

const Feed = () => {
  const [posts, setPosts] = useState([]);
  const [newPost, setNewPost] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [openCommentSections, setOpenCommentSections] = useState({});
  const [likedPosts, setLikedPosts] = useState({});
  const [savedPosts, setSavedPosts] = useState({});

  // Fetch posts from API
  const fetchPosts = async () => {
    try {
      const response = await api.get('/posts');
      setPosts(response.data.data || response.data);
    } catch (error) {
      setError('Failed to load posts');
      console.error('Error fetching posts:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
  }, []);

  // Create a new post with image
  const handleCreatePost = async (e) => {
    e.preventDefault();

    if (!newPost.trim() && !selectedImage) {
      setError('Please write something or select an image');
      return;
    }

    setUploading(true);
    setError('');

    try {
      const formData = new FormData();
      
      if (newPost.trim()) {
        formData.append('content', newPost.trim());
      }
      
      if (selectedImage) {
        formData.append('image', selectedImage);
      }

      const response = await api.post('/posts', formData, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      setPosts([response.data, ...posts]);
      setNewPost('');
      setSelectedImage(null);

    } catch (error) {
      console.error('Error in create post:', error);
      
      if (error.response?.status === 422) {
        const validationErrors = error.response.data.errors;
        let errorMessage = 'Validation failed: ';
        
        if (validationErrors) {
          Object.values(validationErrors).forEach(messages => {
            errorMessage += Array.isArray(messages) ? messages.join(', ') : messages;
          });
        } else {
          errorMessage = error.response.data.message || 'Validation failed';
        }
        
        setError(errorMessage);
      } else {
        const errorMessage = error.response?.data?.message || error.message || 'Failed to create post';
        setError(errorMessage);
      }
    } finally {
      setUploading(false);
    }
  };

  const handleImageSelect = (file) => {
    setSelectedImage(file);
    setError('');
  };

  const handleRemoveImage = () => {
    setSelectedImage(null);
  };

  const toggleComments = (postId) => {
    setOpenCommentSections(prev => ({
      ...prev,
      [postId]: !prev[postId]
    }));
  };

  const handleCommentAdded = () => {
    fetchPosts();
  };

  const handleLikePost = async (postId) => {
    try {
      await api.post(`/posts/${postId}/like`);
      setLikedPosts(prev => ({
        ...prev,
        [postId]: !prev[postId]
      }));
      fetchPosts();
    } catch (error) {
      console.error('Error liking post:', error);
    }
  };

  const handleSavePost = (postId) => {
    setSavedPosts(prev => ({
      ...prev,
      [postId]: !prev[postId]
    }));
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600"></div>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto py-6 px-4">
      {/* Create Post Form */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 mb-6 p-4">
        <div className="flex items-center space-x-3 mb-4">
          <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white font-semibold">
            U
          </div>
          <textarea 
            placeholder="What's on your mind?"
            className="flex-1 p-3 bg-gray-50 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all"
            rows="2"
            value={newPost}
            onChange={(e) => setNewPost(e.target.value)}
            disabled={uploading}
          />
        </div>
        
        {selectedImage && (
          <div className="mb-4 relative">
            <img
              src={URL.createObjectURL(selectedImage)}
              alt="Preview"
              className="w-full h-64 object-cover rounded-lg"
            />
            <button
              onClick={handleRemoveImage}
              className="absolute top-2 right-2 bg-black/50 text-white p-1 rounded-full hover:bg-black/70 transition-colors"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        )}

        <div className="flex items-center justify-between">
          <ImageUpload
            onImageSelect={handleImageSelect}
            selectedImage={selectedImage}
            onRemoveImage={handleRemoveImage}
          />
          
          <button 
            type="submit"
            onClick={handleCreatePost}
            className="bg-gradient-to-r from-purple-600 to-pink-500 text-white px-6 py-2 rounded-lg font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
            disabled={(!newPost.trim() && !selectedImage) || uploading}
          >
            {uploading ? 'Posting...' : 'Post'}
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-3 rounded-lg mb-4">
          {error}
        </div>
      )}

      {/* Posts List */}
      {posts.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 text-center">
          <div className="text-gray-400 mb-4">
            <svg className="w-16 h-16 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
            </svg>
          </div>
          <p className="text-gray-600">No posts yet. Be the first to share something!</p>
        </div>
      ) : (
        posts.map((post) => (
          <div key={post.id} className="bg-white rounded-xl shadow-sm border border-gray-200 mb-6 overflow-hidden">
            {/* Post Header */}
            <div className="flex items-center justify-between p-4 border-b border-gray-100">
              <div className="flex items-center space-x-3">
                <UserLink user={post.user} />
                <div>
                  <p className="font-semibold text-gray-900">{post.user?.name || 'Unknown User'}</p>
                  <p className="text-xs text-gray-500">
                    {new Date(post.created_at).toLocaleDateString()} at {new Date(post.created_at).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                  </p>
                </div>
              </div>
              <button className="text-gray-400 hover:text-gray-600 transition-colors">
                <MoreHorizontal className="w-5 h-5" />
              </button>
            </div>
            
            {/* Post Image */}
            {post.image_url && (
              <div className="bg-gray-100">
                <img
                  src={post.image_url}
                  alt="Post content"
                  className="w-full h-auto max-h-[600px] object-cover"
                  onError={(e) => {
                    e.target.style.display = 'none';
                  }}
                />
              </div>
            )}
            
            {/* Post Content */}
            {post.content && (
              <div className="p-4">
                <p className="text-gray-800 whitespace-pre-wrap">{post.content}</p>
              </div>
            )}
            
            {/* Post Actions */}
            <div className="px-4 pb-2">
              <div className="flex items-center justify-between py-3">
                <div className="flex items-center space-x-4">
                  <button 
                    onClick={() => handleLikePost(post.id)}
                    className={cn(
                      "flex items-center space-x-1 transition-colors",
                      likedPosts[post.id] ? "text-red-500" : "text-gray-600 hover:text-gray-900"
                    )}
                  >
                    <Heart className={cn("w-6 h-6", likedPosts[post.id] && "fill-current")} />
                    <span className="text-sm font-medium">{post.likes_count || 0}</span>
                  </button>
                  
                  <button 
                    onClick={() => toggleComments(post.id)}
                    className="flex items-center space-x-1 text-gray-600 hover:text-gray-900 transition-colors"
                  >
                    <MessageCircle className="w-6 h-6" />
                    <span className="text-sm font-medium">{post.comments_count || 0}</span>
                  </button>
                  
                  <button className="flex items-center space-x-1 text-gray-600 hover:text-gray-900 transition-colors">
                    <Send className="w-6 h-6" />
                  </button>
                </div>
                
                <button 
                  onClick={() => handleSavePost(post.id)}
                  className={cn(
                    "transition-colors",
                    savedPosts[post.id] ? "text-black" : "text-gray-600 hover:text-gray-900"
                  )}
                >
                  <Bookmark className={cn("w-6 h-6", savedPosts[post.id] && "fill-current")} />
                </button>
              </div>
              
              {/* Likes count */}
              <p className="text-sm font-semibold text-gray-900 mb-2">
                {post.likes_count || 0} likes
              </p>
              
              {/* Timestamp */}
              <p className="text-xs text-gray-400 uppercase">
                {new Date(post.created_at).toLocaleDateString()}
              </p>
            </div>

            {/* Comment Section */}
            <CommentSection 
              postId={post.id}
              isOpen={openCommentSections[post.id] || false}
              onCommentAdded={handleCommentAdded}
            />
          </div>
        ))
      )}
    </div>
  );
};

export default Feed;