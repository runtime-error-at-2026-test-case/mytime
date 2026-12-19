// components/EditPostModal.js
import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import api from '../services/api';

const EditPostModal = ({ post, isOpen, onClose, onUpdate }) => {
  const originalContent = post.content ?? '';
  const [content, setContent] = useState(originalContent);
  // Image posts may have their text removed entirely; text-only posts need some text
  const canBeEmpty = Boolean(post.image_url);
  const unchanged = content.trim() === originalContent.trim();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Reset form when post changes or modal opens/closes
  useEffect(() => {
    if (isOpen) {
      setContent(originalContent);
      setError('');
    }
  }, [isOpen, originalContent]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Don't submit if content hasn't changed
    if (unchanged) {
      onClose();
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await api.put(`/posts/${post.id}`, { content: content.trim() });
      onUpdate(response.data);
      onClose();
    } catch (error) {
      const data = error.response?.data;
      setError(
        (data?.errors && Object.values(data.errors)[0]?.[0]) ||
        data?.message ||
        'Failed to update post'
      );
    } finally {
      setLoading(false);
    }
  };

  // Close modal on Escape key
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape') onClose();
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      return () => document.removeEventListener('keydown', handleEscape);
    }
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Portal to <body>: blurred/transformed post cards would otherwise trap position:fixed
  return createPortal(
    <div 
      className="fixed inset-0 bg-space-950/80 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      onClick={onClose} // Close when clicking outside
    >
      <div 
        className="glass p-6 rounded-2xl w-full max-w-md"
        onClick={(e) => e.stopPropagation()} // Prevent closing when clicking inside
      >
        <h2 className="text-xl font-bold mb-4">Edit Post</h2>
        
        {error && (
          <div className="bg-red-500/10 border border-red-500/40 text-red-300 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full p-3 border border-white/15 rounded mb-4 focus:ring-2 focus:ring-nebula-500/50 focus:border-transparent"
            rows="4"
            maxLength={500}
            placeholder="Edit your post..."
            autoFocus // Focus the textarea when modal opens
          />
          
          <div className="flex justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-slate-300 hover:text-white transition-colors"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || unchanged || (!canBeEmpty && !content.trim())}
              className="btn-cosmic px-4 py-2 rounded-full transition-colors"
            >
              {loading ? 'Updating...' : 'Update'}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

export default EditPostModal;