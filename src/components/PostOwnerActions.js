// components/PostOwnerActions.js
// Edit / Delete controls shown only on the logged-in user's own posts.
import React, { useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import EditPostModal from './EditPostModal';

const PostOwnerActions = ({ post, onUpdated, onDeleted }) => {
  const { user } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const closeModal = useCallback(() => setIsEditing(false), []);

  if (!user || user.id !== post.user_id) return null;

  const handleDelete = async () => {
    if (!window.confirm('Delete this post? This cannot be undone.')) return;

    setIsDeleting(true);
    try {
      await api.delete(`/posts/${post.id}`);
      onDeleted?.(post.id);
    } catch (error) {
      console.error('Error deleting post:', error);
      alert(error.response?.data?.message || 'Failed to delete post');
      setIsDeleting(false);
    }
  };

  return (
    <>
      <div className="ml-auto flex items-center space-x-3 text-xs text-slate-400">
        <button
          onClick={() => setIsEditing(true)}
          className="hover:text-nebula-300 font-medium"
          disabled={isDeleting}
        >
          Edit
        </button>
        <button
          onClick={handleDelete}
          className="hover:text-rose-400 font-medium disabled:opacity-50"
          disabled={isDeleting}
        >
          {isDeleting ? 'Deleting...' : 'Delete'}
        </button>
      </div>

      <EditPostModal
        post={post}
        isOpen={isEditing}
        onClose={closeModal}
        onUpdate={(updatedPost) => onUpdated?.(updatedPost)}
      />
    </>
  );
};

export default PostOwnerActions;
