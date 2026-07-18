/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Palette, Flame, Sparkles, BookOpen, Shield, Search, SlidersHorizontal, Heart, PlusCircle, ArrowLeft, HeartHandshake } from 'lucide-react';
import { Artwork, Comment, ParentConfig } from './types.ts';
import PaintCanvas from './components/PaintCanvas.tsx';
import ArtworkModal from './components/ArtworkModal.tsx';
import ParentDashboard from './components/ParentDashboard.tsx';

export default function App() {
  const [activeTab, setActiveTab] = useState<'gallery' | 'draw' | 'parent'>('gallery');
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [comments, setComments] = useState<Comment[]>([]);
  const [parentConfig, setParentConfig] = useState<ParentConfig | null>(null);

  // Filter conditions
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedAge, setSelectedAge] = useState<string>('all');
  const [loading, setLoading] = useState(true);

  // Active artwork model view
  const [selectedArtwork, setSelectedArtwork] = useState<Artwork | null>(null);

  // Fetch all state from server
  const fetchState = async () => {
    try {
      const showAll = activeTab === 'parent';
      const res = await fetch(`/api/state?showAll=${showAll}`);
      const data = await res.json();
      if (res.ok) {
        setArtworks(data.artworks || []);
        setComments(data.comments || []);
      }
    } catch (err) {
      console.error('Error fetching state:', err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch parent configuration rules
  const fetchParentData = async () => {
    // Only pull configuration if authenticated pin is stored in sessionStorage
    const storedPin = sessionStorage.getItem('parent_pin');
    if (!storedPin) return;

    try {
      const res = await fetch('/api/parent/data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin: storedPin }),
      });
      const data = await res.json();
      if (res.ok) {
        setParentConfig(data.config);
      }
    } catch (err) {
      console.error('Error fetching parent config:', err);
    }
  };

  // On tab change, re-fetch state
  useEffect(() => {
    fetchState();
    if (activeTab === 'parent') {
      fetchParentData();
    }
  }, [activeTab]);

  // Initial load
  useEffect(() => {
    fetchState();
    // Default fetch parent config if stored pin exists
    fetchParentData();
  }, []);

  // Handle Likes increments
  const handleLikeArtwork = async (artworkId: string) => {
    try {
      const res = await fetch(`/api/artworks/${artworkId}/like`, { method: 'POST' });
      const data = await res.json();
      if (res.ok && data.success) {
        // Optimistic update
        setArtworks((prev) =>
          prev.map((art) => (art.id === artworkId ? { ...art, likes: data.likes } : art))
        );
        if (selectedArtwork && selectedArtwork.id === artworkId) {
          setSelectedArtwork((prev) => (prev ? { ...prev, likes: data.likes } : null));
        }
      }
    } catch (err) {
      console.error('Error liking artwork:', err);
    }
  };

  // Publish new painting
  const handlePublishArtwork = async (newArtwork: {
    title: string;
    author: string;
    authorAge: number;
    description: string;
    imageData: string;
  }) => {
    try {
      const res = await fetch('/api/artworks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newArtwork),
      });
      if (res.ok) {
        await fetchState();
        setActiveTab('gallery');
      }
    } catch (err) {
      console.error('Error publishing artwork:', err);
      throw err;
    }
  };

  // Add Comment feedback under artwork
  const handleAddComment = async (text: string, author: string): Promise<{ flagged: boolean; pending: boolean; reason?: string }> => {
    if (!selectedArtwork) return { flagged: true, pending: false, reason: 'No artwork selected.' };

    try {
      const res = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          artworkId: selectedArtwork.id,
          author,
          text,
        }),
      });
      const data = await res.json();

      if (res.ok) {
        await fetchState();
        return {
          flagged: data.flagged,
          pending: data.pending,
          reason: data.reason,
        };
      } else {
        return {
          flagged: true,
          pending: false,
          reason: data.error || 'Failed to post comment.',
        };
      }
    } catch (err) {
      console.error('Error posting comment:', err);
      return {
        flagged: true,
        pending: false,
        reason: 'Connection issues. Please try again! ✨',
      };
    }
  };

  // PARENT ACTION METHODS

  const handleUpdateParentConfig = async (newConfig: Partial<ParentConfig>) => {
    const pin = sessionStorage.getItem('parent_pin') || '1234'; // Default fallback or keypad set
    try {
      const res = await fetch('/api/parent/config-update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin, config: newConfig }),
      });
      if (res.ok) {
        const data = await res.json();
        setParentConfig(data.config);
        sessionStorage.setItem('parent_pin', data.config.parentPin); // Keep updated
      }
    } catch (err) {
      console.error('Error updating parent rules:', err);
    }
  };

  const handleCommentAction = async (commentId: string, action: 'approve' | 'flag' | 'delete') => {
    const pin = sessionStorage.getItem('parent_pin') || '1234';
    try {
      const res = await fetch('/api/parent/comments-action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin, commentId, action }),
      });
      if (res.ok) {
        await fetchState();
      }
    } catch (err) {
      console.error('Error acting on comment:', err);
    }
  };

  const handleDeleteArtwork = async (artworkId: string) => {
    const pin = sessionStorage.getItem('parent_pin') || '1234';
    try {
      const res = await fetch('/api/parent/artworks-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin, artworkId }),
      });
      if (res.ok) {
        await fetchState();
      }
    } catch (err) {
      console.error('Error deleting artwork:', err);
    }
  };

  const handleResetDatabase = async () => {
    const pin = sessionStorage.getItem('parent_pin') || '1234';
    try {
      const res = await fetch('/api/parent/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      });
      if (res.ok) {
        await fetchState();
        setActiveTab('gallery');
      }
    } catch (err) {
      console.error('Error resetting database:', err);
    }
  };

  // Helper to prompt password for direct dashboard loading
  const handleParentTabClick = () => {
    setActiveTab('parent');
  };

  // Filter artworks on search or age selection
  const filteredArtworks = artworks.filter((art) => {
    const matchesSearch =
      art.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      art.author.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (art.description || '').toLowerCase().includes(searchTerm.toLowerCase());

    const matchesAge = selectedAge === 'all' || art.authorAge.toString() === selectedAge;

    return matchesSearch && matchesAge;
  });

  return (
    <div className="min-h-screen bg-[#FFF9E6] text-slate-800 flex flex-col font-sans border-[12px] border-[#FFD93D]">
      {/* Main Friendly Header */}
      <header className="bg-white border-b-4 border-black sticky top-0 z-30 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
        <div className="max-w-7xl mx-auto px-4 py-4.5 flex flex-col lg:flex-row justify-between items-center gap-4">
          {/* Logo Name */}
          <div
            onClick={() => setActiveTab('gallery')}
            className="flex items-center gap-3 cursor-pointer select-none group"
          >
            <div className="bg-[#FF6B6B] text-white p-3 rounded-full border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] group-hover:scale-105 transition-all">
              <Palette className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl md:text-3xl font-display font-black text-black tracking-tight uppercase leading-none">
                Art Spark — Discover
              </h1>
              <p className="text-xs text-slate-700 font-display font-bold mt-1">A colorful, safe & kind space for kid artists! 🌸</p>
            </div>
          </div>

          {/* Navigation Action tabs */}
          <div className="flex flex-wrap gap-3 justify-center">
            <button
              onClick={() => setActiveTab('gallery')}
              className={`px-4.5 py-2.5 rounded-xl text-sm font-display transition-all flex items-center gap-2 cursor-pointer ${
                activeTab === 'gallery'
                  ? 'bg-[#4D96FF] text-white border-2 border-black font-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] scale-[1.02]'
                  : 'bg-white text-black border-2 border-black font-bold hover:bg-gray-100 shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]'
              }`}
            >
              <BookOpen className="w-4 h-4" /> Gallery
            </button>
            <button
              onClick={() => setActiveTab('draw')}
              className={`px-4.5 py-2.5 rounded-xl text-sm font-display transition-all flex items-center gap-2 cursor-pointer ${
                activeTab === 'draw'
                  ? 'bg-[#FF6B6B] text-white border-2 border-black font-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] scale-[1.02]'
                  : 'bg-white text-black border-2 border-black font-bold hover:bg-gray-100 shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]'
              }`}
            >
              <PlusCircle className="w-4 h-4" /> Paint Workshop
            </button>
            <button
              onClick={handleParentTabClick}
              className={`px-4.5 py-2.5 rounded-xl text-sm font-display transition-all flex items-center gap-2 cursor-pointer ${
                activeTab === 'parent'
                  ? 'bg-[#6BCB77] text-white border-2 border-black font-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] scale-[1.02]'
                  : 'bg-white text-black border-2 border-black font-bold hover:bg-gray-100 shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]'
              }`}
            >
              <Shield className="w-4 h-4" /> Parent Guard
            </button>
          </div>
        </div>
      </header>

      {/* Main Body Stage */}
      <main className="flex-1 max-w-7xl mx-auto px-4 py-8 w-full">
        <AnimatePresence mode="wait">
          {/* TAB 1: ART GALLERY SCREEN */}
          {activeTab === 'gallery' && (
            <motion.div
              key="gallery"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-8"
            >
              {/* Fun Banner Welcome */}
              <div className="bg-[#FFD93D] border-4 border-black rounded-3xl p-6 relative overflow-hidden flex flex-col md:flex-row items-center justify-between gap-6 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
                <div className="space-y-1 text-center md:text-left z-10">
                  <h2 className="text-2xl md:text-3xl font-display font-black text-black flex items-center gap-2 justify-center md:justify-start uppercase tracking-tight">
                    Welcome Creative Painter! <Sparkles className="w-6 h-6 text-[#FF6B6B] fill-current animate-bounce" />
                  </h2>
                  <p className="text-sm text-black max-w-xl font-bold leading-tight">
                    This is a kind, supportive gallery where children and friends share paintings. Speak sweet words, get automated helper tips, and paint your dreams!
                  </p>
                </div>
                {/* Paint button link */}
                <button
                  onClick={() => setActiveTab('draw')}
                  className="bg-[#FF6B6B] hover:bg-[#ff5252] text-white font-display font-black uppercase text-xs tracking-wider px-6 py-3.5 rounded-2xl border-4 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] hover:-translate-y-0.5 active:translate-y-0.5 transition-all flex items-center gap-2 cursor-pointer z-10 shrink-0"
                >
                  <PlusCircle className="w-4.5 h-4.5" /> Share Your Painting
                </button>
                <div className="absolute -bottom-6 -right-6 w-32 h-32 bg-white/20 rounded-full blur-2xl" />
                <div className="absolute -top-6 -left-6 w-32 h-32 bg-[#4D96FF]/20 rounded-full blur-2xl" />
              </div>

              {/* Browse Controls */}
              <div className="bg-white border-4 border-black p-5 rounded-3xl shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] flex flex-col sm:flex-row justify-between gap-4">
                {/* Search Bar */}
                <div className="relative flex-1 max-w-md">
                  <Search className="w-4.5 h-4.5 text-black absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Search paintings, artists, or stories..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 bg-white border-2 border-black rounded-2xl text-sm font-bold placeholder-gray-500 text-black focus:outline-none focus:bg-[#FFF9E6]/30 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
                  />
                </div>

                {/* Age Filters */}
                <div className="flex items-center gap-3">
                  <SlidersHorizontal className="w-4 h-4 text-black shrink-0" />
                  <span className="text-xs font-black uppercase tracking-wider text-black font-display">Artist Age:</span>
                  <select
                    value={selectedAge}
                    onChange={(e) => setSelectedAge(e.target.value)}
                    className="bg-white border-2 border-black rounded-xl px-3 py-2 text-xs font-black text-black focus:outline-none shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
                  >
                    <option value="all">All Ages</option>
                    {[5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map((age) => (
                      <option key={age} value={age.toString()}>
                        {age} Years Old
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Paintings Gallery Grid */}
              {loading ? (
                <div className="flex flex-col items-center justify-center py-20">
                  <div className="w-12 h-12 border-4 border-black border-t-[#FF6B6B] rounded-full animate-spin" />
                  <p className="text-xs text-black font-bold uppercase mt-3 font-display tracking-widest">Opening the Art Vault...</p>
                </div>
              ) : filteredArtworks.length === 0 ? (
                <div className="text-center py-16 bg-white border-4 border-black rounded-3xl p-6 shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
                  <p className="text-black font-display font-black text-lg uppercase">No paintings found! 🎨</p>
                  <p className="text-xs text-gray-700 font-bold mt-1">Be the first to paint something new!</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
                  {filteredArtworks.map((art, idx) => {
                    const cardBgs = ['bg-[#FF6B6B]/10', 'bg-[#4D96FF]/10', 'bg-[#6BCB77]/10', 'bg-[#FFD93D]/20', 'bg-orange-50', 'bg-indigo-50'];
                    const cardBg = cardBgs[idx % cardBgs.length];
                    return (
                      <motion.div
                        key={art.id}
                        onClick={() => setSelectedArtwork(art)}
                        whileHover={{ y: -4, transition: { duration: 0.15 } }}
                        className="bg-white rounded-3xl border-4 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] overflow-hidden cursor-pointer transition-all flex flex-col justify-between hover:shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
                      >
                        {/* Image Canvas Panel */}
                        <div className={`aspect-[4/3] ${cardBg} p-4 border-b-4 border-black flex items-center justify-center relative overflow-hidden group`}>
                          <img
                            src={art.imageData}
                            alt={art.title}
                            className="max-w-full max-h-full object-contain rounded-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] border-2 border-black group-hover:scale-[1.02] transition-transform duration-200"
                          />
                          {/* Hover Overlay indicator */}
                          <div className="absolute inset-0 bg-black/10 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <span className="bg-[#4D96FF] text-white text-xs font-display font-black border-2 border-black px-4 py-2 rounded-2xl shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                              View Story & Leave Feedback 💖
                            </span>
                          </div>
                        </div>

                        {/* Info Panel details */}
                        <div className="p-5.5 space-y-3">
                          <div className="flex justify-between items-start gap-2">
                            <h3 className="font-display font-black text-black text-lg line-clamp-1 group-hover:text-[#4D96FF] transition-colors uppercase tracking-tight">
                              {art.title}
                            </h3>
                            <span className="flex items-center gap-1.5 bg-[#FF6B6B] text-white border-2 border-black px-2.5 py-1 rounded-xl text-xs font-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                              <Heart className="w-3.5 h-3.5 fill-current text-white" /> {art.likes}
                            </span>
                          </div>

                          {art.description && (
                            <p className="text-xs text-gray-700 font-bold italic line-clamp-2 leading-relaxed">
                              "{art.description}"
                            </p>
                          )}

                          <div className="pt-2.5 border-t-2 border-black flex justify-between items-center text-xs">
                            <span className="font-display font-black text-[#4D96FF]">
                              By {art.author}, Age {art.authorAge}
                            </span>
                            <span className="text-gray-500 font-black">
                              {new Date(art.timestamp).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                            </span>
                          </div>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          )}

          {/* TAB 2: PAINT WORKSHOP CREATOR */}
          {activeTab === 'draw' && (
            <motion.div
              key="draw"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="max-w-4xl mx-auto"
            >
              {/* Back to gallery link */}
              <button
                onClick={() => setActiveTab('gallery')}
                className="flex items-center gap-2 text-black hover:text-gray-700 font-display font-black text-xs mb-6 transition-all cursor-pointer bg-white px-4 py-2.5 border-2 border-black rounded-xl shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] uppercase hover:-translate-y-0.5 active:translate-y-0.5"
              >
                <ArrowLeft className="w-4 h-4" /> Back to Art Gallery
              </button>

              <PaintCanvas onPublish={handlePublishArtwork} onCancel={() => setActiveTab('gallery')} />
            </motion.div>
          )}

          {/* TAB 3: PARENTAL CONTROLS DASHBOARD */}
          {activeTab === 'parent' && (
            <motion.div
              key="parent"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
            >
              {/* Back to gallery link */}
              <button
                onClick={() => setActiveTab('gallery')}
                className="flex items-center gap-2 text-black hover:text-gray-700 font-display font-black text-xs mb-6 transition-all cursor-pointer bg-white px-4 py-2.5 border-2 border-black rounded-xl shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] uppercase hover:-translate-y-0.5 active:translate-y-0.5"
              >
                <ArrowLeft className="w-4 h-4" /> Back to Art Gallery
              </button>

              <ParentDashboard
                artworks={artworks}
                comments={comments}
                parentConfig={parentConfig}
                onUpdateConfig={handleUpdateParentConfig}
                onCommentAction={handleCommentAction}
                onDeleteArtwork={handleDeleteArtwork}
                onResetDatabase={handleResetDatabase}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* FOOTER METRIC INFO */}
      <footer className="bg-[#4D96FF] border-t-4 border-black py-6 mt-12 text-white font-display">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row justify-between items-center gap-4 text-xs font-black uppercase tracking-widest">
          <div className="flex items-center gap-1.5 text-white">
            <HeartHandshake className="w-4 h-4 text-white fill-current" /> Safe Space certified for Kid Artists
          </div>
          <div className="text-center sm:text-left">Spread Kindness Through Art • Mod-Bot 3000 Guarding the Gate • Have Fun!</div>
          <div className="font-mono bg-black/20 px-2.5 py-1 rounded-md text-[10px]">Local system container: active</div>
        </div>
      </footer>

      {/* FULL ARTWORK MODAL DETAIL POPUP */}
      <AnimatePresence>
        {selectedArtwork && (
          <ArtworkModal
            artwork={selectedArtwork}
            comments={comments.filter((c) => c.artworkId === selectedArtwork.id)}
            presetOnlyMode={parentConfig?.presetOnlyMode || false}
            onClose={() => setSelectedArtwork(null)}
            onLike={handleLikeArtwork}
            onAddComment={handleAddComment}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
