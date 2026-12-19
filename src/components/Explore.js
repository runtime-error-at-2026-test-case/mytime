import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { Search, Heart, MessageCircle } from 'lucide-react';
import { Link } from 'react-router-dom';

const Explore = () => {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  const fetchPosts = async () => {
    try {
      const response = await api.get('/posts');
      setPosts(response.data.data || response.data);
    } catch (error) {
      console.error('Error fetching posts:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts();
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
    <div className="max-w-4xl mx-auto py-6 px-4">
      <div className="text-center my-8">
        <h1 className="font-display text-3xl font-extrabold tracking-[0.25em] text-gradient">EXPLORE</h1>
        <p className="text-slate-400 text-sm mt-2">Search transmissions from across the galaxy</p>
      </div>

      {/* Search Bar */}
      <div className="mb-6">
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

      {/* Posts Grid */}
      {filteredPosts.length === 0 ? (
        <div className="glass rounded-2xl p-8 text-center">
          <Search className="w-16 h-16 mx-auto text-slate-600 mb-4" />
          <p className="text-slate-400">
            {searchQuery ? 'No posts found matching your search.' : 'No posts to explore yet.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-1 md:gap-6">
          {filteredPosts.map((post) => (
            <Link
              key={post.id}
              to={`/profile/${post.user?.username}`}
              className="relative aspect-square glass group cursor-pointer overflow-hidden rounded-xl"
            >
              {post.image_url ? (
                <img
                  src={post.image_url}
                  alt="Post"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-nebula-600/30 to-indigo-900/40 p-4">
                  <p className="text-slate-200 text-sm text-center line-clamp-4">{post.content}</p>
                </div>
              )}
              <div className="absolute inset-0 bg-space-950/70 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-6 text-white">
                <div className="flex items-center gap-2">
                  <Heart className="w-5 h-5" />
                  <span className="font-semibold">{post.likes_count || 0}</span>
                </div>
                <div className="flex items-center gap-2">
                  <MessageCircle className="w-5 h-5" />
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
