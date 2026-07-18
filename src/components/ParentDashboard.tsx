/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, Lock, Settings, MessageSquare, Image as ImageIcon, RotateCcw, Check, X, ShieldAlert, Plus, Trash2, Unlock } from 'lucide-react';
import { Artwork, Comment, ParentConfig } from '../types.ts';

interface ParentDashboardProps {
  artworks: Artwork[];
  comments: Comment[];
  parentConfig: ParentConfig | null;
  onUpdateConfig: (config: Partial<ParentConfig>) => Promise<void>;
  onCommentAction: (commentId: string, action: 'approve' | 'flag' | 'delete') => Promise<void>;
  onDeleteArtwork: (artworkId: string) => Promise<void>;
  onResetDatabase: () => Promise<void>;
}

type DashboardTab = 'settings' | 'comments' | 'artworks' | 'reset';
type CommentFilter = 'pending' | 'flagged' | 'approved';

export default function ParentDashboard({
  artworks,
  comments,
  parentConfig,
  onUpdateConfig,
  onCommentAction,
  onDeleteArtwork,
  onResetDatabase,
}: ParentDashboardProps) {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [activeTab, setActiveTab] = useState<DashboardTab>('settings');
  const [commentFilter, setCommentFilter] = useState<CommentFilter>('pending');
  const [newKeyword, setNewKeyword] = useState('');
  const [actionSuccessMessage, setActionSuccessMessage] = useState('');

  // Handle PIN entry keypad clicks
  const handleKeypadClick = (num: string) => {
    setPinError('');
    if (pinInput.length < 4) {
      const newPin = pinInput + num;
      setPinInput(newPin);
      if (newPin.length === 4) {
        verifyPin(newPin);
      }
    }
  };

  const handleKeypadClear = () => {
    setPinInput('');
    setPinError('');
  };

  const verifyPin = async (pin: string) => {
    try {
      const res = await fetch('/api/parent/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      });
      const data = await res.json();
      if (res.ok && data.authenticated) {
        setIsAuthenticated(true);
        setPinError('');
      } else {
        setPinInput('');
        setPinError(data.error || 'Incorrect PIN! Please ask a parent to assist. 🔐');
      }
    } catch (err) {
      setPinError('Connection error, please try again.');
    }
  };

  // Trigger quick popup message helper
  const triggerSuccessAlert = (msg: string) => {
    setActionSuccessMessage(msg);
    setTimeout(() => setActionSuccessMessage(''), 3500);
  };

  // Toggle quick config switch
  const handleToggleConfig = async (key: keyof ParentConfig, value: any) => {
    if (!parentConfig) return;
    try {
      await onUpdateConfig({ [key]: value });
      triggerSuccessAlert('Setting updated successfully! ✨');
    } catch (err) {
      console.error(err);
    }
  };

  // Add custom blocked keyword
  const handleAddKeyword = async () => {
    if (!parentConfig || !newKeyword.trim()) return;
    const cleanWord = newKeyword.trim().toLowerCase();
    if (parentConfig.customBlockedKeywords.includes(cleanWord)) {
      setNewKeyword('');
      return;
    }
    const updatedKeywords = [...parentConfig.customBlockedKeywords, cleanWord];
    try {
      await onUpdateConfig({ customBlockedKeywords: updatedKeywords });
      setNewKeyword('');
      triggerSuccessAlert(`Added keyword: "${cleanWord}" 📝`);
    } catch (err) {
      console.error(err);
    }
  };

  // Remove blocked keyword
  const handleRemoveKeyword = async (word: string) => {
    if (!parentConfig) return;
    const updatedKeywords = parentConfig.customBlockedKeywords.filter((w) => w !== word);
    try {
      await onUpdateConfig({ customBlockedKeywords: updatedKeywords });
      triggerSuccessAlert(`Removed keyword: "${word}"`);
    } catch (err) {
      console.error(err);
    }
  };

  const handleResetDBAction = async () => {
    if (window.confirm('Are you absolutely sure you want to reset the entire database back to default sample artworks? This deletes all custom artwork and comments!')) {
      await onResetDatabase();
      triggerSuccessAlert('Database restored to default sample state! 🔄');
    }
  };

  // Filters comments
  const filteredComments = comments.filter((c) => {
    if (commentFilter === 'pending') return c.status === 'pending';
    if (commentFilter === 'flagged') return c.status === 'flagged';
    return c.status === 'approved';
  });

  // Locked Login Panel
  if (!isAuthenticated) {
    return (
      <div className="max-w-md mx-auto my-12 bg-white rounded-3xl border-4 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] p-8 text-center">
        <div className="bg-[#FFF9E6] border-2 border-black text-black p-4 rounded-full w-16 h-16 flex items-center justify-center mx-auto mb-5 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
          <Lock className="w-8 h-8 text-black" />
        </div>
        <h2 className="text-2xl font-display font-black text-black mb-2 uppercase tracking-tight">🔐 Parent Dashboard</h2>
        <p className="text-xs text-gray-800 font-bold mb-6 max-w-xs mx-auto">
          To manage comments, moderate paintings, and change safety configurations, please ask a parent to enter their 4-digit PIN.
        </p>

        {/* PIN display boxes */}
        <div className="flex justify-center gap-3 mb-6">
          {[0, 1, 2, 3].map((index) => (
            <div
              key={index}
              className={`w-12 h-12 rounded-xl border-2 border-black flex items-center justify-center font-black text-lg transition-all ${
                pinInput.length > index ? 'bg-[#FF6B6B] text-white scale-105 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]' : 'bg-white'
              }`}
            >
              {pinInput.length > index ? '●' : ''}
            </div>
          ))}
        </div>

        {pinError && (
          <div className="bg-[#FF6B6B]/20 border-2 border-black text-black px-4 py-2.5 rounded-xl text-xs mb-5 font-bold shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
            {pinError}
          </div>
        )}

        {/* Digital Keypad */}
        <div className="grid grid-cols-3 gap-3 max-w-[280px] mx-auto mb-4">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((num) => (
            <button
              key={num}
              onClick={() => handleKeypadClick(num)}
              className="w-16 h-16 bg-white hover:bg-gray-100 active:scale-95 border-2 border-black text-black font-display font-black rounded-2xl text-lg transition-all mx-auto flex items-center justify-center cursor-pointer shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:-translate-y-0.5 active:translate-y-0.5"
            >
              {num}
            </button>
          ))}
          <button
            onClick={handleKeypadClear}
            className="w-16 h-16 bg-[#FF6B6B] hover:bg-red-500 text-white active:scale-95 border-2 border-black font-display font-black rounded-2xl text-xs uppercase tracking-wide transition-all mx-auto flex items-center justify-center cursor-pointer shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:-translate-y-0.5 active:translate-y-0.5"
          >
            Clear
          </button>
          <button
            onClick={() => handleKeypadClick('0')}
            className="w-16 h-16 bg-white hover:bg-gray-100 active:scale-95 border-2 border-black text-black font-display font-black rounded-2xl text-lg transition-all mx-auto flex items-center justify-center cursor-pointer shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:-translate-y-0.5 active:translate-y-0.5"
          >
            0
          </button>
          <div className="w-16 h-16 flex items-center justify-center">
            <span className="text-[10px] text-black font-black font-mono bg-[#FFD93D] px-2 py-1 border-2 border-black rounded-md shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]">
              PIN: 1234
            </span>
          </div>
        </div>
      </div>
    );
  }

  // Authenticated Dashboard Panel
  return (
    <div className="bg-white rounded-3xl border-4 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] overflow-hidden min-h-[500px] flex flex-col md:flex-row">
      {/* Left Sidebar Menu */}
      <div className="md:w-64 bg-[#FFF9E6] border-r-4 border-black p-6 flex flex-col justify-between">
        <div className="space-y-6">
          {/* Logo Title */}
          <div className="flex items-center gap-3 bg-white p-3 border-2 border-black rounded-xl shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
            <div className="bg-[#FFD93D] text-black border border-black p-2 rounded-xl shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-black text-black leading-tight uppercase tracking-wide text-xs">Parent Center</h2>
              <span className="text-[10px] bg-[#6BCB77] text-white border border-black font-black px-1.5 py-0.5 rounded-full inline-block mt-1 uppercase tracking-wider font-display">
                Authorized
              </span>
            </div>
          </div>

          {/* Nav Items */}
          <nav className="space-y-3">
            <button
              onClick={() => setActiveTab('settings')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-black font-display uppercase tracking-wide transition-all cursor-pointer ${
                activeTab === 'settings'
                  ? 'bg-[#4D96FF] text-white shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] border-2 border-black'
                  : 'text-black bg-white hover:bg-gray-100 border-2 border-black shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] hover:-translate-y-0.5'
              }`}
            >
              <Settings className="w-4 h-4" /> Safety Rules
            </button>
            <button
              onClick={() => setActiveTab('comments')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-black font-display uppercase tracking-wide transition-all cursor-pointer ${
                activeTab === 'comments'
                  ? 'bg-[#4D96FF] text-white shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] border-2 border-black'
                  : 'text-black bg-white hover:bg-gray-100 border-2 border-black shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] hover:-translate-y-0.5'
              }`}
            >
              <MessageSquare className="w-4 h-4" /> Comments
              {comments.filter((c) => c.status === 'pending' || c.status === 'flagged').length > 0 && (
                <span className="ml-auto bg-[#FF6B6B] text-white text-[10px] font-black px-2 py-0.5 border border-black rounded-full shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] font-sans">
                  {comments.filter((c) => c.status === 'pending' || c.status === 'flagged').length}
                </span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('artworks')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-black font-display uppercase tracking-wide transition-all cursor-pointer ${
                activeTab === 'artworks'
                  ? 'bg-[#4D96FF] text-white shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] border-2 border-black'
                  : 'text-black bg-white hover:bg-gray-100 border-2 border-black shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] hover:-translate-y-0.5'
              }`}
            >
              <ImageIcon className="w-4 h-4" /> Paintings
            </button>
            <button
              onClick={() => setActiveTab('reset')}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-black font-display uppercase tracking-wide transition-all cursor-pointer ${
                activeTab === 'reset'
                  ? 'bg-[#4D96FF] text-white shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] border-2 border-black'
                  : 'text-black bg-white hover:bg-gray-100 border-2 border-black shadow-[1px_1px_0px_0px_rgba(0,0,0,1)] hover:-translate-y-0.5'
              }`}
            >
              <RotateCcw className="w-4 h-4" /> Safe tools
            </button>
          </nav>
        </div>

        {/* Lock Session */}
        <button
          onClick={() => setIsAuthenticated(false)}
          className="mt-8 flex items-center gap-2 justify-center py-2.5 w-full bg-white hover:bg-gray-100 text-black border-2 border-black font-display font-black text-xs rounded-xl transition-all shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:-translate-y-0.5 active:translate-y-0.5 uppercase"
        >
          <Unlock className="w-3.5 h-3.5" /> Lock Dashboard
        </button>
      </div>

      {/* Main Panel Content Area */}
      <div className="flex-1 p-8 bg-white relative min-h-[450px]">
        {/* Success alert toast */}
        <AnimatePresence>
          {actionSuccessMessage && (
            <motion.div
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="absolute top-4 right-8 z-20 bg-[#6BCB77] text-white text-xs px-4 py-2.5 border-2 border-black rounded-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] flex items-center gap-2 font-display font-black uppercase tracking-wider"
            >
              <Check className="w-4 h-4" /> {actionSuccessMessage}
            </motion.div>
          )}
        </AnimatePresence>

        {parentConfig ? (
          <>
            {/* TAB: SETTINGS & RULES */}
            {activeTab === 'settings' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-2xl font-display font-black text-black uppercase tracking-tight">🛡️ Safety Configuration Rules</h3>
                  <p className="text-sm text-gray-800 font-bold mt-1">Configure automated moderation rules to keep children and comments completely safe.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                  {/* Option Card: AI Moderation */}
                  <div className="border-2 border-black bg-[#FFF9E6] p-5 rounded-2xl flex flex-col justify-between shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                    <div>
                      <div className="flex justify-between items-start">
                        <h4 className="font-display font-black text-black text-base uppercase tracking-wide">Gemini AI Moderation</h4>
                        <button
                          onClick={() => handleToggleConfig('aiModerationEnabled', !parentConfig.aiModerationEnabled)}
                          className={`w-12 h-6.5 rounded-full p-0.5 border-2 border-black transition-all cursor-pointer ${
                            parentConfig.aiModerationEnabled ? 'bg-[#6BCB77]' : 'bg-white'
                          }`}
                        >
                          <div
                            className={`w-5 h-5 bg-white border border-black rounded-full transition-all ${
                              parentConfig.aiModerationEnabled ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>
                      <p className="text-xs text-gray-800 mt-2 font-semibold leading-relaxed">
                        Uses Google Gemini server-side AI to analyze comments in real-time. Automatically flags bullying, mean feedback, teasing, or sharing of phone numbers/locations.
                      </p>
                    </div>
                  </div>

                  {/* Option Card: Preset Nice Words Only */}
                  <div className="border-2 border-black bg-[#FFF9E6] p-5 rounded-2xl flex flex-col justify-between shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                    <div>
                      <div className="flex justify-between items-start">
                        <h4 className="font-display font-black text-black text-base uppercase tracking-wide">Super Nice (Presets Only)</h4>
                        <button
                          onClick={() => handleToggleConfig('presetOnlyMode', !parentConfig.presetOnlyMode)}
                          className={`w-12 h-6.5 rounded-full p-0.5 border-2 border-black transition-all cursor-pointer ${
                            parentConfig.presetOnlyMode ? 'bg-[#6BCB77]' : 'bg-white'
                          }`}
                        >
                          <div
                            className={`w-5 h-5 bg-white border border-black rounded-full transition-all ${
                              parentConfig.presetOnlyMode ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>
                      <p className="text-xs text-gray-800 mt-2 font-semibold leading-relaxed">
                        Blocks kids from typing custom comments entirely. They can only click preset buttons with safe positive messages (e.g. "This is beautiful! 🌈"). 100% kid-safe.
                      </p>
                    </div>
                  </div>

                  {/* Option Card: Pre-approval Queue */}
                  <div className="border-2 border-black bg-[#FFF9E6] p-5 rounded-2xl flex flex-col justify-between shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                    <div>
                      <div className="flex justify-between items-start">
                        <h4 className="font-display font-black text-black text-base uppercase tracking-wide">Parent Pre-Approval</h4>
                        <button
                          onClick={() => handleToggleConfig('requirePreApproval', !parentConfig.requirePreApproval)}
                          className={`w-12 h-6.5 rounded-full p-0.5 border-2 border-black transition-all cursor-pointer ${
                            parentConfig.requirePreApproval ? 'bg-[#6BCB77]' : 'bg-white'
                          }`}
                        >
                          <div
                            className={`w-5 h-5 bg-white border border-black rounded-full transition-all ${
                              parentConfig.requirePreApproval ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>
                      <p className="text-xs text-gray-800 mt-2 font-semibold leading-relaxed">
                        Hold all comments as "Pending" and do not display them publicly until a parent logs into this dashboard and manually approves them.
                      </p>
                    </div>
                  </div>

                  {/* Option Card: AI Art Buddy Praise */}
                  <div className="border-2 border-black bg-[#FFF9E6] p-5 rounded-2xl flex flex-col justify-between shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                    <div>
                      <div className="flex justify-between items-start">
                        <h4 className="font-display font-black text-black text-base uppercase tracking-wide">Sparky AI Art Buddy Praise</h4>
                        <button
                          onClick={() => handleToggleConfig('aiArtBuddyEnabled', !parentConfig.aiArtBuddyEnabled)}
                          className={`w-12 h-6.5 rounded-full p-0.5 border-2 border-black transition-all cursor-pointer ${
                            parentConfig.aiArtBuddyEnabled ? 'bg-[#6BCB77]' : 'bg-white'
                          }`}
                        >
                          <div
                            className={`w-5 h-5 bg-white border border-black rounded-full transition-all ${
                              parentConfig.aiArtBuddyEnabled ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>
                      <p className="text-xs text-gray-800 mt-2 font-semibold leading-relaxed">
                        When a child shares a new painting, Sparky the Art Buddy immediately writes a wonderful, supportive, constructive comment praising their creativity and colors.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Blocklist Keywords settings */}
                <div className="pt-6 border-t-2 border-black">
                  <h4 className="font-display font-black text-black uppercase tracking-wide mb-2 text-base">Blocklist Custom Keywords</h4>
                  <p className="text-xs text-gray-800 font-bold mb-4">Any comments containing these words will be automatically flagged and blocked.</p>

                  <div className="flex gap-2 max-w-md mb-4">
                    <input
                      type="text"
                      placeholder="Add blocked word (e.g. stupid)"
                      value={newKeyword}
                      onChange={(e) => setNewKeyword(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && handleAddKeyword()}
                      className="flex-1 bg-white border-2 border-black rounded-xl px-3 py-2 text-sm font-bold focus:outline-none focus:bg-[#FFF9E6]/30 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] text-black"
                    />
                    <button
                      onClick={handleAddKeyword}
                      className="bg-[#4D96FF] hover:bg-blue-600 text-white p-2.5 border-2 border-black rounded-xl transition-all font-display font-black text-xs flex items-center gap-1 cursor-pointer shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:-translate-y-0.5 active:translate-y-0.5 uppercase"
                    >
                      <Plus className="w-4 h-4" /> Add Word
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {parentConfig.customBlockedKeywords.map((word) => (
                      <span
                        key={word}
                        className="bg-white text-black text-xs px-3 py-1.5 border-2 border-black rounded-xl flex items-center gap-1.5 font-mono font-bold shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]"
                      >
                        {word}
                        <button onClick={() => handleRemoveKeyword(word)} className="text-[#FF6B6B] hover:text-red-700 cursor-pointer">
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </span>
                    ))}
                    {parentConfig.customBlockedKeywords.length === 0 && (
                      <span className="text-xs text-gray-600 font-display italic font-bold">No custom blocked keywords added yet.</span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* TAB: COMMENTS MODERATION */}
            {activeTab === 'comments' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                  <div>
                    <h3 className="text-2xl font-display font-black text-black uppercase tracking-tight">💬 Comments Moderation</h3>
                    <p className="text-sm text-gray-800 font-bold mt-1">Approve pending messages or inspect why the AI moderator flagged a comment.</p>
                  </div>

                  {/* Filter Selectors */}
                  <div className="flex bg-[#FFF9E6] p-1 border-2 border-black rounded-xl self-start shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                    <button
                      onClick={() => setCommentFilter('pending')}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-black font-display uppercase tracking-wider transition-all cursor-pointer ${
                        commentFilter === 'pending'
                          ? 'bg-[#FFD93D] text-black border-2 border-black shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]'
                          : 'text-black hover:bg-white/40'
                      }`}
                    >
                      Pending ({comments.filter((c) => c.status === 'pending').length})
                    </button>
                    <button
                      onClick={() => setCommentFilter('flagged')}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-black font-display uppercase tracking-wider transition-all cursor-pointer ${
                        commentFilter === 'flagged'
                          ? 'bg-[#FF6B6B] text-white border-2 border-black shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]'
                          : 'text-black hover:bg-white/40'
                      }`}
                    >
                      Flagged ({comments.filter((c) => c.status === 'flagged').length})
                    </button>
                    <button
                      onClick={() => setCommentFilter('approved')}
                      className={`px-3.5 py-1.5 rounded-lg text-xs font-black font-display uppercase tracking-wider transition-all cursor-pointer ${
                        commentFilter === 'approved'
                          ? 'bg-[#6BCB77] text-white border-2 border-black shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]'
                          : 'text-black hover:bg-white/40'
                      }`}
                    >
                      Approved ({comments.filter((c) => c.status === 'approved').length})
                    </button>
                  </div>
                </div>

                {/* Comment Feed Table List */}
                <div className="space-y-4 pt-2">
                  {filteredComments.length === 0 ? (
                    <div className="text-center py-12 px-4 border-4 border-dashed border-black bg-[#FFF9E6]/30 rounded-3xl">
                      <p className="text-black/60 font-display font-black uppercase tracking-wider text-sm">
                        No {commentFilter} comments found in this category! 🎉
                      </p>
                    </div>
                  ) : (
                    filteredComments.map((c) => {
                      const artwork = artworks.find((a) => a.id === c.artworkId);
                      return (
                        <div
                          key={c.id}
                          className={`border-2 border-black rounded-2xl p-4.5 flex flex-col sm:flex-row justify-between gap-4 transition-all shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] ${
                            c.status === 'flagged'
                              ? 'bg-[#FF6B6B]/15'
                              : c.status === 'pending'
                              ? 'bg-[#FFD93D]/15'
                              : 'bg-[#FFF9E6]/30 border-dashed'
                          }`}
                        >
                          <div className="space-y-1.5 max-w-xl">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-display font-black text-black text-sm uppercase tracking-wide">{c.author}</span>
                              <span className="text-[10px] text-gray-700 font-bold font-mono">
                                {new Date(c.timestamp).toLocaleString()}
                              </span>
                              {artwork && (
                                <span className="text-[11px] bg-[#FFF9E6] text-black border border-black font-display font-bold px-2.5 py-0.5 rounded-full shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]">
                                  on painting: "{artwork.title}"
                                </span>
                              )}
                            </div>
                            <p className="text-black text-sm font-semibold italic">"{c.text}"</p>

                            {/* Render AI Flagged Reasons */}
                            {c.status === 'flagged' && c.flagReason && (
                              <div className="bg-[#FF6B6B]/20 text-black border-2 border-black p-2.5 rounded-xl text-xs flex items-start gap-1.5 font-bold shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]">
                                <ShieldAlert className="w-4 h-4 text-[#FF6B6B] shrink-0 mt-0.5" />
                                <div>
                                  <span className="font-black uppercase text-[10px] block mb-0.5">AI Flagged Reason:</span> {c.flagReason}
                                </div>
                              </div>
                            )}
                          </div>

                          {/* Quick Moderation Actions */}
                          <div className="flex sm:flex-col items-center sm:items-end justify-start gap-2 shrink-0">
                            {c.status !== 'approved' && (
                              <button
                                onClick={() => {
                                  onCommentAction(c.id, 'approve');
                                  triggerSuccessAlert('Comment approved successfully! 💚');
                                }}
                                className="px-3.5 py-1.5 bg-[#6BCB77] hover:bg-green-600 text-white border-2 border-black rounded-xl text-xs font-display font-black transition-all flex items-center gap-1 cursor-pointer shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:-translate-y-0.5 active:translate-y-0.5 uppercase"
                              >
                                <Check className="w-3.5 h-3.5" /> Approve
                              </button>
                            )}
                            {c.status !== 'flagged' && (
                              <button
                                onClick={() => {
                                  onCommentAction(c.id, 'flag');
                                  triggerSuccessAlert('Comment flagged! 🛑');
                                }}
                                className="px-3.5 py-1.5 bg-[#FF6B6B] hover:bg-red-500 text-white border-2 border-black rounded-xl text-xs font-display font-black transition-all flex items-center gap-1 cursor-pointer shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:-translate-y-0.5 active:translate-y-0.5 uppercase"
                              >
                                <X className="w-3.5 h-3.5" /> Block
                              </button>
                            )}
                            <button
                              onClick={() => {
                                if (window.confirm('Are you sure you want to permanently delete this comment from the database?')) {
                                  onCommentAction(c.id, 'delete');
                                  triggerSuccessAlert('Comment permanently deleted! 🗑️');
                                }
                              }}
                              className="px-3.5 py-1.5 bg-white hover:bg-gray-100 text-black border-2 border-black rounded-xl text-xs font-display font-black transition-all flex items-center gap-1 cursor-pointer ml-auto sm:ml-0 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:-translate-y-0.5 active:translate-y-0.5 uppercase"
                            >
                              <Trash2 className="w-3.5 h-3.5" /> Delete
                            </button>
                          </div>
                        </div>
                      );
                    }))}
                </div>
              </div>
            )}

            {/* TAB: ARTWORKS MODERATION */}
            {activeTab === 'artworks' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-2xl font-display font-black text-black uppercase tracking-tight">🖼️ Painting Gallery Moderation</h3>
                  <p className="text-sm text-gray-800 font-bold mt-1">Review paintings shared by kids. Delete any drawing that is unsafe or doesn't meet safety guidelines.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pt-2">
                  {artworks.map((art) => (
                    <div key={art.id} className="border-2 border-black rounded-2xl overflow-hidden bg-[#FFF9E6] flex flex-col justify-between group shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                      {/* Drawing view */}
                      <div className="aspect-[4/3] bg-white p-3 border-b-2 border-black flex items-center justify-center overflow-hidden">
                        <img src={art.imageData} alt={art.title} className="max-w-full max-h-full object-contain rounded-lg" />
                      </div>
                      {/* Details & Delete action */}
                      <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                        <div>
                          <h4 className="font-display font-black text-black text-sm line-clamp-1 uppercase tracking-wide">{art.title}</h4>
                          <p className="text-xs text-[#4D96FF] font-display font-black uppercase tracking-wider mt-0.5">By {art.author}, Age {art.authorAge}</p>
                          {art.description && (
                            <p className="text-xs text-black font-semibold italic line-clamp-2 mt-1.5">"{art.description}"</p>
                          )}
                        </div>
                        <button
                          onClick={() => {
                            if (window.confirm(`Are you absolutely sure you want to permanently delete "${art.title}" by ${art.author}? This will also delete all comments on this artwork!`)) {
                              onDeleteArtwork(art.id);
                              triggerSuccessAlert('Painting and all its comments deleted! 🗑️');
                            }
                          }}
                          className="w-full flex items-center justify-center gap-1.5 py-2.5 bg-[#FF6B6B] hover:bg-red-500 text-white rounded-xl font-display font-black text-xs transition-all cursor-pointer border-2 border-black mt-2 shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:-translate-y-0.5 active:translate-y-0.5 uppercase"
                        >
                          <Trash2 className="w-3.5 h-3.5" /> Remove Artwork
                        </button>
                      </div>
                    </div>
                  ))}
                  {artworks.length === 0 && (
                    <div className="col-span-full text-center py-12 px-4 border-4 border-dashed border-black bg-[#FFF9E6]/30 rounded-3xl">
                      <p className="text-black/60 font-display font-black uppercase tracking-wide text-sm">No artworks found in the gallery!</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB: RESET DB */}
            {activeTab === 'reset' && (
              <div className="space-y-6">
                <div>
                  <h3 className="text-2xl font-display font-black text-black uppercase tracking-tight">🔄 Database Safety Restores</h3>
                  <p className="text-sm text-gray-800 font-bold mt-1">Administrative tools to reset databases or inspect logs.</p>
                </div>

                <div className="border-2 border-black bg-[#FFD93D]/10 p-6 rounded-2xl max-w-xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                  <h4 className="font-display font-black text-[#FF6B6B] flex items-center gap-2 text-base uppercase tracking-wide">
                    <ShieldAlert className="w-5 h-5 text-[#FF6B6B]" /> Administrative Restore Default Paintings
                  </h4>
                  <p className="text-xs text-black font-semibold mt-2 leading-relaxed">
                    This resets the system database back to the default 3 paintings (Lily's Happy Sunshine, Leo's Whale, and Maya's Mushroom) along with Sparky the Art Buddy's initial comments.
                  </p>
                  <p className="text-xs text-red-600 mt-2 font-black uppercase tracking-wider">
                    ⚠️ WARNING: This will permanently delete all new paintings drawn/uploaded by your daughter, her friends, and any comments they wrote. This cannot be undone!
                  </p>
                  <button
                    onClick={handleResetDBAction}
                    className="mt-4 px-5 py-2.5 bg-[#FF6B6B] hover:bg-red-500 border-2 border-black text-white rounded-xl font-display font-black text-xs transition-all shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] cursor-pointer flex items-center gap-2 hover:-translate-y-0.5 active:translate-y-0.5 uppercase"
                  >
                    <RotateCcw className="w-4 h-4" /> Reset Database Now
                  </button>
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="flex items-center justify-center h-full py-12">
            <div className="w-8 h-8 border-4 border-[#4D96FF] border-t-transparent rounded-full animate-spin" />
          </div>
        )}
      </div>
    </div>
  );
}
