// components/Feed.js
import React, { useState } from 'react';
import { useInfiniteQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import api from '../services/api';
import CommentSection from './CommentSection';
import UserLink from './UserLink';
import ImageUpload from './ImageUpload';
import PostOwnerActions from './PostOwnerActions';

// Laravel validation errors come back as { message, errors: { field: [msg] } }
const getErrorMessage = (error, fallback) => {
  const data = error.response?.data;
  const firstFieldError = data?.errors && Object.values(data.errors)[0]?.[0];
  return firstFieldError || data?.message || error.message || fallback;
};

// Skeleton Loader Component
const PostSkeleton = () => {
  return (
    <div className="bg-white p-6 rounded-lg shadow-md mb-4 animate-pulse">
      {/* User info skeleton */}
      <div className="flex items-center mb-3">
        <div className="w-10 h-10 bg-gray-300 rounded-full"></div>
        <div className="ml-3">
          <div className="h-4 bg-gray-300 rounded w-24 mb-2"></div>
          <div className="h-3 bg-gray-300 rounded w-16"></div>
        </div>
      </div>
      
      {/* Content skeleton */}
      <div className="mb-4">
        <div className="h-4 bg-gray-300 rounded w-full mb-2"></div>
        <div className="h-4 bg-gray-300 rounded w-3/4"></div>
      </div>
      
      {/* Image skeleton (optional) */}
      <div className="mb-4">
        <div className="w-full h-48 bg-gray-300 rounded-lg"></div>
      </div>
      
      {/* Stats skeleton */}
      <div className="flex justify-between text-sm text-gray-500 mb-3 border-b pb-3">
        <div className="h-4 bg-gray-300 rounded w-16"></div>
        <div className="h-4 bg-gray-300 rounded w-20"></div>
      </div>
      
      {/* Action buttons skeleton */}
      <div className="flex space-x-4 text-gray-500 text-sm">
        <div className="h-6 bg-gray-300 rounded flex-1"></div>
        <div className="h-6 bg-gray-300 rounded flex-1"></div>
        <div className="h-6 bg-gray-300 rounded flex-1"></div>
      </div>
    </div>
  );
};

// Animated Post Component
const AnimatedPost = ({ children, postId }) => {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <div
      className={`bg-white p-6 rounded-lg shadow-md mb-4 transition-all duration-500 transform ${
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
      const response = await api.get('/posts', { params: { page: pageParam } });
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
      <div className="container mx-auto p-4">
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded">
          Failed to load posts: {fetchError.message}
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4">
      <h1 className="text-3xl font-bold mb-6 text-center">Your Feed</h1>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      <div className="max-w-2xl mx-auto">
        {/* Create Post Form */}
        <div className="bg-white p-6 rounded-lg shadow-md mb-6">
          <h3 className="text-lg font-semibold mb-4">Create a new post</h3>
          <form onSubmit={handleCreatePost}>
            <textarea 
              placeholder="What's on your mind?"
              className="w-full p-3 border border-gray-300 rounded mb-3 resize-none"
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

            <div className="flex justify-between items-center mt-4">
              <span className="text-sm text-gray-500">
                {newPost.length}/500 characters
              </span>
              
              <button 
                type="submit"
                className="bg-blue-600 text-white px-6 py-2 rounded hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed transition-colors"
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
          <div className="bg-white p-6 rounded-lg shadow-md text-center">
            <p className="text-gray-600">No posts yet. Be the first to share something!</p>
          </div>
        ) : (
          posts.map((post) => (
            <AnimatedPost key={post.id} postId={post.id}>
              {/* Post Header */}
              <div className="flex items-center mb-3">
                <UserLink user={post.user} />
                <p className="text-sm text-gray-500 ml-3">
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
                <p className="mb-4 text-gray-800">{post.content}</p>
              )}
              
              {/* Post Image */}
              {post.image_url && (
                <div className="mb-4">
                  <img
                    src={post.image_url}
                    alt="Post content"
                    className="w-full h-auto rounded-lg max-h-96 object-contain border"
                    onError={(e) => {
                      e.target.style.display = 'none';
                    }}
                  />
                </div>
              )}
              
              {/* Post Engagement Stats */}
              <div className="flex justify-between text-sm text-gray-500 mb-3 border-b pb-3">
                <span>{post.likes_count || 0} likes</span>
                <span>{post.comments_count || 0} comments</span>
              </div>
              
              {/* Post Action Buttons */}
              <div className="flex space-x-4 text-gray-500 text-sm">
                <button 
                  onClick={() => handleLikePost(post.id)}
                  disabled={likePostMutation.isPending && likePostMutation.variables === post.id}
                  className={`hover:text-blue-600 flex-1 py-2 transition-colors disabled:opacity-50 ${
                    post.is_liked ? 'text-blue-600 font-semibold' : ''
                  }`}
                >
                  {post.is_liked ? 'Liked' : 'Like'}
                </button>
                <button 
                  onClick={() => toggleComments(post.id)}
                  className="hover:text-green-600 flex-1 py-2 transition-colors"
                >
                  Comment
                </button>
                <button className="hover:text-gray-700 flex-1 py-2 transition-colors">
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
              className="bg-white border border-gray-300 px-6 py-2 rounded hover:bg-gray-50 disabled:opacity-50"
            >
              {isFetchingNextPage ? 'Loading...' : 'Load more posts'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default Feed;