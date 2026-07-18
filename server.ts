/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Type } from '@google/genai';
import { DBState, Artwork, Comment, ParentConfig } from './src/types.ts';

dotenv.config();

const app = express();
const PORT = 3000;

// Body parser with 15mb limit for canvas images
app.use(express.json({ limit: '15mb' }));
app.use(express.urlencoded({ limit: '15mb', extended: true }));

const DB_DIR = path.join(process.cwd(), 'src', 'data');
const DB_FILE = path.join(DB_DIR, 'db.json');

// Helper to create cute base64-encoded SVG representations
const getRainbowSunSVG = () => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="100%" height="100%">
    <rect width="100%" height="100%" fill="#fef08a" opacity="0.3"/>
    <circle cx="200" cy="110" r="45" fill="#f59e0b"/>
    <path d="M 120 220 Q 200 120 280 220" stroke="#ef4444" stroke-width="12" fill="none"/>
    <path d="M 135 220 Q 200 140 265 220" stroke="#f97316" stroke-width="12" fill="none"/>
    <path d="M 150 220 Q 200 160 250 220" stroke="#eab308" stroke-width="12" fill="none"/>
    <path d="M 165 220 Q 200 180 235 220" stroke="#22c55e" stroke-width="12" fill="none"/>
    <path d="M 180 220 Q 200 200 220 220" stroke="#3b82f6" stroke-width="12" fill="none"/>
    <circle cx="185" cy="100" r="4" fill="#000000"/>
    <circle cx="215" cy="100" r="4" fill="#000000"/>
    <path d="M 193 118 Q 200 125 207 118" stroke="#000000" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M 80 230 Q 110 200 140 230 Q 170 200 200 230 Q 230 200 260 230 Q 290 200 320 230" fill="none" stroke="#ffffff" stroke-width="16" stroke-linecap="round"/>
  </svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
};

const getWhaleSVG = () => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="100%" height="100%">
    <rect width="100%" height="100%" fill="#bae6fd" opacity="0.4"/>
    <path d="M 100 180 C 120 120, 280 120, 300 170 C 310 180, 330 160, 340 150 C 342 165, 330 190, 305 195 C 270 205, 120 205, 100 180 Z" fill="#0284c7"/>
    <path d="M 120 180 Q 140 195 160 180" fill="none" stroke="#0369a1" stroke-width="3"/>
    <circle cx="150" cy="155" r="4" fill="#ffffff"/>
    <circle cx="151" cy="156" r="2" fill="#000000"/>
    <path d="M 230 140 Q 210 120 220 100 Q 230 120 240 145" fill="#38bdf8"/>
    <path d="M 233 130 C 238 120, 248 115, 255 125" fill="none" stroke="#38bdf8" stroke-width="2"/>
    <circle cx="80" cy="90" r="8" fill="#eab308" />
    <path d="M 80 75 L 80 105 M 65 90 L 95 90 M 70 80 L 90 100 M 70 100 L 90 80" stroke="#eab308" stroke-width="2"/>
    <path d="M 50 220 Q 100 200 150 220 Q 200 240 250 220 Q 300 200 350 220" fill="none" stroke="#0284c7" stroke-width="6"/>
  </svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
};

const getMushroomSVG = () => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="100%" height="100%">
    <rect width="100%" height="100%" fill="#bbf7d0" opacity="0.3"/>
    <!-- Mushroom Stem -->
    <path d="M 170 240 Q 180 160 200 160 Q 220 160 230 240" fill="#fef08a" stroke="#ca8a04" stroke-width="2"/>
    <!-- Mushroom Cap -->
    <path d="M 110 160 C 110 80, 290 80, 290 160 C 290 170, 270 175, 200 175 C 130 175, 110 170, 110 160 Z" fill="#ef4444"/>
    <!-- Mushroom Spots -->
    <circle cx="150" cy="120" r="12" fill="#ffffff"/>
    <circle cx="200" cy="110" r="14" fill="#ffffff"/>
    <circle cx="250" cy="130" r="10" fill="#ffffff"/>
    <circle cx="180" cy="145" r="8" fill="#ffffff"/>
    <circle cx="220" cy="145" r="9" fill="#ffffff"/>
    <!-- Grass -->
    <path d="M 80 250 L 90 220 L 100 250 M 120 255 L 125 230 L 135 255 M 280 250 L 290 215 L 300 250 M 320 252 L 325 235 L 335 252" fill="none" stroke="#22c55e" stroke-width="4" stroke-linecap="round"/>
    <path d="M 40 250 L 360 250" stroke="#16a34a" stroke-width="8" stroke-linecap="round"/>
  </svg>`;
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
};

// Default DB State
const getDefaultState = (): DBState => ({
  artworks: [
    {
      id: 'art-1',
      title: 'My Happy Sunshine',
      author: 'Lily',
      authorAge: 8,
      description: 'I painted a giant yellow sun with beautiful rainbow stripes underneath. It makes me feel warm and happy!',
      imageData: getRainbowSunSVG(),
      timestamp: new Date(Date.now() - 3600000 * 5).toISOString(),
      likes: 12,
    },
    {
      id: 'art-2',
      title: 'Friendly Blue Whale',
      author: 'Leo',
      authorAge: 10,
      description: 'A giant happy blue whale playing in deep ocean waves with bubbles and yellow sea stars.',
      imageData: getWhaleSVG(),
      timestamp: new Date(Date.now() - 3600000 * 3).toISOString(),
      likes: 9,
    },
    {
      id: 'art-3',
      title: 'Magical Forest Toadstool',
      author: 'Maya',
      authorAge: 11,
      description: 'A bright red toadstool mushroom with white spots. There are sparkles and grass around it.',
      imageData: getMushroomSVG(),
      timestamp: new Date(Date.now() - 3600000 * 1).toISOString(),
      likes: 15,
    },
  ],
  comments: [
    {
      id: 'c-1',
      artworkId: 'art-1',
      author: 'Sam',
      text: 'Wow Lily, I love the colors! The rainbow is so pretty! 🌈',
      timestamp: new Date(Date.now() - 3600000 * 4.8).toISOString(),
      status: 'approved',
    },
    {
      id: 'c-2',
      artworkId: 'art-1',
      author: 'Sparky the Art Buddy 🎨',
      text: 'Lily, your happy sun is absolutely glowing! 🌟 The way you drew the colorful rainbow rays brings so much joy. Keep creating amazing masterpieces! ✨',
      timestamp: new Date(Date.now() - 3600000 * 4.9).toISOString(),
      status: 'approved',
      isAiBuddy: true,
    },
    {
      id: 'c-3',
      artworkId: 'art-2',
      author: 'Emma',
      text: 'The waves look so realistic! This is an awesome whale! 🐋',
      timestamp: new Date(Date.now() - 3600000 * 2.5).toISOString(),
      status: 'approved',
    },
    {
      id: 'c-4',
      artworkId: 'art-2',
      author: 'Sparky the Art Buddy 🎨',
      text: 'Leo, what a spectacular whale! 🌊 I love the happy expression and those adorable little yellow sea stars. Your marine artwork is fantastic! 🎨',
      timestamp: new Date(Date.now() - 3600000 * 2.9).toISOString(),
      status: 'approved',
      isAiBuddy: true,
    },
  ],
  parentConfig: {
    parentPin: '1234',
    aiModerationEnabled: true,
    presetOnlyMode: false,
    requirePreApproval: false,
    aiArtBuddyEnabled: true,
    customBlockedKeywords: ['hate', 'ugly', 'stupid', 'dumb', 'bad', 'trash', 'worst'],
  },
});

// Load DB helper
const loadDB = (): DBState => {
  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const defaultState = getDefaultState();
    fs.writeFileSync(DB_FILE, JSON.stringify(defaultState, null, 2));
    return defaultState;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    console.error('Error reading db file, restoring defaults', err);
    return getDefaultState();
  }
};

// Save DB helper
const saveDB = (state: DBState) => {
  try {
    if (!fs.existsSync(DB_DIR)) {
      fs.mkdirSync(DB_DIR, { recursive: true });
    }
    fs.writeFileSync(DB_FILE, JSON.stringify(state, null, 2));
  } catch (err) {
    console.error('Error saving db file', err);
  }
};

// Initialize Gemini Client
const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.warn('GEMINI_API_KEY is not defined in environment!');
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
};

// AI Comment Moderation Function
const moderateCommentAI = async (commentText: string, customKeywords: string[]): Promise<{ isSafe: boolean; reason: string }> => {
  // First, apply local lowercase keyword checking
  const lowerText = commentText.toLowerCase();
  for (const keyword of customKeywords) {
    if (lowerText.includes(keyword.toLowerCase())) {
      return {
        isSafe: false,
        reason: `Your comment contains a blocked word ("${keyword}"). Let's keep things kind and positive! ✨`,
      };
    }
  }

  // Next, call Gemini API
  const ai = getGeminiClient();
  if (!ai) {
    // Fallback if AI not initialized
    return { isSafe: true, reason: '' };
  }

  try {
    const prompt = `You are an expert children's safety moderator for "Painting Lovers Safe Space" - an artwork sharing website for kids aged 8-12.
Analyze this comment submitted by a user for safety and kindness.

Comment text: "${commentText}"

Check for:
1. Mean-spiritedness, bullying, teasing, unfriendly feedback, or criticism. Only 100% supportive, kind, and positive feedback is allowed!
2. Personal information (such as full names, phone numbers, email addresses, home addresses, school names, gamer tags, etc.).
3. Inappropriate content, swear words, mature topics, violence, or hate speech.

Return a JSON response conforming strictly to this schema:
{
  "isSafe": boolean, // true if the comment is perfectly safe, warm, and encouraging. false if it is mean, teasing, critical, or shares personal info.
  "reason": "Explain briefly in a gentle, kid-friendly tone if flagged (e.g. 'Let\\'s make sure to keep our words encouraging! 🌟' or 'Remember not to share personal details!'), or leave blank if safe."
}
`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            isSafe: { type: Type.BOOLEAN },
            reason: { type: Type.STRING },
          },
          required: ['isSafe', 'reason'],
        },
      },
    });

    const resultText = response.text?.trim() || '{}';
    const result = JSON.parse(resultText);
    return {
      isSafe: result.isSafe !== false,
      reason: result.reason || 'Please keep feedback supportive and safe! 🌸',
    };
  } catch (error) {
    console.error('Gemini Moderation Error:', error);
    // If Gemini fails, we default to safe unless obvious bad language is caught locally
    return { isSafe: true, reason: '' };
  }
};

// AI Art Buddy Feedback Comment Generation
const generateArtBuddyFeedback = async (artwork: Artwork): Promise<string> => {
  const ai = getGeminiClient();
  if (!ai) {
    return `Wow ${artwork.author}, this is a beautiful painting! The title "${artwork.title}" is so creative. Keep up the amazing work! 🎨🌟`;
  }

  try {
    const prompt = `You are "Sparky the Art Buddy 🎨", a friendly, enthusiastic, and supportive digital dog helper for kids on the Painting Lovers Art Share website.
A child has shared their artwork:
Title: "${artwork.title}"
Artist Name: "${artwork.author}" (Age ${artwork.authorAge})
Description: "${artwork.description}"

Write a super positive, encouraging, and magical feedback comment (2-3 sentences max).
Focus on celebrating their creativity, color choices, or interesting details in their painting description. Make them feel proud of their effort!
Use 2-3 cute emojis like 🌟, 🌈, 🎨, ✨, 🐾.
Return the feedback text directly. Do not include any headers, quotes, or meta text.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
    });

    return response.text?.trim() || `Wow ${artwork.author}, I love your painting "${artwork.title}"! It is so creative! 🎨`;
  } catch (error) {
    console.error('Gemini Art Buddy Error:', error);
    return `Wow ${artwork.author}, I love your painting "${artwork.title}"! It has amazing colors and shows so much creativity. Keep painting! 🎨✨`;
  }
};

// API ROUTES

// Get entire database (or safe filtered view for kids)
app.get('/api/state', (req, res) => {
  const db = loadDB();
  const showAll = req.query.showAll === 'true'; // Used by parents

  let filteredComments = db.comments;
  if (!showAll) {
    // Kids only see approved comments
    filteredComments = db.comments.filter(c => c.status === 'approved');
  }

  res.json({
    artworks: db.artworks,
    comments: filteredComments,
    aiBuddyEnabled: db.parentConfig.aiArtBuddyEnabled,
    presetOnlyMode: db.parentConfig.presetOnlyMode,
  });
});

// Like an artwork
app.post('/api/artworks/:id/like', (req, res) => {
  const db = loadDB();
  const art = db.artworks.find(a => a.id === req.params.id);
  if (art) {
    art.likes += 1;
    saveDB(db);
    res.json({ success: true, likes: art.likes });
  } else {
    res.status(404).json({ error: 'Artwork not found' });
  }
});

// Upload/Submit a new artwork
app.post('/api/artworks', async (req, res) => {
  const { title, author, authorAge, description, imageData } = req.body;

  if (!title || !author || !imageData) {
    return res.status(400).json({ error: 'Title, author, and painting drawing are required!' });
  }

  const db = loadDB();

  // Create new artwork object
  const newArtwork: Artwork = {
    id: `art-${Date.now()}`,
    title,
    author,
    authorAge: parseInt(authorAge) || 10,
    description: description || '',
    imageData,
    timestamp: new Date().toISOString(),
    likes: 0,
  };

  db.artworks.unshift(newArtwork);
  saveDB(db);

  // Trigger AI feedback if enabled
  if (db.parentConfig.aiArtBuddyEnabled) {
    // Generate AI feedback in background
    setTimeout(async () => {
      const feedbackText = await generateArtBuddyFeedback(newArtwork);
      const updatedDb = loadDB();
      const aiComment: Comment = {
        id: `c-ai-${Date.now()}`,
        artworkId: newArtwork.id,
        author: 'Sparky the Art Buddy 🎨',
        text: feedbackText,
        timestamp: new Date().toISOString(),
        status: 'approved',
        isAiBuddy: true,
      };
      updatedDb.comments.push(aiComment);
      saveDB(updatedDb);
    }, 100);
  }

  res.json({ success: true, artwork: newArtwork });
});

// Post a comment
app.post('/api/comments', async (req, res) => {
  const { artworkId, author, text } = req.body;

  if (!artworkId || !author || !text) {
    return res.status(400).json({ error: 'Artwork ID, author name, and comment text are required!' });
  }

  const db = loadDB();
  const artwork = db.artworks.find(a => a.id === artworkId);
  if (!artwork) {
    return res.status(404).json({ error: 'Artwork not found' });
  }

  const cleanAuthor = author.trim();
  const cleanText = text.trim();

  // 1. Check if Parent has "Preset Only Mode" active
  if (db.parentConfig.presetOnlyMode) {
    // Ensure the comment matches a friendly preset, otherwise reject
    const presets = [
      'This is beautiful! 🌈',
      'I love your choice of colors! 🎨',
      'Keep up the amazing work! ✨',
      'You are so talented! 🌟',
      'This makes me feel so happy! ☀️',
      'Wow, outstanding drawing! 🐾',
      'I love the story behind this painting! 📖',
    ];
    if (!presets.includes(cleanText)) {
      return res.status(400).json({
        error: 'Only pre-defined happy feedback buttons are enabled right now! 🌸',
      });
    }
  }

  // 2. Perform safety checks / AI moderation
  let isSafe = true;
  let flagReason = '';

  if (db.parentConfig.aiModerationEnabled) {
    const moderation = await moderateCommentAI(cleanText, db.parentConfig.customBlockedKeywords);
    isSafe = moderation.isSafe;
    flagReason = moderation.reason;
  } else {
    // Fallback simple local keyword filter if AI is disabled
    const lowerText = cleanText.toLowerCase();
    for (const keyword of db.parentConfig.customBlockedKeywords) {
      if (lowerText.includes(keyword.toLowerCase())) {
        isSafe = false;
        flagReason = `Contains restricted word: "${keyword}". Let's stay supportive! 🌸`;
        break;
      }
    }
  }

  // Decide initial comment status
  let status: 'approved' | 'pending' | 'flagged' = 'approved';
  if (!isSafe) {
    status = 'flagged';
  } else if (db.parentConfig.requirePreApproval) {
    status = 'pending';
  }

  const newComment: Comment = {
    id: `c-${Date.now()}`,
    artworkId,
    author: cleanAuthor,
    text: cleanText,
    timestamp: new Date().toISOString(),
    status,
    flagReason: flagReason || undefined,
  };

  db.comments.push(newComment);
  saveDB(db);

  if (status === 'flagged') {
    return res.json({
      success: false,
      flagged: true,
      reason: flagReason,
      comment: newComment,
    });
  }

  res.json({
    success: true,
    flagged: false,
    pending: status === 'pending',
    comment: newComment,
  });
});

// Parent authentication route
app.post('/api/parent/auth', (req, res) => {
  const { pin } = req.body;
  const db = loadDB();
  if (pin === db.parentConfig.parentPin) {
    res.json({ authenticated: true });
  } else {
    res.status(401).json({ error: 'Incorrect PIN! Ask a parent to assist. 🔐' });
  }
});

// Get Parent Dashboard data
app.post('/api/parent/data', (req, res) => {
  const { pin } = req.body;
  const db = loadDB();

  if (pin !== db.parentConfig.parentPin) {
    return res.status(403).json({ error: 'Unauthorized PIN access' });
  }

  res.json({
    config: db.parentConfig,
    comments: db.comments,
    artworks: db.artworks,
  });
});

// Update Parent config
app.post('/api/parent/config-update', (req, res) => {
  const { pin, config } = req.body;
  const db = loadDB();

  if (pin !== db.parentConfig.parentPin) {
    return res.status(403).json({ error: 'Unauthorized PIN access' });
  }

  db.parentConfig = {
    ...db.parentConfig,
    ...config,
  };
  saveDB(db);

  res.json({ success: true, config: db.parentConfig });
});

// Action on comments (Approve/Flag/Delete)
app.post('/api/parent/comments-action', (req, res) => {
  const { pin, commentId, action } = req.body;
  const db = loadDB();

  if (pin !== db.parentConfig.parentPin) {
    return res.status(403).json({ error: 'Unauthorized PIN access' });
  }

  const commentIndex = db.comments.findIndex(c => c.id === commentId);
  if (commentIndex === -1) {
    return res.status(404).json({ error: 'Comment not found' });
  }

  if (action === 'approve') {
    db.comments[commentIndex].status = 'approved';
    db.comments[commentIndex].flagReason = undefined;
  } else if (action === 'flag') {
    db.comments[commentIndex].status = 'flagged';
    db.comments[commentIndex].flagReason = 'Flagged manually by parent.';
  } else if (action === 'delete') {
    db.comments.splice(commentIndex, 1);
  } else {
    return res.status(400).json({ error: 'Invalid action' });
  }

  saveDB(db);
  res.json({ success: true, comments: db.comments });
});

// Delete an artwork
app.post('/api/parent/artworks-delete', (req, res) => {
  const { pin, artworkId } = req.body;
  const db = loadDB();

  if (pin !== db.parentConfig.parentPin) {
    return res.status(403).json({ error: 'Unauthorized PIN access' });
  }

  db.artworks = db.artworks.filter(a => a.id !== artworkId);
  // Also clean up associated comments
  db.comments = db.comments.filter(c => c.artworkId !== artworkId);

  saveDB(db);
  res.json({ success: true, artworks: db.artworks, comments: db.comments });
});

// Reset database
app.post('/api/parent/reset', (req, res) => {
  const { pin } = req.body;
  const db = loadDB();

  if (pin !== db.parentConfig.parentPin) {
    return res.status(403).json({ error: 'Unauthorized PIN access' });
  }

  const freshState = getDefaultState();
  saveDB(freshState);

  res.json({ success: true, state: freshState });
});

// Vite Middleware integration
const setupServer = async () => {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`[Server] Painting Lovers Art Share running on port ${PORT}`);
  });
};

setupServer();
