import React from 'react';
import { Link } from 'react-router-dom';
import { cn } from '../lib/utils';

const UserLink = ({ user, showAvatar = true, showUsername = true, size = 'md' }) => {
  if (!user) return null;

  const sizeClasses = {
    sm: 'w-6 h-6 text-xs',
    md: 'w-8 h-8 text-sm',
    lg: 'w-10 h-10 text-base',
  };

  return (
    <Link 
      to={`/profile/${user.username}`}
      className="flex items-center space-x-2 hover:opacity-80 transition-opacity"
      onClick={(e) => e.stopPropagation()}
    >
      {showAvatar && (
        <div className={cn(
          "bg-gradient-to-br from-purple-500 to-pink-500 rounded-full flex items-center justify-center flex-shrink-0 text-white font-semibold",
          sizeClasses[size]
        )}>
          {user.name?.charAt(0)?.toUpperCase() || 'U'}
        </div>
      )}
      <div className="min-w-0">
        <div className="font-medium text-sm truncate text-gray-900">{user.name}</div>
        {showUsername && (
          <div className="text-xs text-gray-500 truncate">@{user.username}</div>
        )}
      </div>
    </Link>
  );
};

export default UserLink;