/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sparkles,
  Play,
  Pause,
  Bold,
  Italic,
  List,
  CheckSquare,
  PenTool,
  Mic,
  Lock,
  Unlock,
  Key,
  Calendar,
  Layers,
  Clock,
  Plus,
  X,
  Volume2,
  Trash2
} from 'lucide-react';
import { Note, Attachment, AppSettings } from '../types';

interface RichEditorProps {
  note: Note;
  onUpdateNote: (note: Note) => void;
  onTriggerSketch: () => void;
  onTriggerRecord: () => void;
  onTriggerLock: () => void;
  settings: AppSettings;
}

export default function RichEditor({
  note,
  onUpdateNote,
  onTriggerSketch,
  onTriggerRecord,
  onTriggerLock,
  settings,
}: RichEditorProps) {
  const [tagInput, setTagInput] = useState('');
  const [isAiProcessing, setIsAiProcessing] = useState(false);
  const [aiTipMessage, setAiTipMessage] = useState('');
  const [playingAudioId, setPlayingAudioId] = useState<string | null>(null);
  const audioRefs = useRef<{ [key: string]: HTMLAudioElement | null }>({});

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  // Auto-saved relative time format
  const formatTime = (isoString: string) => {
    try {
      const d = new Date(isoString);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    } catch {
      return '';
    }
  };

  const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onUpdateNote({
      ...note,
      title: e.target.value,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    onUpdateNote({
      ...note,
      content: e.target.value,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleAddTag = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTag = tagInput.trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
    if (!cleanTag) return;

    if (!note.tags.includes(cleanTag)) {
      const updatedTags = [...note.tags, cleanTag];
      onUpdateNote({
        ...note,
        tags: updatedTags,
        updatedAt: new Date().toISOString(),
      });
    }
    setTagInput('');
  };

  const handleRemoveTag = (t: string) => {
    onUpdateNote({
      ...note,
      tags: note.tags.filter((tag) => tag !== t),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleRemoveAttachment = (attachmentId: string) => {
    onUpdateNote({
      ...note,
      attachments: note.attachments.filter((att) => att.id !== attachmentId),
      updatedAt: new Date().toISOString(),
    });
  };

  // Triggers server-side Gemini notes summarizing
  const triggerAiSummarize = async () => {
    setIsAiProcessing(true);
    setAiTipMessage('Gemini analyzing notes and compiling structural overview...');

    try {
      const res = await fetch('/api/gemini/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          noteTitle: note.title,
          noteContent: note.content,
        }),
      });

      const data = await res.json();
      if (data.success) {
        // Appends elegance wrap
        const appended_summary = `\n\n<blockquote>🔑 <strong>AI Summary:</strong>\n<em>${data.summary}</em></blockquote>\n`;
        onUpdateNote({
          ...note,
          content: note.content + appended_summary,
          updatedAt: new Date().toISOString(),
        });
        setAiTipMessage('Summary appended at bottom of the note!');
      } else {
        setAiTipMessage('Could not summarize content. Offline storage preserved.');
      }
    } catch (e) {
      console.error(e);
      setAiTipMessage('AI offline. Please retry after configuring credentials.');
    } finally {
      setTimeout(() => {
        setIsAiProcessing(false);
        setAiTipMessage('');
      }, 2500);
    }
  };

  // Triggers server-side AI edit styles (improve style or expand content)
  const triggerAiImprove = async (cmd: 'improve' | 'expand') => {
    setIsAiProcessing(true);
    setAiTipMessage(cmd === 'improve' ? 'Gemini enhancing tone and grammar structures...' : 'Gemini brainstorming expanded bullet lines...');

    try {
      const res = await fetch('/api/gemini/ai-command', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          noteTitle: note.title,
          noteContent: note.content,
          command: cmd,
        }),
      });

      const data = await res.json();
      if (data.success) {
        onUpdateNote({
          ...note,
          content: data.output,
          updatedAt: new Date().toISOString(),
        });
        setAiTipMessage(cmd === 'improve' ? 'Note optimized successfully!' : 'Notes expanded beautifully!');
      } else {
        setAiTipMessage('AI optimizer error. Draft restored.');
      }
    } catch (e) {
      console.error(e);
      setAiTipMessage('Offline algorithm preserved active notes draft.');
    } finally {
      setTimeout(() => {
        setIsAiProcessing(false);
        setAiTipMessage('');
      }, 2500);
    }
  };

  // Custom text format inject helper (simple markdown/HTML conversion in textarea)
  const injectTextMarkup = (prefixStr: string, suffixStr: string) => {
    const textarea = textareaRef.current;
    if (!textarea) return;

    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    const text = textarea.value;

    const selectionText = text.substring(start, end);
    const replacement = prefixStr + selectionText + suffixStr;

    const updatedContent = text.substring(0, start) + replacement + text.substring(end);
    onUpdateNote({
      ...note,
      content: updatedContent,
      updatedAt: new Date().toISOString(),
    });

    // Reset cursor focus
    setTimeout(() => {
      textarea.focus();
      textarea.setSelectionRange(start + prefixStr.length, start + prefixStr.length + selectionText.length);
    }, 50);
  };

  // Handle playing attached recorded memos
  const handleTogglePlayAudio = (id: string, dataUrl: string) => {
    if (playingAudioId === id) {
      audioRefs.current[id]?.pause();
      setPlayingAudioId(null);
    } else {
      // Pause playing if other
      if (playingAudioId && audioRefs.current[playingAudioId]) {
        audioRefs.current[playingAudioId]?.pause();
      }

      if (!audioRefs.current[id]) {
        audioRefs.current[id] = new Audio(dataUrl);
        audioRefs.current[id]?.addEventListener('ended', () => setPlayingAudioId(null));
      }

      audioRefs.current[id]?.play().then(() => {
        setPlayingAudioId(id);
      }).catch((e) => console.log('Audio playback error', e));
    }
  };

  // Render font sizes on editor text area
  const fontClass = () => {
    switch (settings.fontSize) {
      case 'small':
        return 'text-xs md:text-sm';
      case 'large':
        return 'text-base md:text-lg font-medium';
      case 'extra-large':
        return 'text-lg md:text-xl font-medium';
      default:
        return 'text-sm md:text-base';
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full overflow-hidden relative">
      {/* Editorial top context row */}
      <div className="px-6 py-3.5 border-b border-zinc-200/50 dark:border-zinc-800/60 flex justify-between items-center bg-transparent backdrop-blur-sm z-10 select-none">
        <div className="flex items-center gap-2 text-zinc-400 dark:text-zinc-500 font-medium text-xs font-mono">
          <Clock className="w-3.5 h-3.5" />
          <span>Modified: {formatTime(note.updatedAt)}</span>
          <span className="hidden sm:inline">•</span>
          <span className="hidden sm:inline bg-zinc-200/60 dark:bg-zinc-800/80 px-2 py-0.5 rounded text-[10px]">iCloud Drive Synced</span>
        </div>

        {/* Note Pin & Password lock toggler block */}
        <div className="flex gap-2">
          <button
            onClick={() => onUpdateNote({ ...note, isPinned: !note.isPinned, updatedAt: new Date().toISOString() })}
            className={`p-2 rounded-xl transition-all cursor-pointer active:scale-95 ${
              note.isPinned
                ? 'bg-[#dfaf6f]/15 text-[#dfaf6f] border border-[#dfaf6f]/20'
                : 'bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800/50 dark:hover:bg-zinc-800 text-zinc-400 dark:text-zinc-500 border border-transparent'
            }`}
            title={note.isPinned ? 'Unpin note' : 'Pin note'}
          >
            <Layers className="w-4 h-4" />
          </button>

          <button
            onClick={onTriggerLock}
            className={`p-2 rounded-xl transition-all cursor-pointer active:scale-95 ${
              note.isLocked
                ? 'bg-red-500/15 text-red-500 border border-red-500/20'
                : 'bg-zinc-100 hover:bg-zinc-200 dark:bg-zinc-800/50 dark:hover:bg-zinc-800 text-zinc-400 dark:text-zinc-500 border border-transparent'
            }`}
            title={note.isLocked ? 'Locked details' : 'Lock note draft'}
          >
            {note.isLocked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Main note writing area */}
      <div className="flex-1 overflow-y-auto px-6 py-6 pb-28 no-scrollbar space-y-6">
        {/* Editorial notes title */}
        <input
          type="text"
          value={note.title}
          onChange={handleTitleChange}
          placeholder="New note"
          className="w-full text-2xl md:text-3xl font-extrabold tracking-tight bg-transparent text-zinc-900 dark:text-zinc-100 placeholder-zinc-300 dark:placeholder-zinc-700 focus:outline-none"
        />

        {/* Dynamic attachments container */}
        {note.attachments && note.attachments.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {note.attachments.map((att) => (
              <div
                key={att.id}
                className="group relative bg-zinc-50 dark:bg-zinc-900/60 p-4 border border-zinc-200/60 dark:border-zinc-800/50 rounded-2xl flex flex-col justify-between"
              >
                {/* Remove button */}
                <button
                  onClick={() => handleRemoveAttachment(att.id)}
                  className="absolute top-2.5 right-2.5 w-6 h-6 rounded-full bg-red-950/20 text-red-400 hover:bg-red-500 hover:text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer text-xs"
                >
                  <X className="w-3 h-3" />
                </button>

                {att.type === 'sketch' && (
                  <div className="space-y-2">
                    <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider flex items-center gap-1">
                      <PenTool className="w-3 h-3" /> SKETCH CANVAS
                    </span>
                    <div className="bg-white rounded-xl overflow-hidden p-2 border border-zinc-200/60 max-h-36 flex items-center justify-center">
                      <img src={att.dataUrl} alt={att.title} className="object-contain max-h-32" />
                    </div>
                    <span className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">{att.title}</span>
                  </div>
                )}

                {att.type === 'voice' && (
                  <div className="space-y-3">
                    <span className="text-[10px] font-bold text-[#dfaf6f] uppercase tracking-wider flex items-center gap-1">
                      <Volume2 className="w-3 h-3" /> AUDIO RECORD
                    </span>
                    
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => handleTogglePlayAudio(att.id, att.dataUrl)}
                        className="w-10 h-10 rounded-full bg-[#dfaf6f] hover:bg-[#b8905b] flex items-center justify-center text-black cursor-pointer shadow-md"
                      >
                        {playingAudioId === att.id ? (
                          <Pause className="w-4 h-4" />
                        ) : (
                          <Play className="w-4 h-4 fill-black text-black ml-0.5" />
                        )}
                      </button>
                      
                      <div>
                        <h4 className="text-xs font-bold text-zinc-800 dark:text-zinc-200">{att.title}</h4>
                        <p className="text-[10px] text-zinc-400 font-mono">Duration: {att.duration}s</p>
                      </div>
                    </div>

                    {att.transcription && (
                      <p className="text-[11px] bg-zinc-100 dark:bg-zinc-950/40 border border-zinc-200 dark:border-zinc-800/80 p-2.5 rounded-xl font-sans italic text-zinc-600 dark:text-zinc-400 max-h-24 overflow-y-auto leading-normal">
                        "{att.transcription}"
                      </p>
                    )}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Writing body text area */}
        <textarea
          ref={textareaRef}
          value={note.content}
          onChange={handleContentChange}
          placeholder="Start writing..."
          className={`w-full h-80 bg-transparent text-zinc-800 dark:text-zinc-200 placeholder-zinc-300 dark:placeholder-zinc-800 border-none resize-none focus:outline-none focus:ring-0 leading-relaxed font-sans ${fontClass()}`}
        />

        {/* Inline Tags container */}
        <div className="pt-4 border-t border-zinc-200/50 dark:border-zinc-800/60">
          <div className="flex flex-wrap gap-1.5 items-center">
            {note.tags.map((t) => (
              <span
                key={t}
                className="px-2.5 py-1 bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-400 text-xs font-medium rounded-lg flex items-center gap-1 border border-zinc-200/40 dark:border-zinc-700/30"
              >
                #{t}
                <button
                  onClick={() => handleRemoveTag(t)}
                  className="text-zinc-400 hover:text-white transition-colors cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}

            <form onSubmit={handleAddTag} className="inline-flex gap-1">
              <input
                type="text"
                placeholder="Add tag..."
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                className="px-2.5 py-1 bg-transparent text-xs text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 border border-dashed border-zinc-300 dark:border-zinc-800 rounded-lg focus:outline-none focus:border-zinc-400 w-20 transition-all font-medium"
              />
            </form>
          </div>
        </div>
      </div>

      {/* Floating Sparkles AI system alerts overlay info */}
      <AnimatePresence>
        {isAiProcessing && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 15 }}
            className="absolute bottom-20 left-6 right-6 bg-zinc-900 border border-zinc-800 rounded-2xl p-4 shadow-xl flex items-center gap-3 text-white z-20"
          >
            <Sparkles className="w-5 h-5 text-[#dfaf6f] animate-pulse flex-shrink-0" />
            <span className="text-xs font-medium leading-normal">{aiTipMessage}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom Command Center: Floating Apple Glass Toolbar */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-[90%] max-w-lg z-10 flex justify-between items-center py-3 px-5 rounded-2xl glass-panel-light dark:glass-panel-dark border border-zinc-200/40 dark:border-zinc-800/40 shadow-xl gap-2 mt-4 select-none">
        
        {/* Bold styles insertion templates */}
        <div className="flex gap-1">
          <button
            onClick={() => injectTextMarkup('<strong>', '</strong>')}
            className="p-2.5 text-zinc-500 hover:text-zinc-800 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl transition-all cursor-pointer active:scale-95"
            title="Inject Bold"
          >
            <Bold className="w-4 h-4" />
          </button>
          
          <button
            onClick={() => injectTextMarkup('<em>', '</em>')}
            className="p-2.5 text-zinc-500 hover:text-zinc-800 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl transition-all cursor-pointer active:scale-95"
            title="Inject Italics"
          >
            <Italic className="w-4 h-4" />
          </button>

          <button
            onClick={() => injectTextMarkup('<ul>\n  <li>', '</li>\n</ul>')}
            className="p-2.5 text-zinc-500 hover:text-zinc-800 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl transition-all cursor-pointer active:scale-95"
            title="Inject Lists"
          >
            <List className="w-4 h-4" />
          </button>

          <button
            onClick={() => injectTextMarkup('<ul class="checklist-style">\n  <li><input type="checkbox" /> ', '</li>\n</ul>')}
            className="p-2.5 text-zinc-500 hover:text-zinc-800 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl transition-all cursor-pointer active:scale-95"
            title="Inject Checklist"
          >
            <CheckSquare className="w-4 h-4 animate-bounce" />
          </button>
        </div>

        {/* Dividers */}
        <div className="w-[1px] h-6 bg-zinc-300 dark:bg-zinc-800 self-center mx-1" />

        {/* Freehand canvas draw + voice recorder icons */}
        <div className="flex gap-1">
          <button
            onClick={onTriggerSketch}
            className="p-2.5 text-zinc-500 hover:text-zinc-800 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl transition-all cursor-pointer active:scale-95"
            title="Sketch attachment"
          >
            <PenTool className="w-4 h-4" />
          </button>

          <button
            onClick={onTriggerRecord}
            className="p-2.5 text-zinc-500 hover:text-zinc-800 dark:hover:text-white hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-xl transition-all cursor-pointer haptic-trigger active:scale-95"
            title="Voice Memo Recording"
          >
            <Mic className="w-4 h-4 text-[#dfaf6f]" />
          </button>
        </div>

        <div className="w-[1px] h-6 bg-zinc-300 dark:bg-zinc-800 self-center mx-1" />

        {/* Gemini AI Smart Assistant features popup toggle buttons */}
        <div className="flex gap-1.5">
          <button
            onClick={triggerAiSummarize}
            className="p-2.5 bg-[#dfaf6f]/10 text-[#dfaf6f] rounded-xl hover:bg-[#dfaf6f] hover:text-black transition-all flex items-center gap-1 cursor-pointer text-xs font-bold shadow-sm"
            title="Ask Gemini for Summary note overview"
          >
            <Sparkles className="w-4 h-4 animate-pulse" />
            <span>AI Summarize</span>
          </button>

          <button
            onClick={() => triggerAiImprove('improve')}
            className="p-2.5 text-indigo-400 hover:text-white hover:bg-indigo-950/20 rounded-xl transition-all cursor-pointer"
            title="Ask Gemini to polish layout"
          >
            <span>Polish Draft</span>
          </button>
        </div>

      </div>
    </div>
  );
}
