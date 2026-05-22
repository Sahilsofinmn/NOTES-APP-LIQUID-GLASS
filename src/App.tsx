/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Folder,
  FileText,
  Zap,
  User,
  Briefcase,
  Pin,
  Trash2,
  Settings,
  Search,
  Plus,
  Menu,
  X,
  ChevronLeft,
  Sparkles,
  Smartphone,
  Layers,
  Lock,
  Unlock,
  MoreHorizontal,
  Volume2,
  PenTool,
  HelpCircle,
  CheckSquare,
  Check,
  ChevronRight
} from 'lucide-react';

import { Note, NoteFolder, SyncConfig, AppSettings, Attachment } from './types';
import { INITIAL_FOLDERS, INITIAL_NOTES } from './mockData';
import Onboarding from './components/Onboarding';
import SettingsModal from './components/SettingsModal';
import DrawingCanvas from './components/DrawingCanvas';
import VoiceRecorder from './components/VoiceRecorder';
import LockedNotesModal from './components/LockedNotesModal';
import RichEditor from './components/RichEditor';

export default function App() {
  // Local states with persistent local storage mapping
  const [notes, setNotes] = useState<Note[]>(() => {
    try {
      const saved = localStorage.getItem('ios_notes_v26_notes');
      return saved ? JSON.parse(saved) : INITIAL_NOTES;
    } catch {
      return INITIAL_NOTES;
    }
  });

  const [folders, setFolders] = useState<NoteFolder[]>(() => {
    try {
      const saved = localStorage.getItem('ios_notes_v24_folders');
      return saved ? JSON.parse(saved) : INITIAL_FOLDERS;
    } catch {
      return INITIAL_FOLDERS;
    }
  });

  const [activeNoteId, setActiveNoteId] = useState<string>(() => {
    try {
      const initial = INITIAL_NOTES.find(n => !n.isDeleted && !n.isLocked);
      return initial ? initial.id : '1';
    } catch {
      return '1';
    }
  });

  const [selectedFolderId, setSelectedFolderId] = useState<string>('notes');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentTagFilter, setCurrentTagFilter] = useState<string | null>(null);

  // Layout preference views state
  const [isIPhoneView, setIsIPhoneView] = useState(false);
  const [showMobileSidebar, setShowMobileSidebar] = useState(true); // for mobile view hierarchy navigation

  // Modals / Overlays triggers states
  const [showOnboarding, setShowOnboarding] = useState(() => {
    return !localStorage.getItem('ios_notes_onboard_complete');
  });
  const [showSettings, setShowSettings] = useState(false);
  const [showSketchPad, setShowSketchPad] = useState(false);
  const [showVoiceRecorder, setShowVoiceRecorder] = useState(false);
  const [showSecurityGate, setShowSecurityGate] = useState(false);
  const [securityContext, setSecurityContext] = useState<() => void>(() => {});

  // Passcode unlock security states
  const [unlockedNoteIds, setUnlockedNoteIds] = useState<string[]>([]);

  // System Settings default declarations
  const [appSettings, setAppSettings] = useState<AppSettings>(() => {
    try {
      const saved = localStorage.getItem('ios_notes_settings');
      return saved ? JSON.parse(saved) : {
        theme: 'light',
        fontSize: 'medium',
        paperTexture: true,
        haptics: true,
        passcode: '1234',
        facialAuthEnabled: true
      };
    } catch {
      return {
        theme: 'light',
        fontSize: 'medium',
        paperTexture: true,
        haptics: true,
        passcode: '1234',
        facialAuthEnabled: true
      };
    }
  });

  const [syncConfig, setSyncConfig] = useState<SyncConfig>(() => {
    try {
      const saved = localStorage.getItem('ios_notes_sync');
      return saved ? JSON.parse(saved) : {
        provider: 'none',
        status: 'synced-offline'
      };
    } catch {
      return {
        provider: 'none',
        status: 'synced-offline'
      };
    }
  });

  // Save states to local storage on notes/folders modification
  useEffect(() => {
    localStorage.setItem('ios_notes_v26_notes', JSON.stringify(notes));
  }, [notes]);

  useEffect(() => {
    localStorage.setItem('ios_notes_v24_folders', JSON.stringify(folders));
  }, [folders]);

  useEffect(() => {
    localStorage.setItem('ios_notes_settings', JSON.stringify(appSettings));
    // Apply theme changes inside root element
    const root = document.documentElement;
    if (appSettings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [appSettings]);

  useEffect(() => {
    localStorage.setItem('ios_notes_sync', JSON.stringify(syncConfig));
  }, [syncConfig]);

  // Sync animation simulation triggers automatically if connected
  useEffect(() => {
    if (syncConfig.provider !== 'none') {
      const interval = setInterval(() => {
        setSyncConfig(prev => ({
          ...prev,
          status: 'syncing'
        }));
        setTimeout(() => {
          setSyncConfig(prev => ({
            ...prev,
            status: 'synced',
            lastSyncedAt: new Date().toISOString()
          }));
        }, 1500);
      }, 35000); // sync every 35s

      return () => clearInterval(interval);
    }
  }, [syncConfig.provider]);

  // Actions handlers
  const handleOnboardingComplete = () => {
    localStorage.setItem('ios_notes_onboard_complete', 'true');
    setShowOnboarding(false);
  };

  const activeNote = notes.find((n) => n.id === activeNoteId) || notes[0];

  // Creates fresh untitled document
  const handleCreateNewNote = (folderId: string = 'notes') => {
    const fresh: Note = {
      id: `note-${Date.now()}`,
      title: '',
      content: '<div>Start putting thoughts here...</div>',
      folderId: folders.some(f => f.id === folderId) ? folderId : 'notes',
      isPinned: false,
      isLocked: false,
      isDeleted: false,
      tags: [],
      attachments: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    setNotes((prev) => [fresh, ...prev]);
    setActiveNoteId(fresh.id);
    setShowMobileSidebar(false); // directly focus working area on mobile
  };

  // Directory creations
  const handleCreateNewFolder = () => {
    const name = prompt('Enter folder designation:');
    if (!name || !name.trim()) return;

    const freshFolder: NoteFolder = {
      id: `folder-${Date.now()}`,
      name: name.trim(),
      icon: 'Folder'
    };

    setFolders((prev) => [...prev, freshFolder]);
  };

  // Safely toggles lock flags but forces passcode gate validation first
  const handleRequestLockNote = (noteId: string) => {
    const target = notes.find(n => n.id === noteId);
    if (!target) return;

    if (target.isLocked) {
      // Unlock: Require security credentials
      setSecurityContext(() => () => {
        setNotes(prev => prev.map(n => n.id === noteId ? { ...n, isLocked: false } : n));
        setShowSecurityGate(false);
      });
      setShowSecurityGate(true);
    } else {
      // Locking is safe instantly
      setNotes(prev => prev.map(n => n.id === noteId ? { ...n, isLocked: true } : n));
    }
  };

  // General unlock challenge before reading sensitive lock fields
  const handleCheckLockedAccess = (noteId: string, action: () => void) => {
    if (unlockedNoteIds.includes(noteId)) {
      action();
    } else {
      setSecurityContext(() => () => {
        setUnlockedNoteIds(prev => [...prev, noteId]);
        setShowSecurityGate(false);
        action();
      });
      setShowSecurityGate(true);
    }
  };

  // Permanently or Soft-deletes documents
  const handleDeleteNote = (noteId: string) => {
    const target = notes.find(n => n.id === noteId);
    if (!target) return;

    if (target.isDeleted) {
      // Permanently purge from recently deleted
      setNotes((prev) => prev.filter((n) => n.id !== noteId));
      if (activeNoteId === noteId) {
        const remaining = notes.filter(n => n.id !== noteId && n.isDeleted);
        setActiveNoteId(remaining.length > 0 ? remaining[0].id : '');
      }
    } else {
      // Soft-delete to trash folders
      setNotes((prev) =>
        prev.map((n) =>
          n.id === noteId ? { ...n, isDeleted: true, deletedAt: new Date().toISOString() } : n
        )
      );
      if (activeNoteId === noteId) {
        const remaining = notes.filter(n => n.id !== noteId && !n.isDeleted);
        setActiveNoteId(remaining.length > 0 ? remaining[0].id : '');
      }
    }
  };

  // Force restore soft trashed records
  const handleRestoreNote = (noteId: string) => {
    setNotes(prev => prev.map(n => n.id === noteId ? { ...n, isDeleted: false, deletedAt: undefined } : n));
  };

  // Attaching Sketches
  const handleSaveSketch = (dataUrl: string) => {
    if (!activeNote) return;
    const attachment: Attachment = {
      id: `sketch-${Date.now()}`,
      type: 'sketch',
      title: 'Freehand Canvas Diagram',
      dataUrl
    };

    onUpdateNote({
      ...activeNote,
      attachments: [...(activeNote.attachments || []), attachment]
    });
  };

  // Attaching Voice Memos
  const handleSaveVoice = (voice: Attachment) => {
    if (!activeNote) return;
    onUpdateNote({
      ...activeNote,
      attachments: [...(activeNote.attachments || []), voice]
    });
  };

  const onUpdateNote = (modifiedVal: Note) => {
    setNotes((prev) => prev.map((n) => (n.id === modifiedVal.id ? modifiedVal : n)));
  };

  // Tag list generator to build filters dynamically
  const allTags = Array.from(new Set(notes.flatMap(n => n.tags || [])));

  // Folder Icon maps
  const getFolderIcon = (iconName: string) => {
    switch (iconName) {
      case 'FileText': return <FileText className="w-4.5 h-4.5 text-[#dfaf6f]" />;
      case 'Zap': return <Zap className="w-4.5 h-4.5 text-orange-500" />;
      case 'Briefcase': return <Briefcase className="w-4.5 h-4.5 text-blue-500" />;
      case 'User': return <User className="w-4.5 h-4.5 text-emerald-500" />;
      case 'Pin': return <Pin className="w-4.5 h-4.5 text-[#dfaf6f]" />;
      case 'Trash2': return <Trash2 className="w-4.5 h-4.5 text-red-500" />;
      default: return <Folder className="w-4.5 h-4.5 text-[#dfaf6f]" />;
    }
  };

  // Directories counts filters
  const getFolderCount = (fId: string) => {
    if (fId === 'all') return notes.filter(n => !n.isDeleted).length;
    if (fId === 'notes') return notes.filter(n => !n.isDeleted && n.folderId === 'notes').length;
    if (fId === 'quick') return notes.filter(n => !n.isDeleted && n.folderId === 'quick').length;
    if (fId === 'deleted') return notes.filter(n => n.isDeleted).length;
    return notes.filter(n => !n.isDeleted && n.folderId === fId).length;
  };

  // Filter notes computed list
  const filteredNotes = notes.filter((n) => {
    // Search query matches title or tags
    const matchesSearch =
      n.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
      n.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));

    if (!matchesSearch) return false;

    // Recently deleted separation
    if (selectedFolderId === 'deleted') {
      return n.isDeleted;
    }
    if (n.isDeleted) return false;

    // Folder matching
    if (selectedFolderId === 'all') return true;
    if (selectedFolderId === 'notes' && n.folderId === 'notes') return true;
    if (selectedFolderId === 'quick' && n.folderId === 'quick') return true;

    // Custom folder match
    if (['all', 'notes', 'quick', 'deleted'].includes(selectedFolderId)) {
      return false; // not matched system categories
    }
    return n.folderId === selectedFolderId;
  }).filter((n) => {
    // Selective Tag Filters matches
    if (currentTagFilter) return n.tags.includes(currentTagFilter);
    return true;
  });

  // Pin partition
  const pinnedNotesList = filteredNotes.filter(n => n.isPinned);
  const unpinnedNotesList = filteredNotes.filter(n => !n.isPinned);

  return (
    <div className={`min-h-screen relative flex flex-col justify-between ${
      appSettings.theme === 'dark' ? 'bg-zinc-950 text-white' : 'bg-zinc-100 text-[#1c1c1e]'
    }`}>
      
      {/* Absolute Dynamic Background Paper Fiber layers */}
      {appSettings.paperTexture && (
        <div className={`absolute inset-0 pointer-events-none select-none opacity-45 dark:opacity-[0.03] z-0 ${
          appSettings.theme === 'dark' ? 'paper-dark' : 'paper-light'
        }`} />
      )}

      {/* Global Header Bar */}
      <header className="px-6 py-4 border-b border-zinc-200/50 dark:border-zinc-800/60 flex justify-between items-center z-10 glass-panel-light dark:glass-panel-dark">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-orange-500/10 border border-orange-500/25 flex items-center justify-center text-orange-500 shadow-sm animate-pulse">
            <CheckSquare className="w-5 h-5 text-[#dfaf6f]" />
          </div>
          <div>
            <h1 className="text-sm font-extrabold tracking-tight">iOS Notes OS</h1>
            <p className="text-[10px] font-mono text-zinc-400">Offline-first Core v26</p>
          </div>
        </div>

        {/* Global Layout preferences Toggles */}
        <div className="flex items-center gap-3">
          {/* Theme badge visualizers */}
          <div className="hidden md:flex items-center gap-1.5 px-3 py-1 bg-zinc-200/50 dark:bg-zinc-900 border border-zinc-300/30 dark:border-zinc-800 rounded-full select-none text-[10px] font-mono font-bold tracking-wider uppercase text-zinc-400">
            {syncConfig.provider !== 'none' ? (
              <>
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                <span className="text-emerald-500">{syncConfig.provider} online</span>
              </>
            ) : (
              <>
                <div className="w-2 h-2 rounded-full bg-amber-500" />
                <span>local offline db</span>
              </>
            )}
          </div>

          <button
            onClick={() => setIsIPhoneView(!isIPhoneView)}
            className="px-3 py-2 bg-zinc-200/60 dark:bg-zinc-900 border border-zinc-300/50 dark:border-zinc-800 text-xs font-semibold rounded-full flex items-center gap-1.5 transition-colors cursor-pointer text-zinc-600 dark:text-zinc-300 hover:bg-[#dfaf6f] hover:text-black hover:border-transparent active:scale-95 shadow-sm"
          >
            <Smartphone className="w-4 h-4" />
            <span>{isIPhoneView ? 'Fluid Screen' : 'Simulate iPhone'}</span>
          </button>

          <button
            onClick={() => setShowSettings(true)}
            className="p-2 bg-zinc-200/60 dark:bg-zinc-900 border border-zinc-300/50 dark:border-zinc-800 rounded-full transition-colors cursor-pointer text-zinc-600 dark:text-zinc-300 hover:bg-[#dfaf6f] hover:text-black hover:border-transparent active:scale-95 shadow-sm"
            title="System Preferences"
          >
            <Settings className="w-4.5 h-4.5" />
          </button>
        </div>
      </header>

      {/* Primary Workspace Panel */}
      <main className="flex-1 w-full mx-auto max-w-[1550px] px-0 md:px-4 py-0 md:py-4 flex justify-center items-stretch overflow-hidden z-10 select-none">
        
        {/* VIEW TYPE 1: iPhone Frame Simulated Wrapper */}
        {isIPhoneView ? (
          <div className="w-full max-w-[395px] h-[780px] bg-black rounded-[56px] border-[12px] border-zinc-800 shadow-2xl relative overflow-hidden flex flex-col justify-between my-2 mx-auto ring-4 ring-zinc-900">
            
            {/* Dynamic island glass panel */}
            <div className="absolute top-2 left-1/2 -translate-x-1/2 w-28 h-7 bg-black rounded-full z-40 flex justify-between px-3 items-center text-white/50 text-[10px]">
              <div className="w-2 h-2 rounded-full bg-blue-600" />
              <div className="w-10 h-2 bg-zinc-900 rounded-full" />
            </div>

            {/* Simulated iPhone battery status bars */}
            <div className="h-10 bg-[#faf8f5]/90 dark:bg-zinc-950/95 flex justify-between items-end px-7 pb-1 text-[11px] font-sans font-semibold text-zinc-800 dark:text-zinc-100 select-none z-30 border-b border-zinc-200/20">
              <span>9:41 AM</span>
              <div className="flex items-center gap-1.5">
                <span>5G</span>
                <div className="w-5 h-2.5 bg-zinc-800 dark:bg-zinc-400 rounded-sm p-0.5 border border-zinc-400">
                  <div className="w-full h-full bg-[#dfaf6f] rounded-2xs" />
                </div>
              </div>
            </div>

            {/* Simulated Frame Screen Content */}
            <div className={`flex-1 relative flex overflow-hidden ${
              appSettings.theme === 'dark' ? 'bg-zinc-950' : 'bg-[#faf8f5]'
            }`}>
              {/* Sliding screen navigation stack based on active sidebar views states */}
              <AnimatePresence mode="wait">
                {showMobileSidebar ? (
                  // Screen A: Folders Index and Notes list
                  <motion.div
                    key="mobile-sidebar"
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -10 }}
                    className="absolute inset-0 flex flex-col h-full overflow-hidden"
                  >
                    {/* Header */}
                    <div className="px-5 pt-4 pb-2 flex justify-between items-center text-[#dfaf6f] font-semibold text-sm">
                      <span className="text-xl font-extrabold tracking-tight text-zinc-900 dark:text-zinc-100">iCloud Folders</span>
                      <button
                        onClick={handleCreateNewFolder}
                        className="p-1.5 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl cursor-pointer"
                        title="Add fold layout"
                      >
                        <Plus className="w-4.5 h-4.5" />
                      </button>
                    </div>

                    {/* Search frame */}
                    <div className="px-5 py-2">
                      <div className="relative">
                        <Search className="absolute left-3.5 top-3 w-4 h-4 text-zinc-500" />
                        <input
                          type="text"
                          placeholder="Search title, content, tags..."
                          value={searchQuery}
                          onChange={(e) => setSearchQuery(e.target.value)}
                          className="w-full py-2.5 pl-10 pr-4 bg-zinc-100 dark:bg-zinc-900 border border-zinc-200/50 dark:border-zinc-800 rounded-2xl text-xs placeholder-zinc-500 text-zinc-800 dark:text-zinc-100 focus:outline-none"
                        />
                      </div>
                    </div>

                    {/* Folders selector slider list */}
                    <div className="flex-1 overflow-y-auto px-5 py-2 space-y-1 no-scrollbar">
                      {folders.map((f) => (
                        <button
                          key={f.id}
                          onClick={() => setSelectedFolderId(f.id)}
                          className={`w-full py-2.5 px-3.5 rounded-xl text-left text-xs font-bold transition-all flex justify-between items-center cursor-pointer ${
                            selectedFolderId === f.id
                              ? 'bg-[#dfaf6f]/15 text-[#dfaf6f] border border-[#dfaf6f]/25'
                              : 'text-zinc-500 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-900 border border-transparent'
                          }`}
                        >
                          <div className="flex gap-2.5 items-center">
                            {getFolderIcon(f.icon)}
                            <span>{f.name}</span>
                          </div>
                          <span className="text-[10px] font-mono opacity-60 bg-zinc-200/50 dark:bg-zinc-800/80 px-2 py-0.5 rounded-md">
                            {getFolderCount(f.id)}
                          </span>
                        </button>
                      ))}

                      {/* Display tag filters if any */}
                      {allTags.length > 0 && (
                        <div className="pt-4 space-y-1.5">
                          <label className="text-2xs font-mono tracking-widest text-zinc-500 uppercase px-3.5">Tags Filter</label>
                          <div className="flex flex-wrap gap-1.5 px-3.5">
                            {allTags.map((tag) => (
                              <button
                                key={tag}
                                onClick={() => setCurrentTagFilter(currentTagFilter === tag ? null : tag)}
                                className={`px-2.5 py-1 rounded-full text-[10px] font-bold cursor-pointer transition-colors ${
                                  currentTagFilter === tag
                                    ? 'bg-[#dfaf6f] text-black shadow-sm'
                                    : 'bg-zinc-100 dark:bg-zinc-900 border border-zinc-200/50 dark:border-zinc-800 text-zinc-500'
                                }`}
                              >
                                #{tag}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Notes Item Cards Drawer List for simulated preview */}
                    <div className="h-56 border-t border-zinc-200/60 dark:border-zinc-800/80 overflow-y-auto bg-zinc-50 dark:bg-zinc-950/40 p-4 space-y-2 no-scrollbar">
                      <div className="flex justify-between items-center mb-1 text-xs font-extrabold text-zinc-400">
                        <span>Notes List</span>
                        <HelpCircle className="w-3.5 h-3.5" />
                      </div>

                      {filteredNotes.length === 0 ? (
                        <div className="text-center py-6 text-2xs text-zinc-400">No notes in folder</div>
                      ) : (
                        filteredNotes.map((n) => (
                          <div
                            key={n.id}
                            onClick={() => {
                              if (n.isLocked) {
                                handleCheckLockedAccess(n.id, () => {
                                  setActiveNoteId(n.id);
                                  setShowMobileSidebar(false);
                                });
                              } else {
                                setActiveNoteId(n.id);
                                setShowMobileSidebar(false);
                              }
                            }}
                            className={`p-3.5 rounded-2xl border text-left cursor-pointer transition-all ${
                              activeNoteId === n.id
                                ? 'bg-white dark:bg-zinc-900 border-[#dfaf6f]/40 shadow-sm'
                                : 'bg-white dark:bg-zinc-900/60 border-zinc-200/40 dark:border-zinc-800/40'
                            }`}
                          >
                            <div className="flex justify-between items-start">
                              <h4 className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100 tracking-tight truncate flex-1 leading-tight">
                                {n.title || <em>Untitled draft</em>}
                              </h4>
                              {n.isLocked && <Lock className="w-3 h-3 text-red-500 ml-1.5 flex-shrink-0" />}
                              {n.isPinned && <Layers className="w-3 h-3 text-[#dfaf6f] ml-1.5 flex-shrink-0" />}
                            </div>

                            <p className="text-[10px] text-zinc-500 dark:text-zinc-400 line-clamp-1 mt-1 leading-normal">
                              {n.content.replace(/<[^>]*>/g, '').substring(0, 45)}
                            </p>

                            <div className="mt-2.5 flex justify-between items-center">
                              <span className="text-[9px] text-zinc-400 font-mono">
                                {new Date(n.updatedAt).toLocaleDateString()}
                              </span>
                              
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleDeleteNote(n.id);
                                }}
                                className="p-1 text-zinc-600 hover:text-red-500 cursor-pointer"
                                title="Delete memo"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                    {/* Bottom toolbar inside mobile folder scope screen */}
                    <div className="h-14 border-t border-zinc-200/50 dark:border-zinc-800/80 px-6 flex justify-between items-center bg-zinc-50/90 dark:bg-zinc-950/90 backdrop-blur-md">
                      <span className="text-[10px] text-zinc-500 font-mono">
                        {notes.length} Total notes sync
                      </span>
                      <button
                        onClick={() => handleCreateNewNote(selectedFolderId)}
                        className="p-3 bg-[#dfaf6f] hover:bg-[#b8905b] text-black font-bold rounded-full shadow-md cursor-pointer haptic-trigger"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>

                  </motion.div>
                ) : (
                  // Screen B: Mobile Rich Text Note Canvas Editor and attachments tools
                  <motion.div
                    key="mobile-editor"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                    className="absolute inset-0 flex flex-col h-full bg-[#faf8f5] dark:bg-zinc-950"
                  >
                    {/* Back header bar option */}
                    <div className="h-12 border-b border-zinc-200/50 dark:border-zinc-800/80 px-3.5 flex justify-between items-center bg-neutral-100/40 dark:bg-zinc-900/10">
                      <button
                        onClick={() => setShowMobileSidebar(true)}
                        className="text-xs text-[#dfaf6f] hover:text-[#b8905b] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <ChevronLeft className="w-4.5 h-4.5 animate-pulse" /> iCloud Folders
                      </button>

                      <div className="flex gap-2">
                        {activeNote && activeNote.isDeleted && (
                          <button
                            onClick={() => handleRestoreNote(activeNote.id)}
                            className="px-3 py-1 bg-emerald-500 text-black text-[10px] font-bold rounded-full hover:bg-white transition-colors cursor-pointer"
                          >
                            Restore note
                          </button>
                        )}
                        <span className="text-[10px] text-zinc-500 italic">Editing Note</span>
                      </div>
                    </div>

                    {/* Real active edit workspace mapping */}
                    {activeNote ? (
                      <RichEditor
                        note={activeNote}
                        onUpdateNote={onUpdateNote}
                        onTriggerSketch={() => setShowSketchPad(true)}
                        onTriggerRecord={() => setShowVoiceRecorder(true)}
                        onTriggerLock={() => handleRequestLockNote(activeNote.id)}
                        settings={appSettings}
                      />
                    ) : (
                      <div className="flex-1 flex items-center justify-center text-xs text-zinc-500 font-medium">Select dynamic templates</div>
                    )}

                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Simulated iPhone Home bar indicator screen */}
            <div className="h-6 bg-[#faf8f5]/95 dark:bg-zinc-950/95 flex justify-center items-center z-30">
              <div className="w-32 h-1.5 bg-zinc-800 dark:bg-zinc-400 rounded-full" />
            </div>

          </div>
        ) : (
          // VIEW TYPE 2: Full responsive layout (adaptable iPad / macOS style dashboard)
          <div className="flex-1 rounded-[28px] overflow-hidden border border-zinc-200/50 dark:border-zinc-800/50 bg-white/70 dark:bg-zinc-900/30 backdrop-blur-xl shadow-2xl flex max-h-[780px] h-[780px]">
            
            {/* COLUMN 1: Folders Directory Selector sidebar (left) */}
            <div className="w-56 bg-zinc-50/50 dark:bg-zinc-950/40 p-5 border-r border-zinc-200/50 dark:border-zinc-800/50 flex flex-col justify-between hidden md:flex">
              <div className="space-y-4">
                <div className="flex justify-between items-center text-[#dfaf6f] font-semibold text-xs tracking-wider uppercase px-2 font-bold mt-1">
                  <span>Folder Groups</span>
                  <button
                    onClick={handleCreateNewFolder}
                    className="p-1 hover:bg-zinc-200 dark:hover:bg-zinc-900 text-zinc-500 hover:text-[#dfaf6f] rounded-lg cursor-pointer"
                    title="New folder directory"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <div className="space-y-1 no-scrollbar overflow-y-auto max-h-[300px]">
                  {folders.map((f) => (
                    <button
                      key={f.id}
                      onClick={() => {
                        setSelectedFolderId(f.id);
                        setCurrentTagFilter(null);
                      }}
                      className={`w-full py-2 px-3 rounded-xl text-left text-xs font-bold transition-all flex justify-between items-center cursor-pointer ${
                        selectedFolderId === f.id
                          ? 'bg-[#dfaf6f]/15 text-[#dfaf6f]'
                          : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white hover:bg-zinc-100/50 dark:hover:bg-zinc-900/50'
                      }`}
                    >
                      <div className="flex gap-2 items-center">
                        {getFolderIcon(f.icon)}
                        <span>{f.name}</span>
                      </div>
                      <span className="text-[10px] font-mono opacity-50 bg-zinc-200/50 dark:bg-zinc-800/50 px-2 py-0.5 rounded-md">
                        {getFolderCount(f.id)}
                      </span>
                    </button>
                  ))}
                </div>

                {/* Display tag filters if any */}
                {allTags.length > 0 && (
                  <div className="pt-2">
                    <label className="text-2xs font-mono tracking-widest text-zinc-500 uppercase px-2.5">Tag Indexes</label>
                    <div className="flex flex-wrap gap-1 px-1 mt-2.5 max-h-40 overflow-y-auto no-scrollbar">
                      {allTags.map((tag) => (
                        <button
                          key={tag}
                          onClick={() => setCurrentTagFilter(currentTagFilter === tag ? null : tag)}
                          className={`px-2.5 py-1 rounded-full text-[10px] font-bold cursor-pointer transition-colors ${
                            currentTagFilter === tag
                              ? 'bg-[#dfaf6f] text-black shadow-sm'
                              : 'bg-zinc-100 dark:bg-zinc-900/60 border border-zinc-200/50 dark:border-zinc-800 text-zinc-500 hover:text-zinc-800 dark:hover:text-white'
                          }`}
                        >
                          #{tag}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* iCloud accounts setup row indicator info */}
              <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800/50 px-2 space-y-1">
                <span className="text-[10px] text-zinc-400 font-semibold block uppercase tracking-wider">Storage State</span>
                <p className="text-[10px] text-zinc-500 font-mono">
                  {notes.length} Active index logs
                </p>
              </div>
            </div>

            {/* COLUMN 2: Notes List Cards Row Selection panel (middle) */}
            <div className="w-72 bg-white/50 dark:bg-zinc-950/20 border-r border-zinc-200/50 dark:border-zinc-800/50 flex flex-col justify-between">
              
              {/* Search text inputs */}
              <div className="p-4 border-b border-zinc-200/50 dark:border-zinc-800/50 space-y-3.5">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-extrabold tracking-tight">Notes Directory</span>
                  <button
                    onClick={() => handleCreateNewNote(selectedFolderId)}
                    className="p-1.5 bg-[#dfaf6f] hover:bg-[#b8905b] text-black font-bold rounded-xl shadow-md cursor-pointer animate-pulse"
                    title="Add document card"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <div className="relative">
                  <Search className="absolute left-3 top-3 w-4 h-4 text-zinc-500" />
                  <input
                    type="text"
                    placeholder="Search file, tag, checks..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full py-2.5 pl-9 pr-3 bg-zinc-100/70 dark:bg-zinc-950/40 border border-zinc-200/60 dark:border-zinc-800/60 rounded-xl text-xs placeholder-zinc-500 text-zinc-800 dark:text-zinc-100 focus:outline-none focus:border-[#dfaf6f]/40"
                  />
                </div>
              </div>

              {/* Cards scrolling frame */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3.5 no-scrollbar bg-neutral-50/25 dark:bg-transparent">
                {filteredNotes.length === 0 ? (
                  <div className="text-center py-20 text-xs text-zinc-400 font-medium">No notes match filter</div>
                ) : (
                  <>
                    {/* Render Pinned Section */}
                    {pinnedNotesList.length > 0 && (
                      <div className="space-y-1.5 pb-2.5 border-b border-zinc-200/30 dark:border-zinc-800/30">
                        <span className="text-[10px] font-extrabold tracking-wider text-zinc-400 block uppercase ml-1">PINNED NOTES</span>
                        {pinnedNotesList.map((n) => (
                          <div
                            key={n.id}
                            onClick={() => {
                              if (n.isLocked) {
                                handleCheckLockedAccess(n.id, () => setActiveNoteId(n.id));
                              } else {
                                setActiveNoteId(n.id);
                              }
                            }}
                            className={`p-3.5 rounded-2xl border text-left cursor-pointer transition-all ${
                              activeNoteId === n.id
                                ? 'bg-white dark:bg-zinc-900 border-[#dfaf6f]/55 shadow-sm'
                                : 'bg-white dark:bg-zinc-900/40 border-zinc-200/40 dark:border-zinc-800/40 hover:bg-white/80 dark:hover:bg-zinc-900/60'
                            }`}
                          >
                            <div className="flex justify-between items-start">
                              <h4 className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100 tracking-tight truncate flex-1 leading-tight">
                                {n.title || <em>Untitled draft</em>}
                              </h4>
                              {n.isLocked && <Lock className="w-3 h-3 text-red-500 ml-1.5 flex-shrink-0" />}
                              <Layers className="w-3 h-3 text-[#dfaf6f] ml-1.5 flex-shrink-0" />
                            </div>

                            <p className="text-[10px] text-zinc-400 dark:text-zinc-500 line-clamp-1 mt-1 leading-normal">
                              {n.content.replace(/<[^>]*>/g, '').substring(0, 45)}
                            </p>

                            <div className="mt-2.5 flex justify-between items-end">
                              <span className="text-[9px] text-zinc-400 font-mono">
                                {new Date(n.updatedAt).toLocaleDateString()}
                              </span>

                              <div className="flex gap-2">
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteNote(n.id);
                                  }}
                                  className="p-1 text-zinc-400 hover:text-red-500 cursor-pointer"
                                  title="Delete memo"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Standard Notes Lists */}
                    {unpinnedNotesList.map((n) => (
                      <div
                        key={n.id}
                        onClick={() => {
                          if (n.isLocked) {
                            handleCheckLockedAccess(n.id, () => setActiveNoteId(n.id));
                          } else {
                            setActiveNoteId(n.id);
                          }
                        }}
                        className={`p-3.5 rounded-2xl border text-left cursor-pointer transition-all ${
                          activeNoteId === n.id
                            ? 'bg-white dark:bg-zinc-900 border-[#dfaf6f]/55 shadow-sm'
                            : 'bg-white dark:bg-zinc-900/40 border-zinc-200/40 dark:border-zinc-800/40 hover:bg-white/80 dark:hover:bg-zinc-900/60'
                        }`}
                      >
                        <div className="flex justify-between items-start">
                          <h4 className="text-xs font-extrabold text-zinc-900 dark:text-zinc-100 tracking-tight truncate flex-1 leading-tight">
                            {n.title || <em>Untitled draft</em>}
                          </h4>
                          {n.isLocked && <Lock className="w-3 h-3 text-red-500 ml-1.5" />}
                        </div>

                        <p className="text-[10px] text-zinc-400 dark:text-zinc-500 line-clamp-1 mt-1 leading-normal">
                          {n.content.replace(/<[^>]*>/g, '').substring(0, 45)}
                        </p>

                        <div className="mt-2.5 flex justify-between items-end">
                          <span className="text-[9px] text-zinc-400 font-mono">
                            {new Date(n.updatedAt).toLocaleDateString()}
                          </span>

                          <div className="flex gap-2">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteNote(n.id);
                              }}
                              className="p-1 text-zinc-400 hover:text-red-500 cursor-pointer"
                              title="Delete memo"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </>
                )}
              </div>

              {/* Status bar */}
              <div className="h-12 border-t border-zinc-200/50 dark:border-zinc-800/50 px-4 flex justify-between items-center text-[10px] text-zinc-500 font-mono select-none bg-zinc-50/20">
                <span>Folder: {selectedFolderId}</span>
                <span>{filteredNotes.length} matching logs</span>
              </div>
            </div>

            {/* COLUMN 3: Note Editor content panel (right) */}
            <div className="flex-1 overflow-hidden flex flex-col justify-between">
              
              {/* Optional restoration bar if viewing transhed note */}
              {activeNote && activeNote.isDeleted && (
                <div className="px-6 py-2.5 bg-red-500/10 border-b border-red-500/20 text-xs font-bold text-red-400 flex justify-between items-center">
                  <span>Note is soft-trashed. Restore to edit or create tags.</span>
                  <button
                    onClick={() => handleRestoreNote(activeNote.id)}
                    className="px-3 py-1 bg-[#dfaf6f] text-black font-semibold rounded-lg hover:bg-white cursor-pointer"
                  >
                    Restore from Trash
                  </button>
                </div>
              )}

              {activeNote ? (
                <RichEditor
                  note={activeNote}
                  onUpdateNote={onUpdateNote}
                  onTriggerSketch={() => setShowSketchPad(true)}
                  onTriggerRecord={() => setShowVoiceRecorder(true)}
                  onTriggerLock={() => handleRequestLockNote(activeNote.id)}
                  settings={appSettings}
                />
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-zinc-500 text-center p-6 bg-zinc-100/5 dark:bg-transparent">
                  <CheckSquare className="w-14 h-14 text-zinc-400 animate-pulse mb-3" />
                  <h3 className="font-bold text-sm">Select notes or create documents</h3>
                  <p className="text-xs text-zinc-500 max-w-xs leading-normal mt-1">Tap the add button in the middle column directory or folders sidebar list to add new document structures.</p>
                </div>
              )}
            </div>

          </div>
        )}

      </main>

      {/* MODAL OVERLAYS (Onboarding slides, Canvas sketch drawings pad, Voice memos recorder, Security biometric lock keys, Preferences setting modal) */}
      
      {/* Onboarding Trigger panel */}
      {showOnboarding && (
        <Onboarding onComplete={handleOnboardingComplete} />
      )}

      {/* Preference Controls modal Settings */}
      <AnimatePresence>
        {showSettings && (
          <SettingsModal
            settings={appSettings}
            syncConfig={syncConfig}
            onUpdateSettings={setAppSettings}
            onUpdateSync={setSyncConfig}
            onClose={() => setShowSettings(false)}
          />
        )}
      </AnimatePresence>

      {/* Freehand sketch drawing overlay Canvas */}
      <AnimatePresence>
        {showSketchPad && (
          <DrawingCanvas
            onSave={handleSaveSketch}
            onClose={() => setShowSketchPad(false)}
          />
        )}
      </AnimatePresence>

      {/* Voice brainstorm recording visualizer panel */}
      <AnimatePresence>
        {showVoiceRecorder && (
          <VoiceRecorder
            noteContext={activeNote ? activeNote.content.replace(/<[^>]*>/g, '') : ''}
            onSaveAttachment={handleSaveVoice}
            onClose={() => setShowVoiceRecorder(false)}
          />
        )}
      </AnimatePresence>

      {/* Biometric Scan Keypad Security validation gate lock dialog */}
      <AnimatePresence>
        {showSecurityGate && (
          <LockedNotesModal
            correctPasscode={appSettings.passcode}
            onSuccess={securityContext}
            onClose={() => setShowSecurityGate(false)}
          />
        )}
      </AnimatePresence>

      {/* Fine Apple copyright signature line */}
      <footer className="py-3 px-6 text-center select-none z-10 z-0">
        <p className="text-[10px] text-zinc-400 tracking-wide font-mono">
          Designed by Google AI Studio Builder • Coupled under client iCloud specifications
        </p>
      </footer>

    </div>
  );
}
