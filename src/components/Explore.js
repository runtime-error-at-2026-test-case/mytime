import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { Compass, Search, Heart, Images, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { postImages } from '../lib/images';

// Thumbnail grid of posts from people who follow the user.
// If A follows B, B sees A's posts here. Nobody else's posts appear.
const Explore = () => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const controller = new AbortController();

    api.get('/explore', { signal: controller.signal })
      .then((response) => {
        setPosts(response.data.data || []);
        setLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        console.error('Error fetching explore posts:', err);
        setError('Failed to load posts');
        setLoading(false);
      });

    return () => controller.abort();
  }, []);

  const query = searchQuery.toLowerCase();
  const filteredPosts = posts.filter(post =>
    post.content?.toLowerCase().includes(query) ||
    post.user?.name?.toLowerCase().includes(query) ||
    post.user?.username?.toLowerCase().includes(query)
  );

  if (loading) {
    return (
      <div className="flex justify-center items-center h-[70vh] text-slate-400 animate-pulse">
        Scanning the sky...
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto py-4 sm:py-6 px-2 sm:px-4">
      <div className="text-center my-6 sm:my-8 px-2">
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-[0.2em] sm:tracking-[0.25em] text-gradient">EXPLORE</h1>
        <p className="text-slate-400 text-sm mt-2">
          Latest transmissions from explorers who follow you
        </p>
      </div>

      {/* Search Bar */}
      <div className="mb-4 sm:mb-6 px-1 sm:px-0">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 w-5 h-5" />
          <input
            type="text"
            placeholder="Search posts or explorers"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-white/10"
          />
        </div>
      </div>

      {error ? (
        <div className="bg-red-500/10 border border-red-500/40 text-red-300 px-4 py-3 rounded mx-2">
          {error}
        </div>
      ) : filteredPosts.length === 0 ? (
        <div className="glass rounded-2xl p-8 text-center mx-2">
          <Compass className="w-16 h-16 mx-auto text-slate-600 mb-4" />
          <p className="text-slate-400">
            {searchQuery
              ? 'No posts found matching your search.'
              : posts.length === 0
                ? 'Nothing here yet. When someone follows you, their posts show up here.'
                : 'No posts found.'}
          </p>
          {!searchQuery && (
            <Link to="/users" className="inline-block mt-3 text-nebula-300 hover:underline text-sm">
              Find people to follow
            </Link>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-1 sm:gap-3 md:gap-6">
          {filteredPosts.map((post) => (
            <Link
              key={post.id}
              to={`/profile/${post.user?.username}`}
              className="relative aspect-square glass group cursor-pointer overflow-hidden rounded-md sm:rounded-xl"
            >
              {post.image_url ? (
                <img
                  src={post.image_url}
                  alt="Post"
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-nebula-600/30 to-indigo-900/40 p-2 sm:p-4">
                  <p className="text-slate-200 text-xs sm:text-sm text-center line-clamp-4 break-words">{post.content}</p>
                </div>
              )}
              {postImages(post).length > 1 && (
                <Images className="absolute top-2 right-2 w-4 h-4 sm:w-5 sm:h-5 text-white drop-shadow" aria-label="Several pictures" />
              )}
              <div className="absolute inset-0 bg-space-950/70 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3 sm:gap-6 text-white text-sm">
                <div className="flex items-center gap-1 sm:gap-2">
                  <Heart className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span className="font-semibold">{post.likes_count || 0}</span>
                </div>
                <div className="flex items-center gap-1 sm:gap-2">
                  <MessageCircle className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span className="font-semibold">{post.comments_count || 0}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
};

export default Explore;
