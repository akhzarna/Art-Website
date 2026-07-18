/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Heart, MessageSquare, Send, Sparkles, X, ShieldAlert, Check } from 'lucide-react';
import { Artwork, Comment } from '../types.ts';

interface ArtworkModalProps {
  artwork: Artwork;
  comments: Comment[];
  presetOnlyMode: boolean;
  onClose: () => void;
  onLike: (artworkId: string) => void;
  onAddComment: (text: string, author: string) => Promise<{ flagged: boolean; pending: boolean; reason?: string }>;
}

export default function ArtworkModal({
  artwork,
  comments,
  presetOnlyMode,
  onClose,
  onLike,
  onAddComment,
}: ArtworkModalProps) {
  const [commenterName, setCommenterName] = useState('');
  const [commentText, setCommentText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [moderationResult, setModerationResult] = useState<{ flagged: boolean; pending: boolean; reason?: string } | null>(null);

  const presets = [
    'This is beautiful! 🌈',
    'I love your choice of colors! 🎨',
    'Keep up the amazing work! ✨',
    'You are so talented! 🌟',
    'This makes me feel so happy! ☀️',
    'Wow, outstanding drawing! 🐾',
    'I love the story behind this painting! 📖',
  ];

  const handlePostComment = async (textToPost: string) => {
    if (!commenterName.trim()) {
      setModerationResult({
        flagged: true,
        pending: false,
        reason: 'Please enter your first name so we know who is writing the happy comment! ✏️',
      });
      return;
    }

    if (!textToPost.trim()) {
      setModerationResult({
        flagged: true,
        pending: false,
        reason: 'Please type or select a happy comment first! 🌟',
      });
      return;
    }

    setSubmitting(true);
    setModerationResult(null);

    try {
      const res = await onAddComment(textToPost.trim(), commenterName.trim());
      if (res.flagged) {
        setModerationResult({
          flagged: true,
          pending: false,
          reason: res.reason || "Let's keep comments super kind and personal-info-free! 🌸",
        });
      } else if (res.pending) {
        setModerationResult({
          flagged: false,
          pending: true,
          reason: 'Your friendly feedback has been sent to the Parental Review Queue. It will appear here shortly! 💛',
        });
        setCommentText('');
      } else {
        // Success
        setCommentText('');
        setModerationResult({
          flagged: false,
          pending: false,
          reason: 'Woohoo! Your kind comment was shared successfully! 🎉',
        });
        // Clear success notification after a few seconds
        setTimeout(() => setModerationResult(null), 4000);
      }
    } catch (err) {
      console.error(err);
      setModerationResult({
        flagged: true,
        pending: false,
        reason: 'Error posting comment. Let’s try again! ✨',
      });
    } finally {
      setSubmitting(false);
    }
  };

  // Group comments: separating AI Art Buddy from kid comments
  const aiBuddyComments = comments.filter((c) => c.isAiBuddy);
  const userComments = comments.filter((c) => !c.isAiBuddy);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        className="bg-white rounded-3xl shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] border-4 border-black w-full max-w-5xl h-full max-h-[90vh] overflow-hidden flex flex-col md:flex-row"
      >
        {/* Left Side: Artwork Image and Story */}
        <div className="md:w-1/2 bg-[#FFF9E6] flex flex-col h-full border-r-4 border-black overflow-y-auto">
          {/* Mobile Close Button */}
          <div className="flex md:hidden justify-between items-center p-4 bg-white border-b-4 border-black">
            <span className="font-display font-black text-black uppercase tracking-wider">Viewing Artwork</span>
            <button onClick={onClose} className="p-1.5 rounded-full bg-[#FF6B6B] hover:bg-red-500 text-white border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:-translate-y-0.5 active:translate-y-0.5 transition-all">
              <X className="w-5 h-5 text-white" />
            </button>
          </div>

          {/* Painting Canvas/Image Frame */}
          <div className="p-6 flex-1 flex items-center justify-center min-h-[300px]">
            <div className="bg-white p-4 rounded-3xl shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] border-4 border-black relative group max-w-full aspect-[4/3] flex items-center justify-center overflow-hidden">
              <img src={artwork.imageData} alt={artwork.title} className="max-w-full max-h-full object-contain rounded-lg" />
              {/* Plaque info */}
              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-[#FFD93D] border-2 border-black px-4 py-1 rounded-md shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] text-center min-w-[120px]">
                <p className="text-[10px] font-black text-black uppercase tracking-widest">Original Art</p>
                <p className="text-[11px] font-display font-black text-black italic">{artwork.title}</p>
              </div>
            </div>
          </div>

          {/* Story details */}
          <div className="bg-white p-6 border-t-4 border-black">
            <div className="flex justify-between items-start gap-4">
              <div>
                <h3 className="text-2xl font-display font-black text-black leading-tight uppercase tracking-tight">{artwork.title}</h3>
                <p className="text-sm font-black text-[#4D96FF] mt-1 font-display uppercase tracking-wider">
                  By {artwork.author}, Age {artwork.authorAge}
                </p>
              </div>
              <button
                onClick={() => onLike(artwork.id)}
                className="flex items-center gap-1.5 bg-[#FF6B6B] hover:bg-red-500 text-white border-2 border-black px-4 py-2 rounded-2xl font-display font-black text-sm transition-all shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:-translate-y-0.5 active:translate-y-0.5"
              >
                <Heart className="w-5 h-5 fill-current text-white" /> {artwork.likes}
              </button>
            </div>

            {artwork.description && (
              <div className="mt-4 p-4 bg-[#FFF9E6] rounded-2xl border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                <h4 className="text-xs font-black text-black uppercase tracking-wider mb-1 font-display">🎨 Story Behind The Painting</h4>
                <p className="text-sm text-black italic font-semibold">"{artwork.description}"</p>
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Safe Discussion Board */}
        <div className="md:w-1/2 flex flex-col h-full bg-white relative">
          {/* Desktop Close Button */}
          <button
            onClick={onClose}
            className="hidden md:flex absolute top-4 right-4 p-2 rounded-full bg-[#FF6B6B] hover:bg-red-500 text-white border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:-translate-y-0.5 active:translate-y-0.5 transition-all z-10 cursor-pointer"
          >
            <X className="w-5 h-5 text-white" />
          </button>

          {/* Discussion Header */}
          <div className="p-6 border-b-4 border-black flex items-center gap-2 bg-[#FFF9E6]">
            <MessageSquare className="w-6 h-6 text-black" />
            <h3 className="text-lg font-display font-black text-black uppercase tracking-wider">Happy Feedback Corner</h3>
          </div>

          {/* Feedback Feed */}
          <div className="flex-1 overflow-y-auto p-6 space-y-5 bg-white">
            {/* AI Art Buddy Section (Pinned to top if exists) */}
            {aiBuddyComments.map((comment) => (
              <div
                key={comment.id}
                className="bg-[#FFF9E6] border-2 border-black p-4 rounded-3xl relative overflow-hidden shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]"
              >
                <div className="flex items-center gap-2 mb-2">
                  <div className="bg-[#4D96FF] border border-black text-white p-1.5 rounded-xl shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]">
                    <Sparkles className="w-4 h-4 fill-current" />
                  </div>
                  <div>
                    <span className="font-display font-black text-black text-sm uppercase tracking-wide">Sparky the Art Buddy</span>
                    <span className="bg-[#FFD93D] text-black border border-black text-[9px] font-black px-1.5 py-0.5 rounded-full ml-1.5 uppercase tracking-wider font-display">
                      AI Mentor
                    </span>
                  </div>
                </div>
                <p className="text-black text-sm leading-relaxed font-bold italic">"{comment.text}"</p>
              </div>
            ))}

            {/* User Comments section */}
            <div className="space-y-4">
              <h4 className="text-xs font-black text-black uppercase tracking-wider">Friend Comments</h4>
              {userComments.length === 0 ? (
                <div className="text-center py-6 px-4 border-4 border-dashed border-black bg-[#FFF9E6]/30 rounded-2xl">
                  <p className="text-black/60 text-sm font-black font-display uppercase tracking-wider">No comments yet! Be the first to share positive feedback! ✨</p>
                </div>
              ) : (
                userComments.map((comment) => (
                  <div key={comment.id} className="bg-white border-2 border-black p-4 rounded-2xl flex flex-col gap-1 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                    <div className="flex justify-between items-center">
                      <span className="font-display font-black text-black text-sm uppercase tracking-wider">{comment.author}</span>
                      <span className="text-[10px] text-gray-700 font-bold font-mono">
                        {new Date(comment.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-black text-sm font-semibold">{comment.text}</p>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Post Comment Input Panel */}
          <div className="p-6 border-t-4 border-black bg-[#FFF9E6]">
            {/* Comment Name Input */}
            <div className="flex gap-4 mb-4">
              <div className="w-full">
                <label className="block text-xs font-black text-black mb-1.5 font-display uppercase tracking-wider">✏️ Your Name (First name):</label>
                <input
                  type="text"
                  placeholder="e.g. Sam"
                  value={commenterName}
                  onChange={(e) => setCommenterName(e.target.value)}
                  maxLength={15}
                  disabled={submitting}
                  className="w-full bg-white border-2 border-black rounded-xl px-3 py-2 text-sm font-bold focus:outline-none focus:bg-[#FFF9E6]/30 transition-all text-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
                />
              </div>
            </div>

            {/* Preset Buttons Mode or Custom Writing */}
            {presetOnlyMode ? (
              <div className="space-y-2">
                <label className="block text-xs font-black text-black mb-1.5 font-display uppercase tracking-wider">🌈 Tap to Share Nice Words:</label>
                <div className="flex flex-wrap gap-2 max-h-[140px] overflow-y-auto p-1.5 bg-white border-2 border-black rounded-xl shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                  {presets.map((p) => (
                    <button
                      key={p}
                      onClick={() => handlePostComment(p)}
                      disabled={submitting}
                      className="text-xs bg-[#FFD93D] hover:bg-amber-400 text-black border-2 border-black px-3 py-2 rounded-xl transition-all font-display font-black uppercase shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] hover:-translate-y-0.5 active:translate-y-0.5 disabled:opacity-50 cursor-pointer"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Custom Text input */}
                <div>
                  <label className="block text-xs font-black text-black mb-1.5 font-display uppercase tracking-wider">💬 Type Friendly Feedback:</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      placeholder="Type something encouraging here... ✨"
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      maxLength={120}
                      disabled={submitting}
                      className="flex-1 bg-white border-2 border-black rounded-xl px-4 py-3 text-sm font-bold focus:outline-none focus:bg-[#FFF9E6]/30 transition-all placeholder-gray-500 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] text-black"
                      onKeyDown={(e) => e.key === 'Enter' && handlePostComment(commentText)}
                    />
                    <button
                      onClick={() => handlePostComment(commentText)}
                      disabled={submitting || !commentText.trim()}
                      className="bg-[#6BCB77] hover:bg-green-600 text-white p-3 border-2 border-black rounded-xl transition-all shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:-translate-y-0.5 active:translate-y-0.5 disabled:opacity-50 disabled:scale-100"
                    >
                      <Send className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Preset Fast Quick-Links helper */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1.5 scrollbar-none">
                  {presets.slice(0, 4).map((p) => (
                    <button
                      key={p}
                      onClick={() => handlePostComment(p)}
                      disabled={submitting}
                      className="whitespace-nowrap text-[11px] bg-white hover:bg-amber-100 text-black px-3 py-1.5 border-2 border-black rounded-full font-display font-black transition-all shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:-translate-y-0.5 active:translate-y-0.5 uppercase cursor-pointer"
                    >
                      {p}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Moderation Alert Responses */}
            <AnimatePresence>
              {moderationResult && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="mt-3 overflow-hidden"
                >
                  {moderationResult.flagged ? (
                    <div className="bg-[#FF6B6B]/20 border-2 border-black text-black p-3.5 rounded-xl text-xs flex items-start gap-2.5 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] font-bold">
                      <ShieldAlert className="w-5 h-5 text-[#FF6B6B] shrink-0" />
                      <div>
                        <span className="font-black block font-display mb-0.5 uppercase tracking-wide">Let's keep things safe!</span>
                        {moderationResult.reason}
                      </div>
                    </div>
                  ) : moderationResult.pending ? (
                    <div className="bg-[#FFD93D]/20 border-2 border-black text-black p-3.5 rounded-xl text-xs flex items-start gap-2.5 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] font-bold">
                      <Check className="w-5 h-5 text-[#FFD93D] shrink-0" />
                      <div>
                        <span className="font-black block font-display mb-0.5 uppercase tracking-wide">Awaiting Parent Review</span>
                        {moderationResult.reason}
                      </div>
                    </div>
                  ) : (
                    <div className="bg-[#6BCB77]/20 border-2 border-black text-black p-3.5 rounded-xl text-xs flex items-start gap-2.5 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] font-bold">
                      <Check className="w-5 h-5 text-[#6BCB77] shrink-0" />
                      <div>
                        <span className="font-black block font-display mb-0.5 uppercase tracking-wide">Perfect!</span>
                        {moderationResult.reason}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
