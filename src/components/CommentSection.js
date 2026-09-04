import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import Comment from './Comment';
import { Send, MessageCircle } from 'lucide-react';

const CommentSection = ({ postId, isOpen, onCommentAdded }) => {
  const { user } = useAuth();
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [error, setError] = useState('');

  // Fetch comments function
  const fetchComments = useCallback(async () => {
    if (!postId) return;
    
    setFetching(true);
    try {
      const response = await api.get(`/posts/${postId}/comments`); // Changed to api
      // FIXED: Use response.data directly (backend already nests comments)
      setComments(response.data);
    } catch (error) {
      console.error('Error fetching comments:', error);
      setError('Failed to load comments');
    } finally {
      setFetching(false);
    }
  }, [postId]);

  // Fetch comments when the section is opened
  useEffect(() => {
    if (isOpen && postId) {
      fetchComments();
    }
  }, [isOpen, postId, fetchComments]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!newComment.trim() || !user) return;

    setLoading(true);
    setError('');

    try {
      const response = await api.post(`/posts/${postId}/comments`, { // Changed to api
        content: newComment
      });

      // Add the new comment to the list
      setComments([response.data, ...comments]);
      setNewComment(''); // Clear the input
      
      // Notify parent component (Feed) that a comment was added
      if (onCommentAdded) {
        onCommentAdded();
      }
    } catch (error) {
      setError('Failed to post comment');
      console.error('Error posting comment:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCommentAdded = () => {
    // Refresh comments when a reply is added or comment is deleted
    fetchComments();
  };

  if (!isOpen) return null;

  return (
    <div className="mt-4 pt-4 border-t border-gray-100">
      <div className="flex items-center gap-2 mb-4">
        <MessageCircle className="w-4 h-4 text-gray-500" />
        <h4 className="font-semibold text-gray-900">Comments</h4>
        <span className="text-gray-500 text-sm">({comments.length})</span>
      </div>
      
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-600 px-4 py-2 rounded-lg mb-3 text-sm">
          {error}
        </div>
      )}

      {/* Comment form for top-level comments */}
      {user ? (
        <form onSubmit={handleSubmit} className="mb-6">
          <div className="flex gap-3">
            <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center text-white text-sm font-semibold flex-shrink-0">
              {user.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
            <div className="flex-1">
              <textarea
                placeholder="Add a comment..."
                value={newComment}
                onChange={(e) => setNewComment(e.target.value)}
                className="w-full p-3 bg-gray-50 rounded-lg text-sm resize-none focus:outline-none focus:ring-2 focus:ring-purple-500 transition-all"
                rows="2"
                disabled={loading}
              />
              <div className="flex justify-end mt-2">
                <button
                  type="submit"
                  disabled={!newComment.trim() || loading}
                  className="bg-gradient-to-r from-purple-600 to-pink-500 text-white px-4 py-2 rounded-lg text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {loading ? (
                    'Posting...'
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      Post
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </form>
      ) : (
        <p className="text-gray-500 text-sm mb-4 text-center py-2">Please log in to comment.</p>
      )}

      {/* Comments list */}
      <div className="space-y-4">
        {fetching ? (
          <div className="flex justify-center py-4">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-purple-600"></div>
          </div>
        ) : comments.length === 0 ? (
          <p className="text-gray-500 text-sm text-center py-4">No comments yet. Be the first to comment!</p>
        ) : (
          comments
            .filter(comment => !comment.parent_id)
            .map((comment) => (
              <Comment 
                key={comment.id} 
                comment={comment} 
                postId={postId}
                onCommentAdded={handleCommentAdded}
                allComments={comments}
              />
            ))
        )}
      </div>
    </div>
  );
};

export default CommentSection;