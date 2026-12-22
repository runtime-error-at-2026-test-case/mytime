import React, { useEffect, useState } from 'react';

// Round profile picture. Shows the first letter of the name when there is no picture.
const Avatar = ({ user, className = 'w-8 h-8' }) => {
  const url = user?.image_url || user?.avatar;
  const [failed, setFailed] = useState(false);

  useEffect(() => setFailed(false), [url]);

  return (
    <div className={`avatar-planet overflow-hidden ${className}`}>
      {url && !failed ? (
        <img src={url} alt="" className="w-full h-full object-cover" onError={() => setFailed(true)} />
      ) : (
        user?.name?.charAt(0)?.toUpperCase() || 'U'
      )}
    </div>
  );
};

export default Avatar;
