/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sliders,
  Type,
  ToggleLeft,
  ToggleRight,
  ShieldAlert,
  CloudLightning,
  Sparkles,
  User,
  LogOut,
  Settings,
  X,
  Volume2,
  FileText
} from 'lucide-react';
import { AppSettings, SyncConfig } from '../types';

interface SettingsModalProps {
  settings: AppSettings;
  syncConfig: SyncConfig;
  onUpdateSettings: (s: AppSettings) => void;
  onUpdateSync: (s: SyncConfig) => void;
  onClose: () => void;
}

export default function SettingsModal({
  settings,
  syncConfig,
  onUpdateSettings,
  onUpdateSync,
  onClose,
}: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<'ui' | 'security' | 'sync'>('ui');
  const [pinInput, setPinInput] = useState('');
  const [message, setMessage] = useState('');
  const [syncEmail, setSyncEmail] = useState('shahidvlog2002@gmail.com');

  const handleToggleHaptics = () => {
    onUpdateSettings({ ...settings, haptics: !settings.haptics });
    if (!settings.haptics && navigator.vibrate) {
      navigator.vibrate(30); // simulate interactive touch tick
    }
  };

  const handleToggleTexture = () => {
    onUpdateSettings({ ...settings, paperTexture: !settings.paperTexture });
  };

  const handleFontSizeChange = (sz: 'small' | 'medium' | 'large' | 'extra-large') => {
    onUpdateSettings({ ...settings, fontSize: sz });
  };

  const handleThemeChange = (th: 'light' | 'dark' | 'glass') => {
    onUpdateSettings({ ...settings, theme: th });
  };

  const handleSavePin = () => {
    if (pinInput.length !== 4 || isNaN(Number(pinInput))) {
      setMessage('PIN must be exactly 4 digits');
      return;
    }
    onUpdateSettings({ ...settings, passcode: pinInput });
    setPinInput('');
    setMessage('Security PIN changed successfully!');
    setTimeout(() => setMessage(''), 2500);
  };

  const handleConnectSync = (provider: 'icloud' | 'gmail') => {
    onUpdateSync({
      provider,
      email: syncEmail,
      status: 'synced',
      lastSyncedAt: new Date().toISOString(),
    });
  };

  const handleDisconnectSync = () => {
    onUpdateSync({
      provider: 'none',
      status: 'synced-offline',
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/75 backdrop-blur-md p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="w-full max-w-xl bg-zinc-900 border border-zinc-800 rounded-[32px] overflow-hidden shadow-2xl text-white flex flex-col md:flex-row h-[500px]"
      >
        {/* Sidebar tabs */}
        <div className="w-full md:w-1/3 bg-zinc-950/40 p-5 border-b md:border-b-0 md:border-r border-zinc-800 flex flex-col justify-between">
          <div className="space-y-2 mt-4">
            <span className="text-xs uppercase tracking-widest text-[#dfaf6f] font-bold px-3">
              PREFERENCES
            </span>
            <button
              onClick={() => setActiveTab('ui')}
              className={`w-full text-left px-3.5 py-2.5 rounded-xl transition-all text-sm font-semibold flex items-center gap-2 cursor-pointer ${
                activeTab === 'ui' ? 'bg-[#dfaf6f]/15 text-[#dfaf6f]' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Sliders className="w-4 h-4" /> Material & Canvas
            </button>
            <button
              onClick={() => setActiveTab('security')}
              className={`w-full text-left px-3.5 py-2.5 rounded-xl transition-all text-sm font-semibold flex items-center gap-2 cursor-pointer ${
                activeTab === 'security' ? 'bg-[#dfaf6f]/15 text-[#dfaf6f]' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <ShieldAlert className="w-4 h-4" /> Security & PINs
            </button>
            <button
              onClick={() => setActiveTab('sync')}
              className={`w-full text-left px-3.5 py-2.5 rounded-xl transition-all text-sm font-semibold flex items-center gap-2 cursor-pointer ${
                activeTab === 'sync' ? 'bg-[#dfaf6f]/15 text-[#dfaf6f]' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <CloudLightning className="w-4 h-4" /> Cloud Sync
            </button>
          </div>

          <div className="hidden md:flex items-center gap-1.5 px-3">
            <Settings className="w-5.5 h-5.5 text-zinc-600 animate-spin" />
            <span className="text-xs text-zinc-500 font-mono">v1.26 Stable OS</span>
          </div>
        </div>

        {/* Content detail area */}
        <div className="flex-1 p-6 relative flex flex-col justify-between overflow-y-auto no-scrollbar">
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-5 right-5 text-zinc-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex-1 pr-1">
            <AnimatePresence mode="wait">
              {activeTab === 'ui' && (
                <motion.div
                  key="ui"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  className="space-y-6"
                >
                  <div>
                    <h3 className="text-lg font-bold tracking-tight">Material & Interface</h3>
                    <p className="text-xs text-zinc-500">Fine tune the layout and design properties of the workspace canvas.</p>
                  </div>

                  {/* Theme toggles */}
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-[#dfaf6f]">VISUAL SYSTEM THEME</label>
                    <div className="grid grid-cols-3 gap-2 bg-zinc-950/40 p-1 rounded-xl border border-zinc-800">
                      {(['light', 'dark', 'glass'] as const).map((th) => (
                        <button
                          key={th}
                          onClick={() => handleThemeChange(th)}
                          className={`py-1.5 text-xs font-semibold capitalize rounded-lg transition-all cursor-pointer ${
                            settings.theme === th ? 'bg-zinc-800 text-[#dfaf6f]' : 'text-zinc-400 hover:text-white'
                          }`}
                        >
                          {th}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Toggle list (paper texture & tactile ticks) */}
                  <div className="space-y-3.5 bg-zinc-950/40 p-3.5 border border-zinc-800/60 rounded-2xl">
                    <div className="flex justify-between items-center">
                      <div>
                        <h4 className="text-xs font-bold text-zinc-200">Solid Paper Fiber Texture</h4>
                        <p className="text-[10px] text-zinc-500">Enable fine background fiber grain effects.</p>
                      </div>
                      <button onClick={handleToggleTexture} className="cursor-pointer">
                        {settings.paperTexture ? (
                          <ToggleRight className="w-9 h-9 text-[#dfaf6f]" />
                        ) : (
                          <ToggleLeft className="w-9 h-9 text-zinc-600" />
                        )}
                      </button>
                    </div>

                    <div className="flex justify-between items-center border-t border-zinc-900 pt-3">
                      <div>
                        <h4 className="text-xs font-bold text-zinc-200">Device Tactile Haptic Ticks</h4>
                        <p className="text-[10px] text-zinc-500">Provides short physical vibration feedback on checklists.</p>
                      </div>
                      <button onClick={handleToggleHaptics} className="cursor-pointer">
                        {settings.haptics ? (
                          <ToggleRight className="w-9 h-9 text-[#dfaf6f]" />
                        ) : (
                          <ToggleLeft className="w-9 h-9 text-zinc-600" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Font choices */}
                  <div className="space-y-2">
                    <label className="text-xs font-semibold text-[#dfaf6f] flex items-center gap-1"><Type className="w-3.5 h-3.5" /> DYNAMIC FONT SCALE</label>
                    <div className="flex justify-between p-1.5 bg-zinc-950/40 border border-zinc-800 rounded-xl">
                      {(['small', 'medium', 'large', 'extra-large'] as const).map((sz) => (
                        <button
                          key={sz}
                          onClick={() => handleFontSizeChange(sz)}
                          className={`px-3 py-1 text-2xs font-semibold uppercase tracking-wider rounded-lg transition-all cursor-pointer ${
                            settings.fontSize === sz ? 'bg-zinc-800 text-[#dfaf6f]' : 'text-zinc-500 hover:text-white'
                          }`}
                        >
                          {sz.substring(0, 3)}
                        </button>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'security' && (
                <motion.div
                  key="security"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  className="space-y-6"
                >
                  <div>
                    <h3 className="text-lg font-bold tracking-tight">Security & Lock Keys</h3>
                    <p className="text-xs text-zinc-500">Manage PIN configurations for protecting secure document lockers.</p>
                  </div>

                  <div className="bg-zinc-950/40 border border-zinc-800/80 rounded-2xl p-4 space-y-4">
                    <div>
                      <span className="text-xs font-bold text-zinc-300">Set New note Vault PIN</span>
                      <p className="text-[10px] text-zinc-500">Must be a 4-digit number. (Default is 1234)</p>
                    </div>

                    <div className="flex gap-2.5">
                      <input
                        type="password"
                        maxLength={4}
                        value={pinInput}
                        onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                        placeholder="••••"
                        className="bg-zinc-950 border border-zinc-800 px-4 py-2.5 rounded-xl text-center w-24 tracking-widest text-[#dfaf6f] font-mono font-bold focus:outline-none focus:border-[#dfaf6f]"
                      />
                      <button
                        onClick={handleSavePin}
                        className="px-4.5 py-2.5 bg-[#dfaf6f] hover:bg-[#b8905b] text-black font-semibold rounded-xl text-xs flex-1 cursor-pointer transition-colors"
                      >
                        Change security key
                      </button>
                    </div>

                    {message && (
                      <p className="text-xs text-[#dfaf6f] font-medium animate-pulse">{message}</p>
                    )}
                  </div>

                  <div className="p-3.5 bg-yellow-950/20 border border-yellow-900/30 rounded-2xl flex gap-2.5">
                    <ShieldAlert className="w-5 h-5 text-[#dfaf6f] flex-shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-xs font-bold text-zinc-300">Biometric scanner ready</h4>
                      <p className="text-[10px] text-zinc-500 leading-normal">Simulated Face ID scanners run locally via client webcam calculations, bypassing external cloud sync servers completely to comply with sandbox privacy regulations.</p>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'sync' && (
                <motion.div
                  key="sync"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  className="space-y-6"
                >
                  <div>
                    <h3 className="text-lg font-bold tracking-tight">Cloud Synchronizers</h3>
                    <p className="text-xs text-zinc-500">Enable safe synchronization adapters to safeguard data.</p>
                  </div>

                  {syncConfig.provider !== 'none' ? (
                    <div className="bg-zinc-950/40 border border-zinc-800/80 p-4.5 rounded-2xl space-y-4">
                      <div className="flex justify-between items-start">
                        <div className="flex gap-2.5 items-center">
                          <div className="w-10 h-10 rounded-full bg-emerald-900/30 border border-emerald-800/50 flex items-center justify-center text-emerald-400">
                            <User className="w-5 h-5" />
                          </div>
                          <div>
                            <span className="text-xs font-bold text-zinc-200 capitalize">
                              {syncConfig.provider} Connected
                            </span>
                            <p className="text-[10px] text-emerald-400 font-mono">
                              Email: {syncConfig.email}
                            </p>
                          </div>
                        </div>

                        <span className="text-[10px] bg-emerald-500/10 border border-emerald-500/25 px-2 py-0.5 rounded-md font-mono text-emerald-400 uppercase tracking-widest font-bold">
                          ONLINE
                        </span>
                      </div>

                      <div className="text-[10px] text-zinc-500 border-t border-zinc-900 pt-3">
                        Last synced: {syncConfig.lastSyncedAt ? new Date(syncConfig.lastSyncedAt).toLocaleString() : 'Just now'}
                      </div>

                      <button
                        onClick={handleDisconnectSync}
                        className="w-full py-2.5 bg-red-950/30 hover:bg-red-950/50 text-red-400 hover:text-red-300 font-semibold border border-red-900/30 text-xs rounded-xl flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" /> Disconnect account sync
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="p-3 bg-zinc-950/40 border border-zinc-800 rounded-xl space-y-1.5">
                        <label className="text-2xs font-mono tracking-widest uppercase text-zinc-500 block">SET SYNC ACCOUNT</label>
                        <input
                          type="email"
                          value={syncEmail}
                          onChange={(e) => setSyncEmail(e.target.value)}
                          className="bg-zinc-900 border border-zinc-800 px-3 py-1.5 rounded-lg text-sm w-full text-zinc-300 focus:outline-none"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3.5">
                        <button
                          onClick={() => handleConnectSync('icloud')}
                          className="p-4 bg-[#dfaf6f]/10 hover:bg-[#dfaf6f]/20 border border-[#dfaf6f]/15 hover:border-[#dfaf6f]/40 rounded-2xl flex flex-col items-center justify-center text-center gap-2 cursor-pointer transition-colors"
                        >
                          <CloudLightning className="w-7 h-7 text-[#dfaf6f]" />
                          <div>
                            <h4 className="text-xs font-bold text-zinc-300">Connect iCloud</h4>
                            <p className="text-[9px] text-zinc-500 mt-0.5">Use Cupertino Servers</p>
                          </div>
                        </button>

                        <button
                          onClick={() => handleConnectSync('gmail')}
                          className="p-4 bg-indigo-950/15 hover:bg-indigo-950/35 border border-indigo-900/20 hover:border-indigo-500/50 rounded-2xl flex flex-col items-center justify-center text-center gap-2 cursor-pointer transition-colors"
                        >
                          <FileText className="w-7 h-7 text-indigo-400" />
                          <div>
                            <h4 className="text-xs font-bold text-zinc-300">Connect Gmail</h4>
                            <p className="text-[9px] text-zinc-500 mt-0.5">Sync with Google notes</p>
                          </div>
                        </button>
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
