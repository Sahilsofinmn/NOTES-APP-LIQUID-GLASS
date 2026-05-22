/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useRef, useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { PenTool, Check, RotateCcw, Trash2, Sliders, Undo2 } from 'lucide-react';

interface DrawingCanvasProps {
  onSave: (dataUrl: string) => void;
  onClose: () => void;
}

export default function DrawingCanvas({ onSave, onClose }: DrawingCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const contextRef = useRef<CanvasRenderingContext2D | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [color, setColor] = useState('#1c1c1e');
  const [brushWidth, setBrushWidth] = useState(5);
  const [tool, setTool] = useState<'pen' | 'marker' | 'eraser'>('pen');
  const [history, setHistory] = useState<string[]>([]);

  // Palette Choices matching elegant Apple Notes hues
  const colors = [
    { name: 'Graphite', hex: '#1c1c1e' },
    { name: 'Apple Gold', hex: '#dfaf6f' },
    { name: 'Crimson', hex: '#ff3b30' },
    { name: 'Midnight', hex: '#007aff' },
    { name: 'Mint', hex: '#34c759' },
    { name: 'Paper', hex: '#faf8f5' },
  ];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Get container size and set high-DPI scaling
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * 2;
    canvas.height = rect.height * 2;
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;

    const context = canvas.getContext('2d');
    if (!context) return;

    context.scale(2, 2);
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.strokeStyle = color;
    context.lineWidth = brushWidth;
    contextRef.current = context;

    // Set initial background to ivory paper color matching Apple texture
    context.fillStyle = '#faf8f5';
    context.fillRect(0, 0, rect.width, rect.height);

    // Capture initial blank state
    saveState();
  }, []);

  // Sync brush properties with current tool adjustments
  useEffect(() => {
    if (!contextRef.current) return;
    if (tool === 'eraser') {
      contextRef.current.strokeStyle = '#faf8f5'; // white paper background
      contextRef.current.lineWidth = brushWidth * 3;
    } else if (tool === 'marker') {
      contextRef.current.strokeStyle = hexToRGBA(color, 0.45); // highly translucent layered feel
      contextRef.current.lineWidth = brushWidth * 2.5;
    } else {
      contextRef.current.strokeStyle = color;
      contextRef.current.lineWidth = brushWidth;
    }
  }, [color, brushWidth, tool]);

  const hexToRGBA = (hex: string, alpha: number) => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  };

  const getCoordinates = (e: React.MouseEvent | React.TouchEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };

    const rect = canvas.getBoundingClientRect();
    let clientX = 0;
    let clientY = 0;

    if ('touches' in e) {
      if (e.touches && e.touches.length > 0) {
        clientX = e.touches[0].clientX;
        clientY = e.touches[0].clientY;
      }
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }

    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const { x, y } = getCoordinates(e);
    if (!contextRef.current) return;

    contextRef.current.beginPath();
    contextRef.current.moveTo(x, y);
    setIsDrawing(true);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !contextRef.current) return;
    e.preventDefault();

    const { x, y } = getCoordinates(e);
    contextRef.current.lineTo(x, y);
    contextRef.current.stroke();
  };

  const stopDrawing = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    if (contextRef.current) {
      contextRef.current.closePath();
    }
    saveState();
  };

  const saveState = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL();
    setHistory((h) => [...h, dataUrl]);
  };

  const undo = () => {
    if (history.length <= 1) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const newHistory = [...history];
    newHistory.pop(); // discard current state
    const prevState = newHistory[newHistory.length - 1];

    const img = new Image();
    img.src = prevState;
    img.onload = () => {
      const context = canvas.getContext('2d');
      if (!context) return;
      context.drawImage(img, 0, 0, canvas.width / 2, canvas.height / 2);
      setHistory(newHistory);
    };
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas || !contextRef.current) return;

    const rect = canvas.getBoundingClientRect();
    contextRef.current.fillStyle = '#faf8f5';
    contextRef.current.fillRect(0, 0, rect.width, rect.height);
    saveState();
  };

  const handleApply = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    onSave(canvas.toDataURL());
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col justify-between bg-zinc-950/85 backdrop-blur-xl p-4">
      {/* Top action header bar */}
      <div className="flex justify-between items-center px-4 max-w-4xl mx-auto w-full py-2">
        <button
          onClick={onClose}
          className="px-4 py-2 text-sm text-zinc-400 hover:text-white cursor-pointer"
        >
          Cancel
        </button>
        <span className="text-sm font-semibold tracking-wide text-zinc-300 flex items-center gap-1.5">
          <PenTool className="w-4 h-4 text-[#dfaf6f]" /> iCloud Sketchpad
        </span>
        <button
          onClick={handleApply}
          className="px-5 py-2 text-sm bg-[#dfaf6f] hover:bg-[#b8905b] text-black font-semibold rounded-full shadow-lg cursor-pointer"
        >
          Done
        </button>
      </div>

      {/* Main drawable Canvas area */}
      <div className="flex-1 w-full max-w-4xl mx-auto rounded-3xl border border-zinc-800/80 shadow-2xl relative overflow-hidden bg-[#faf8f5]">
        <canvas
          ref={canvasRef}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          onTouchStart={startDrawing}
          onTouchMove={draw}
          onTouchEnd={stopDrawing}
          className="absolute inset-0 cursor-crosshair touch-none"
        />
      </div>

      {/* Dynamic bottom glass controls floating bar */}
      <div className="w-full max-w-2xl mx-auto py-4 px-6 mb-2 rounded-2xl glass-panel-dark border border-zinc-700/30 flex flex-wrap gap-4 justify-between items-center">
        {/* Tool brushes toggles */}
        <div className="flex gap-1.5 bg-zinc-900/60 p-1.5 rounded-xl border border-zinc-800">
          <button
            onClick={() => setTool('pen')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              tool === 'pen' ? 'bg-zinc-800 text-[#dfaf6f]' : 'text-zinc-400'
            }`}
          >
            Pen
          </button>
          <button
            onClick={() => setTool('marker')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              tool === 'marker' ? 'bg-zinc-800 text-[#dfaf6f]' : 'text-zinc-400'
            }`}
          >
            Marker
          </button>
          <button
            onClick={() => setTool('eraser')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              tool === 'eraser' ? 'bg-zinc-800 text-[#dfaf6f]' : 'text-zinc-400'
            }`}
          >
            Eraser
          </button>
        </div>

        {/* Thickness choices */}
        <div className="flex items-center gap-3">
          <Sliders className="w-3.5 h-3.5 text-zinc-400" />
          <input
            type="range"
            min="2"
            max="25"
            value={brushWidth}
            onChange={(e) => setBrushWidth(Number(e.target.value))}
            className="w-24 accent-[#dfaf6f] h-1 rounded-lg bg-zinc-800 cursor-pointer"
          />
          <span className="text-xs text-zinc-400 font-mono w-5">{brushWidth}px</span>
        </div>

        {/* Ink colors palette selection */}
        {tool !== 'eraser' && (
          <div className="flex gap-2">
            {colors.slice(0, 5).map((c) => (
              <button
                key={c.hex}
                onClick={() => setColor(c.hex)}
                style={{ backgroundColor: c.hex }}
                className={`w-6 h-6 rounded-full border cursor-pointer flex items-center justify-center transition-transform hover:scale-110 ${
                  color === c.hex ? 'border-amber-400 scale-105' : 'border-zinc-700/50'
                }`}
              >
                {color === c.hex && (
                  <Check className="w-3.5 h-3.5 text-white stroke-[3] mix-blend-difference" />
                )}
              </button>
            ))}
          </div>
        )}

        {/* Controls block */}
        <div className="flex gap-2.5">
          <button
            onClick={undo}
            disabled={history.length <= 1}
            className={`p-2 rounded-xl transition-all cursor-pointer ${
              history.length <= 1
                ? 'text-zinc-600'
                : 'text-zinc-300 bg-zinc-900/50 hover:bg-zinc-800 active:scale-95'
            }`}
            title="Undo"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            onClick={clearCanvas}
            className="p-2 text-zinc-300 bg-zinc-900/50 hover:bg-red-950/40 hover:text-red-400 rounded-xl transition-all cursor-pointer active:scale-95"
            title="Clear all workspace"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
