// components/Feed.js
import React, { useState } from 'react';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import CommentSection from './CommentSection';
import UserLink from './UserLink';
import ImageUpload from './ImageUpload';
import PostOwnerActions from './PostOwnerActions';
import { Link } from 'react-router-dom';

// Laravel validation errors come back as { message, errors: { field: [msg] } }
const getErrorMessage = (error, fallback) => {
  const data = error.response?.data;
  const firstFieldError = data?.errors && Object.values(data.errors)[0]?.[0];
  return firstFieldError || data?.message || error.message || fallback;
};

// Skeleton Loader Component
const PostSkeleton = () => {
  return (
    <div className="glass p-4 sm:p-6 rounded-2xl mb-4 animate-pulse">
      {/* User info skeleton */}
      <div className="flex items-center mb-3">
        <div className="w-10 h-10 bg-space-600 rounded-full"></div>
        <div className="ml-3">
          <div className="h-4 bg-space-600 rounded w-24 mb-2"></div>
          <div className="h-3 bg-space-600 rounded w-16"></div>
        </div>
      </div>
      
      {/* Content skeleton */}
      <div className="mb-4">
        <div className="h-4 bg-space-600 rounded w-full mb-2"></div>
        <div className="h-4 bg-space-600 rounded w-3/4"></div>
      </div>
      
      {/* Image skeleton (optional) */}
      <div className="mb-4">
        <div className="w-full h-48 bg-space-600 rounded-lg"></div>
      </div>
      
      {/* Stats skeleton */}
      <div className="flex justify-between text-sm text-slate-400 mb-3 border-b border-white/10 pb-3">
        <div className="h-4 bg-space-600 rounded w-16"></div>
        <div className="h-4 bg-space-600 rounded w-20"></div>
      </div>
      
      {/* Action buttons skeleton */}
      <div className="flex space-x-4 text-slate-400 text-sm">
        <div className="h-6 bg-space-600 rounded flex-1"></div>
        <div className="h-6 bg-space-600 rounded flex-1"></div>
        <div className="h-6 bg-space-600 rounded flex-1"></div>
      </div>
    </div>
  );
};

// Animated Post Component
const AnimatedPost = ({ children, postId }) => {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <div
      className={`glass p-4 sm:p-6 rounded-2xl mb-4 transition-all duration-500 transform ${
        isVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
      }`}
      style={{ animationDelay: `${postId % 5 * 100}ms` }}
      ref={(el) => {
        if (el && !isVisible) {
          const observer = new IntersectionObserver(
            ([entry]) => {
              if (entry.isIntersecting) {
                setIsVisible(true);
                observer.disconnect();
              }
            },
            { threshold: 0.1 }
          );
          observer.observe(el);
        }
      }}
    >
      {children}
    </div>
  );
};

const Feed = () => {
  const queryClient = useQueryClient();
  const [newPost, setNewPost] = useState('');
  const [selectedImage, setSelectedImage] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [openCommentSections, setOpenCommentSections] = useState({});

  // Fetch posts page by page (the API paginates 15 per page)
  const {
    data,
    isLoading,
    error: fetchError,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteQuery({
    queryKey: ['posts'],
    queryFn: async ({ pageParam }) => {
      // Own posts plus posts from people the user follows
      const response = await api.get('/feed', { params: { page: pageParam } });
      return response.data;
    },
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.current_page < lastPage.last_page ? lastPage.current_page + 1 : undefined,
  });
  const posts = data?.pages.flatMap((page) => page.data) ?? [];

  // Create post mutation (uses FormData for image upload)
  const createPostMutation = useMutation({
    mutationFn: async (formData) => {
      const response = await api.post('/posts', formData);
      return response.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['posts'] });
      setNewPost('');
      setSelectedImage(null);
      setError('');
      setUploading(false);
    },
    onError: (error) => {
      console.error('❌ Error in create post:', error);
      setError(getErrorMessage(error, 'Failed to create post'));
      setUploading(false);
    },
  });

  // Create a new post with image (SINGLE API CALL)
  const handleCreatePost = async (e) => {
    e.preventDefault();
    console.log('🔄 Create post started');

    // Validation
    if (!newPost.trim() && !selectedImage) {
      setError('Please write something or select an image');
      return;
    }

    setUploading(true);
    setError('');

    try {
      const formData = new FormData();
      
      // Add content if provided
      if (newPost.trim()) {
        formData.append('content', newPost.trim());
      }
      
      // Add image file directly (not URL)
      if (selectedImage) {
        formData.append('image', selectedImage);
        console.log('📤 Adding image file to FormData:', selectedImage.name);
      }

      console.log('📤 Creating post with FormData');
      
      // Use the mutation to create the post (single API call)
      createPostMutation.mutate(formData);

    } catch (error) {
      console.error('❌ Error in create post:', error);
      const errorMessage = error.response?.data?.message || error.message || 'Failed to create post';
      setError(errorMessage);
      setUploading(false);
    }
  };

  const handleImageSelect = (file) => {
    console.log('🖼️ Image selected:', file.name, file.type, file.size);
    setSelectedImage(file);
    setError('');
  };

  const handleRemoveImage = () => {
    console.log('🗑️ Image removed');
    setSelectedImage(null);
  };

  // Toggle comment section for a post
  const toggleComments = (postId) => {
    setOpenCommentSections(prev => ({
      ...prev,
      [postId]: !prev[postId]
    }));
  };

  // Refresh posts after a new comment is added
  const handleCommentAdded = () => {
    queryClient.invalidateQueries({ queryKey: ['posts'] });
  };

  // Like a post mutation
  const likePostMutation = useMutation({
    mutationFn: (postId) => api.post(`/posts/${postId}/like`).then((res) => ({ postId, ...res.data })),
    onSuccess: ({ postId, liked, like_count }) => {
      // Update just this post in the cache instead of refetching every page
      queryClient.setQueryData(['posts'], (old) =>
        old && {
          ...old,
          pages: old.pages.map((page) => ({
            ...page,
            data: page.data.map((p) =>
              p.id === postId ? { ...p, is_liked: liked, likes_count: like_count } : p
            ),
          })),
        }
      );
    },
    onError: (error) => {
      console.error('Error liking post:', error);
    },
  });

  // Apply a change to every cached page of the feed
  const updateCachedPosts = (transform) => {
    queryClient.setQueryData(['posts'], (old) =>
      old && { ...old, pages: old.pages.map((page) => ({ ...page, data: transform(page.data) })) }
    );
  };

  const handlePostUpdated = (updatedPost) => {
    updateCachedPosts((list) =>
      list.map((p) => (p.id === updatedPost.id ? { ...p, ...updatedPost } : p))
    );
  };

  const handlePostDeleted = (postId) => {
    updateCachedPosts((list) => list.filter((p) => p.id !== postId));
    // Refetch so pagination offsets stay correct
    queryClient.invalidateQueries({ queryKey: ['posts'] });
  };

  const handleLikePost = (postId) => {
    if (likePostMutation.isPending) return; // ignore double clicks
    likePostMutation.mutate(postId);
  };

  if (fetchError) {
    return (
      <div className="container mx-auto px-3 py-4 sm:p-4">
        <div className="bg-red-500/10 border border-red-500/40 text-red-300 px-4 py-3 rounded">
          Failed to load posts: {fetchError.message}
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-3 py-4 sm:p-4">
      <div className="text-center my-6 sm:my-8">
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-[0.2em] sm:tracking-[0.25em] text-gradient">MISSION LOG</h1>
        <p className="text-slate-400 text-sm mt-2">Transmissions from across your galaxy</p>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/40 text-red-300 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      <div className="max-w-2xl mx-auto">
        {/* Create Post Form */}
        <div className="glass p-4 sm:p-6 rounded-2xl mb-6">
          <h3 className="text-lg font-semibold mb-4">Send a transmission</h3>
          <form onSubmit={handleCreatePost}>
            <textarea 
              placeholder="What did you see in the sky tonight?"
              className="w-full p-3 border border-white/15 rounded-xl mb-3 resize-none"
              rows="3"
              maxLength={500}
              value={newPost}
              onChange={(e) => setNewPost(e.target.value)}
              disabled={uploading}
            />
            
            {/* Image Upload Component */}
            <ImageUpload
              onImageSelect={handleImageSelect}
              selectedImage={selectedImage}
              onRemoveImage={handleRemoveImage}
            />

            <div className="flex justify-between items-center gap-3 mt-4">
              <span className="text-xs sm:text-sm text-slate-400">
                {newPost.length}/500 characters
              </span>
              
              <button 
                type="submit"
                className="btn-cosmic px-6 py-2 rounded-full transition-colors"
                disabled={(!newPost.trim() && !selectedImage) || uploading}
              >
                {uploading ? (
                  <span className="flex items-center">
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Posting...
                  </span>
                ) : (
                  'Post'
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Posts List with Skeleton Loaders */}
        {isLoading ? (
          <>
            <PostSkeleton />
            <PostSkeleton />
            <PostSkeleton />
          </>
        ) : posts.length === 0 ? (
          <div className="glass p-6 rounded-2xl text-center">
            <p className="text-slate-300">Your feed is quiet. Send your first transmission above.</p>
            <p className="text-slate-400 text-sm mt-2">
              Posts from people you follow show up here.{' '}
              <Link to="/users" className="text-nebula-300 hover:underline">Find people to follow</Link>
            </p>
          </div>
        ) : (
          posts.map((post) => (
            <AnimatedPost key={post.id} postId={post.id}>
              {/* Post Header */}
              <div className="flex items-center gap-2 mb-3 min-w-0">
                <UserLink user={post.user} />
                <p className="text-xs sm:text-sm text-slate-400 ml-1 sm:ml-3 whitespace-nowrap">
                  {new Date(post.created_at).toLocaleDateString()}
                </p>
                <PostOwnerActions
                  post={post}
                  onUpdated={handlePostUpdated}
                  onDeleted={handlePostDeleted}
                />
              </div>
              
              {/* Post Content */}
              {post.content && (
                <p className="mb-4 text-slate-200 break-words whitespace-pre-wrap">{post.content}</p>
              )}
              
              {/* Post Image */}
              {post.image_url && (
                <div className="mb-4">
                  <img
                    src={post.image_url}
                    alt="Post content"
                    className="w-full h-auto rounded-lg max-h-96 object-contain border border-white/10"
                    onError={(e) => {
                      e.target.style.display = 'none';
                    }}
                  />
                </div>
              )}
              
              {/* Post Engagement Stats */}
              <div className="flex justify-between text-sm text-slate-400 mb-3 border-b border-white/10 pb-3">
                <span>{post.likes_count || 0} likes</span>
                <span>{post.comments_count || 0} comments</span>
              </div>
              
              {/* Post Action Buttons */}
              <div className="flex space-x-4 text-slate-400 text-sm">
                <button 
                  onClick={() => handleLikePost(post.id)}
                  disabled={likePostMutation.isPending && likePostMutation.variables === post.id}
                  className={`hover:text-nebula-300 flex-1 py-2 transition-colors disabled:opacity-50 ${
                    post.is_liked ? 'text-nebula-300 font-semibold' : ''
                  }`}
                >
                  {post.is_liked ? 'Liked' : 'Like'}
                </button>
                <button 
                  onClick={() => toggleComments(post.id)}
                  className="hover:text-sky-300 flex-1 py-2 transition-colors"
                >
                  Comment
                </button>
                <button className="hover:text-slate-100 flex-1 py-2 transition-colors">
                  Share
                </button>
              </div>

              {/* Comment Section */}
              <CommentSection 
                postId={post.id}
                isOpen={openCommentSections[post.id] || false}
                onCommentAdded={handleCommentAdded}
              />
            </AnimatedPost>
          ))
        )}

        {hasNextPage && (
          <div className="text-center my-6">
            <button
              onClick={() => fetchNextPage()}
              disabled={isFetchingNextPage}
              className="glass px-6 py-2 rounded-full text-nebula-200 hover:bg-white/5 disabled:opacity-50"
            >
              {isFetchingNextPage ? 'Loading...' : 'Explore further'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Feed;