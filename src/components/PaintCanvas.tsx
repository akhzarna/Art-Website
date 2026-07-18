/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { motion } from 'motion/react';
import { Paintbrush, Eraser, Star, Heart, Circle, Sparkles, Trash2, Image as ImageIcon, PenTool, CheckCircle2 } from 'lucide-react';

interface PaintCanvasProps {
  onPublish: (artwork: {
    title: string;
    author: string;
    authorAge: number;
    description: string;
    imageData: string;
  }) => Promise<void>;
  onCancel: () => void;
}

type DrawMode = 'brush' | 'eraser' | 'rainbow' | 'star' | 'heart' | 'circle';

export default function PaintCanvas({ onPublish, onCancel }: PaintCanvasProps) {
  const [mode, setMode] = useState<DrawMode>('brush');
  const [color, setColor] = useState('#ef4444');
  const [brushSize, setBrushSize] = useState(12);
  const [isDrawing, setIsDrawing] = useState(false);
  const [useUpload, setUseUpload] = useState(false);

  // Form details
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [authorAge, setAuthorAge] = useState(10);
  const [description, setDescription] = useState('');
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);

  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState('');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const ctxRef = useRef<CanvasRenderingContext2D | null>(null);

  // Setup canvas with white background
  useEffect(() => {
    if (useUpload) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Fixed internal coordinates for high quality
    canvas.width = 600;
    canvas.height = 450;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctxRef.current = ctx;

    // Fill white canvas background
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }, [useUpload]);

  // Handle color palette colors
  const colors = [
    '#ef4444', // Red
    '#f97316', // Orange
    '#eab308', // Yellow
    '#22c55e', // Green
    '#06b6d4', // Cyan
    '#3b82f6', // Blue
    '#a855f7', // Purple
    '#ec4899', // Pink
    '#78350f', // Brown
    '#ffffff', // White
    '#000000', // Black
  ];

  // Draw handlers
  let hueRef = useRef(0);

  const getCoordinates = (e: any) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    // Handle touch events
    if (e.touches && e.touches[0]) {
      return {
        x: (e.touches[0].clientX - rect.left) * scaleX,
        y: (e.touches[0].clientY - rect.top) * scaleY,
      };
    }

    // Handle mouse events
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const startDrawing = (e: any) => {
    e.preventDefault();
    const { x, y } = getCoordinates(e);
    setIsDrawing(true);

    const ctx = ctxRef.current;
    if (!ctx) return;

    if (mode === 'star' || mode === 'heart' || mode === 'circle') {
      drawStamp(x, y);
      setIsDrawing(false);
      return;
    }

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineWidth = brushSize;

    if (mode === 'eraser') {
      ctx.strokeStyle = '#ffffff';
    } else if (mode === 'rainbow') {
      ctx.strokeStyle = `hsl(${hueRef.current}, 100%, 50%)`;
    } else {
      ctx.strokeStyle = color;
    }

    // Small dot on initial click
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const draw = (e: any) => {
    if (!isDrawing) return;
    e.preventDefault();
    const { x, y } = getCoordinates(e);

    const ctx = ctxRef.current;
    if (!ctx) return;

    ctx.lineWidth = brushSize;

    if (mode === 'eraser') {
      ctx.strokeStyle = '#ffffff';
    } else if (mode === 'rainbow') {
      hueRef.current = (hueRef.current + 4) % 360;
      ctx.strokeStyle = `hsl(${hueRef.current}, 100%, 50%)`;
    } else {
      ctx.strokeStyle = color;
    }

    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  // Stamp drawer helpers
  const drawStamp = (x: number, y: number) => {
    const ctx = ctxRef.current;
    if (!ctx) return;

    ctx.save();
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    ctx.lineWidth = 2;

    if (mode === 'circle') {
      ctx.beginPath();
      ctx.arc(x, y, brushSize * 1.8, 0, Math.PI * 2);
      ctx.fill();
    } else if (mode === 'star') {
      drawStar(ctx, x, y, 5, brushSize * 2, brushSize * 0.9);
    } else if (mode === 'heart') {
      drawHeart(ctx, x, y, brushSize * 2);
    }

    ctx.restore();
  };

  const drawStar = (ctx: CanvasRenderingContext2D, cx: number, cy: number, spikes: number, outerRadius: number, innerRadius: number) => {
    let rot = (Math.PI / 2) * 3;
    let x = cx;
    let y = cy;
    let step = Math.PI / spikes;

    ctx.beginPath();
    ctx.moveTo(cx, cy - outerRadius);
    for (let i = 0; i < spikes; i++) {
      x = cx + Math.cos(rot) * outerRadius;
      y = cy + Math.sin(rot) * outerRadius;
      ctx.lineTo(x, y);
      rot += step;

      x = cx + Math.cos(rot) * innerRadius;
      y = cy + Math.sin(rot) * innerRadius;
      ctx.lineTo(x, y);
      rot += step;
    }
    ctx.lineTo(cx, cy - outerRadius);
    ctx.closePath();
    ctx.fill();
  };

  const drawHeart = (ctx: CanvasRenderingContext2D, x: number, y: number, size: number) => {
    ctx.beginPath();
    ctx.moveTo(x, y + size / 4);
    ctx.bezierCurveTo(x, y - size / 2, x - size, y - size / 2, x - size, y + size / 4);
    ctx.bezierCurveTo(x - size, y + size * 0.8, x, y + size * 1.2, x, y + size * 1.3);
    ctx.bezierCurveTo(x, y + size * 1.2, x + size, y + size * 0.8, x + size, y + size / 4);
    ctx.bezierCurveTo(x + size, y - size / 2, x, y - size / 2, x, y + size / 4);
    ctx.closePath();
    ctx.fill();
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = ctxRef.current;
    if (!canvas || !ctx) return;
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  };

  // Handle local file upload (reading base64)
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Oops! Please select a real picture file (like a photo or a drawing).');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setUploadedImage(event.target.result as string);
        setError('');
      }
    };
    reader.readAsDataURL(file);
  };

  const handlePublish = async () => {
    if (!title.trim()) {
      setError('Give your masterpiece a fun title! 🎨');
      return;
    }
    if (!author.trim()) {
      setError('Please write your name so friends know who painted it! ✏️');
      return;
    }

    let finalImageData = '';
    if (useUpload) {
      if (!uploadedImage) {
        setError('Please select or drag an artwork picture to upload! 🖼️');
        return;
      }
      finalImageData = uploadedImage;
    } else {
      const canvas = canvasRef.current;
      if (!canvas) return;
      finalImageData = canvas.toDataURL('image/png');
    }

    setPublishing(true);
    setError('');

    try {
      await onPublish({
        title: title.trim(),
        author: author.trim(),
        authorAge,
        description: description.trim(),
        imageData: finalImageData,
      });
    } catch (err: any) {
      setError('Something went wrong, please try publishing again.');
      console.error(err);
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div className="bg-white rounded-3xl border-4 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)] overflow-hidden">
      {/* Workshop Header */}
      <div className="bg-[#4D96FF] border-b-4 border-black p-6 text-white text-center">
        <h2 className="text-3xl font-display font-black tracking-wide uppercase">🎨 Create New Masterpiece</h2>
        <p className="text-white text-sm mt-1 font-bold">Draw directly in your browser or upload a picture of a painting you made!</p>
      </div>

      <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Draw or Upload Section */}
        <div className="lg:col-span-7 flex flex-col items-center">
          {/* Toggle Creator Method */}
          <div className="flex gap-4 mb-5 bg-[#FFF9E6] p-1.5 border-2 border-black rounded-2xl w-full max-w-[400px]">
            <button
              onClick={() => setUseUpload(false)}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-display text-sm font-black transition-all ${
                !useUpload
                  ? 'bg-[#FF6B6B] text-white border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]'
                  : 'text-black hover:text-gray-700'
              }`}
            >
              <PenTool className="w-4 h-4" /> Draw
            </button>
            <button
              onClick={() => setUseUpload(true)}
              className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl font-display text-sm font-black transition-all ${
                useUpload
                  ? 'bg-[#FF6B6B] text-white border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]'
                  : 'text-black hover:text-gray-700'
              }`}
            >
              <ImageIcon className="w-4 h-4" /> Upload Photo
            </button>
          </div>

          {!useUpload ? (
            <div className="w-full">
              {/* Canvas Interactive Panel */}
              <div className="border-4 border-black rounded-3xl overflow-hidden shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] bg-white relative">
                <canvas
                  ref={canvasRef}
                  onMouseDown={startDrawing}
                  onMouseMove={draw}
                  onMouseUp={stopDrawing}
                  onMouseLeave={stopDrawing}
                  onTouchStart={startDrawing}
                  onTouchMove={draw}
                  onTouchEnd={stopDrawing}
                  className="draw-cursor w-full bg-white block aspect-[4/3] touch-none"
                />
              </div>

              {/* Toolbar Controls */}
              <div className="mt-4 bg-[#FFF9E6] border-4 border-black rounded-2xl p-4 flex flex-wrap items-center gap-4 justify-between shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                {/* Mode Selectors */}
                <div className="flex flex-wrap gap-2">
                  <button
                    onClick={() => setMode('brush')}
                    title="Paint Brush"
                    className={`p-3 rounded-xl transition-all ${
                      mode === 'brush'
                        ? 'bg-[#FF6B6B] text-white border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] scale-105'
                        : 'bg-white text-black border-2 border-black hover:bg-gray-100 shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]'
                    }`}
                  >
                    <Paintbrush className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => setMode('rainbow')}
                    title="Rainbow Sparkles"
                    className={`p-3 rounded-xl transition-all ${
                      mode === 'rainbow'
                        ? 'bg-gradient-to-r from-red-400 via-green-400 to-blue-500 text-white border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] scale-105'
                        : 'bg-white text-black border-2 border-black hover:bg-gray-100 shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]'
                    }`}
                  >
                    <Sparkles className="w-5 h-5" />
                  </button>
                  <button
                    onClick={() => setMode('star')}
                    title="Star Stamp"
                    className={`p-3 rounded-xl transition-all ${
                      mode === 'star'
                        ? 'bg-[#FFD93D] text-black border-2 border-black font-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] scale-105'
                        : 'bg-white text-black border-2 border-black hover:bg-gray-100 shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]'
                    }`}
                  >
                    <Star className="w-5 h-5 fill-current" />
                  </button>
                  <button
                    onClick={() => setMode('heart')}
                    title="Heart Stamp"
                    className={`p-3 rounded-xl transition-all ${
                      mode === 'heart'
                        ? 'bg-[#FF6B6B] text-white border-2 border-black font-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] scale-105'
                        : 'bg-white text-black border-2 border-black hover:bg-gray-100 shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]'
                    }`}
                  >
                    <Heart className="w-5 h-5 fill-current" />
                  </button>
                  <button
                    onClick={() => setMode('circle')}
                    title="Bubble Stamp"
                    className={`p-3 rounded-xl transition-all ${
                      mode === 'circle'
                        ? 'bg-[#4D96FF] text-white border-2 border-black font-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] scale-105'
                        : 'bg-white text-black border-2 border-black hover:bg-gray-100 shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]'
                    }`}
                  >
                    <Circle className="w-5 h-5 fill-current" />
                  </button>
                  <button
                    onClick={() => setMode('eraser')}
                    title="Eraser"
                    className={`p-3 rounded-xl transition-all ${
                      mode === 'eraser'
                        ? 'bg-[#6BCB77] text-white border-2 border-black font-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] scale-105'
                        : 'bg-white text-black border-2 border-black hover:bg-gray-100 shadow-[1px_1px_0px_0px_rgba(0,0,0,1)]'
                    }`}
                  >
                    <Eraser className="w-5 h-5" />
                  </button>
                </div>

                {/* Brush Size */}
                <div className="flex items-center gap-3 bg-white px-3 py-2 rounded-xl border-2 border-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                  <span className="text-xs font-bold text-black uppercase">Size:</span>
                  <input
                    type="range"
                    min="4"
                    max="50"
                    value={brushSize}
                    onChange={(e) => setBrushSize(parseInt(e.target.value))}
                    className="w-24 accent-black"
                  />
                  <div
                    className="rounded-full border border-black"
                    style={{
                      width: `${Math.min(brushSize, 25)}px`,
                      height: `${Math.min(brushSize, 25)}px`,
                      backgroundColor: mode === 'eraser' ? '#ffffff' : color,
                    }}
                  />
                </div>

                {/* Clear Button */}
                <button
                  onClick={clearCanvas}
                  className="flex items-center gap-1.5 px-4 py-2 bg-[#FF6B6B] hover:bg-red-500 text-white border-2 border-black rounded-xl font-display text-sm font-black transition-all shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] hover:-translate-y-0.5 active:translate-y-0.5"
                >
                  <Trash2 className="w-4 h-4" /> Reset
                </button>
              </div>

              {/* Color Swatches (if not eraser/rainbow) */}
              {mode !== 'eraser' && mode !== 'rainbow' && (
                <div className="mt-4 bg-[#FFF9E6] p-4 border-2 border-black rounded-2xl shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
                  <span className="text-xs font-black uppercase tracking-wider text-black block mb-2">Pick a Color:</span>
                  <div className="flex flex-wrap gap-2.5">
                    {colors.map((c) => (
                      <button
                        key={c}
                        onClick={() => setColor(c)}
                        style={{ backgroundColor: c }}
                        className={`w-9 h-9 rounded-full border-2 border-black transition-all shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] ${
                          color === c
                            ? 'scale-110 ring-4 ring-[#FFD93D]/50'
                            : 'hover:scale-105'
                        }`}
                        title={c}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* Upload Screen */
            <div className="w-full flex flex-col items-center justify-center border-4 border-dashed border-black rounded-3xl p-8 bg-[#FFF9E6] min-h-[300px] text-center aspect-[4/3] relative overflow-hidden shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]">
              {uploadedImage ? (
                <div className="absolute inset-0 flex items-center justify-center bg-white p-2">
                  <img src={uploadedImage} alt="Uploaded painting" className="max-w-full max-h-full object-contain rounded-2xl border-2 border-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)]" />
                  <button
                    onClick={() => setUploadedImage(null)}
                    className="absolute top-4 right-4 bg-[#FF6B6B] hover:bg-red-500 text-white border-2 border-black rounded-xl px-4 py-2 font-display font-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)] transition-all text-sm uppercase hover:-translate-y-0.5 active:translate-y-0.5"
                  >
                    Change Picture
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center">
                  <ImageIcon className="w-16 h-16 text-black mb-4 animate-bounce" />
                  <h3 className="font-display font-black text-lg text-black uppercase">Add Painting Photo</h3>
                  <p className="text-sm text-gray-800 font-bold max-w-xs mt-1 mb-6">Take a photo of a painting you did on paper with real paints, and upload it here!</p>
                  <label className="bg-[#4D96FF] hover:bg-blue-600 text-white px-6 py-3 border-2 border-black rounded-2xl font-display font-black shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] cursor-pointer transition-all inline-block text-sm uppercase hover:-translate-y-0.5 active:translate-y-0.5">
                    Choose Photo File
                    <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                  </label>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Form Details Column */}
        <div className="lg:col-span-5 flex flex-col justify-between">
          <div className="space-y-5">
            <div>
              <label className="block text-sm font-black text-black mb-1.5 font-display uppercase tracking-wider">🎨 Title of Your Artwork:</label>
              <input
                type="text"
                placeholder="e.g. My Fluffy Unicorn Cloud"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={45}
                className="w-full border-2 border-black rounded-2xl px-4 py-3 font-bold focus:bg-[#FFF9E6]/30 focus:outline-none transition-all placeholder-gray-500 text-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
              />
            </div>

            <div className="grid grid-cols-12 gap-4">
              <div className="col-span-8">
                <label className="block text-sm font-black text-black mb-1.5 font-display uppercase tracking-wider">✏️ Artist Name (First name):</label>
                <input
                  type="text"
                  placeholder="e.g. Lily"
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                  maxLength={15}
                  className="w-full border-2 border-black rounded-2xl px-4 py-3 font-bold focus:bg-[#FFF9E6]/30 focus:outline-none transition-all placeholder-gray-500 text-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
                />
              </div>
              <div className="col-span-4">
                <label className="block text-sm font-black text-black mb-1.5 font-display uppercase tracking-wider">🎂 Age:</label>
                <select
                  value={authorAge}
                  onChange={(e) => setAuthorAge(parseInt(e.target.value))}
                  className="w-full border-2 border-black rounded-2xl px-4 py-3 font-black focus:outline-none bg-white transition-all text-black shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
                >
                  {[5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map((age) => (
                    <option key={age} value={age}>
                      {age}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-black text-black mb-1.5 font-display uppercase tracking-wider">📖 The Story of your Painting:</label>
              <textarea
                placeholder="What did you paint? Why do you love it? (We love hearing your creative thoughts!)"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                maxLength={250}
                className="w-full border-2 border-black rounded-2xl px-4 py-3 font-bold focus:bg-[#FFF9E6]/30 focus:outline-none transition-all resize-none placeholder-gray-500 text-sm shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]"
              />
            </div>

            {error && (
              <div className="bg-[#FF6B6B]/20 border-2 border-black text-black p-4 rounded-2xl text-sm flex items-start gap-2.5 font-bold shadow-[2px_2px_0px_0px_rgba(0,0,0,1)]">
                <span className="text-base">⚠️</span>
                <span>{error}</span>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4 mt-8 pt-6 border-t-2 border-black">
            <button
              onClick={onCancel}
              disabled={publishing}
              className="flex-1 py-3.5 bg-white text-black border-2 border-black font-display font-black rounded-2xl hover:bg-gray-100 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] text-sm disabled:opacity-50 uppercase tracking-wide hover:-translate-y-0.5 active:translate-y-0.5 transition-all"
            >
              Cancel
            </button>
            <button
              onClick={handlePublish}
              disabled={publishing}
              className="flex-1 py-3.5 bg-[#6BCB77] text-white border-2 border-black font-display font-black rounded-2xl hover:bg-green-600 shadow-[4px_4px_0px_0px_rgba(0,0,0,1)] text-sm flex items-center justify-center gap-2 disabled:opacity-75 uppercase tracking-wide hover:-translate-y-0.5 active:translate-y-0.5 transition-all"
            >
              {publishing ? (
                <>
                  <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Publishing...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-5 h-5" /> Share painting!
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
