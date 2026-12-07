// components/EditPostModal.js
import { useState, useEffect } from 'react';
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

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
      onClick={onClose} // Close when clicking outside
    >
      <div 
        className="bg-white p-6 rounded-lg w-full max-w-md"
        onClick={(e) => e.stopPropagation()} // Prevent closing when clicking inside
      >
        <h2 className="text-xl font-bold mb-4">Edit Post</h2>
        
        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="w-full p-3 border border-gray-300 rounded mb-4 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            rows="4"
            maxLength={500}
            placeholder="Edit your post..."
            autoFocus // Focus the textarea when modal opens
          />
          
          <div className="flex justify-end space-x-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-600 hover:text-gray-800 transition-colors"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || unchanged || (!canBeEmpty && !content.trim())}
              className="bg-blue-600 text-white px-4 py-2 rounded hover:bg-blue-700 disabled:bg-blue-400 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? 'Updating...' : 'Update'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default EditPostModal;