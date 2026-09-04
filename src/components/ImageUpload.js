// components/ImageUpload.js
import React, { useRef } from 'react';
import { Image as ImageIcon, X } from 'lucide-react';

const ImageUpload = ({ onImageSelect, selectedImage, onRemoveImage }) => {
  const fileInputRef = useRef(null);

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (!file.type.startsWith('image/')) {
        alert('Please select a valid image file (JPEG, PNG, GIF, WEBP)');
        return;
      }
      
      if (file.size > 5 * 1024 * 1024) {
        alert('Image must be less than 5MB');
        return;
      }
      
      onImageSelect(file);
    }
  };

  const handleClick = () => {
    fileInputRef.current?.click();
  };

  return (
    <div>
      <input
        type="file"
        ref={fileInputRef}
        accept="image/jpeg,image/png,image/gif,image/webp"
        onChange={handleImageChange}
        className="hidden"
      />
      
      {!selectedImage ? (
        <button
          type="button"
          onClick={handleClick}
          className="flex items-center gap-2 text-gray-600 hover:text-purple-600 transition-colors"
        >
          <ImageIcon className="w-6 h-6" />
          <span className="font-medium">Add Photo</span>
        </button>
      ) : (
        <div className="relative inline-block">
          <img
            src={URL.createObjectURL(selectedImage)}
            alt="Preview"
            className="w-16 h-16 object-cover rounded-lg"
          />
          <button
            type="button"
            onClick={onRemoveImage}
            className="absolute -top-2 -right-2 bg-gray-900 text-white rounded-full p-1 w-5 h-5 flex items-center justify-center hover:bg-gray-700 transition-colors"
            aria-label="Remove image"
          >
            <X className="w-3 h-3" />
          </button>
        </div>
      )}
    </div>
  );
};

export default ImageUpload;