import React from 'react';
import { Link } from 'react-router-dom';
import Avatar from './Avatar';

const UserLink = ({ user, showAvatar = true, showUsername = true }) => {
  if (!user) return null;

  return (
    <Link 
      to={`/profile/${user.username}`}
      className="flex items-center space-x-2 min-w-0 hover:text-nebula-300 transition-colors"
      onClick={(e) => e.stopPropagation()} // Prevent event bubbling
    >
      {showAvatar && (
        <Avatar user={user} />
      )}
      <div className="min-w-0">
        <div className="font-medium text-sm truncate">{user.name}</div>
        {showUsername && (
          <div className="text-xs text-slate-400 truncate">@{user.username}</div>
        )}
      </div>
    </Link>
  );
};

export default UserLink;