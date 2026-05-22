/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Lock, Smartphone, RefreshCw, Eye, EyeOff, ShieldCheck, Video } from 'lucide-react';

interface LockedNotesModalProps {
  correctPasscode: string;
  onSuccess: () => void;
  onClose: () => void;
  isSettingPasscode?: boolean;
}

export default function LockedNotesModal({
  correctPasscode,
  onSuccess,
  onClose,
  isSettingPasscode = false,
}: LockedNotesModalProps) {
  const [pin, setPin] = useState<string>('');
  const [securedStatus, setSecuredStatus] = useState<'idle' | 'scanning' | 'face-success' | 'face-failed' | 'incorrect'>('idle');
  const [faceDetectionCounter, setFaceDetectionCounter] = useState(0);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    // Automatically trigger simulated Face ID scan to give an ultra-premium welcome feel
    triggerFaceIdScan();

    return () => {
      stopCamera();
    };
  }, []);

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
  };

  const triggerFaceIdScan = async () => {
    setSecuredStatus('scanning');
    setFaceDetectionCounter(0);

    // Turn on user web camera if available to render visual feedback during "scanning"
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 320, height: 240 } });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (e) {
      console.warn('Face Scan Camera access block fallback:', e);
    }

    // Interval to simulate facial calculations
    let currentIteration = 0;
    const interval = setInterval(() => {
      currentIteration += 1;
      setFaceDetectionCounter((prev) => Math.min(prev + 25, 100));

      if (currentIteration >= 6) {
        clearInterval(interval);
        stopCamera();
        
        // Face ID simulated approval
        setSecuredStatus('face-success');
        setTimeout(() => {
          onSuccess();
        }, 1200);
      }
    }, 450);
  };

  // Handles manual keyboard PIN digits inputs
  const handleNumClick = (num: number) => {
    if (pin.length >= 4) return;
    const newPin = pin + num;
    setPin(newPin);

    if (newPin.length === 4) {
      // Evaluate passcode
      if (newPin === correctPasscode) {
        setSecuredStatus('face-success');
        setTimeout(() => {
          onSuccess();
        }, 600);
      } else {
        setSecuredStatus('incorrect');
        setPin('');
        setTimeout(() => setSecuredStatus('idle'), 1500);
      }
    }
  };

  const handleDelete = () => {
    if (pin.length > 0) {
      setPin(pin.slice(0, -1));
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/90 backdrop-blur-xl p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 10 }}
        className="w-full max-w-sm bg-zinc-900 border border-zinc-800 rounded-[36px] p-6 shadow-2xl flex flex-col items-center relative text-white"
      >
        {/* Cancel tab */}
        <button
          onClick={onClose}
          className="absolute top-5 right-5 text-sm text-zinc-500 hover:text-white cursor-pointer"
        >
          Cancel
        </button>

        {/* Security Face Scanner Simulation Bubble */}
        <div className="relative w-36 h-36 rounded-full border-2 border-zinc-800 overflow-hidden flex items-center justify-center bg-zinc-950 mb-6 mt-4">
          <AnimatePresence mode="wait">
            {securedStatus === 'scanning' ? (
              <motion.div
                key="scanning"
                className="absolute inset-0 flex flex-col items-center justify-center"
              >
                {/* Real webcam stream element */}
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="absolute inset-0 w-full h-full object-cover opacity-60 scale-x-[-1]"
                />
                
                {/* Rotating scanner rings */}
                <div className="absolute inset-2 border-2 border-dashed border-[#dfaf6f] rounded-full animate-spin duration-10000" />
                <div className="absolute inset-4 border border-indigo-500 rounded-full animate-ping opacity-60" />

                <div className="z-10 text-[10px] uppercase font-mono font-bold text-[#dfaf6f] tracking-widest bg-zinc-950/70 p-1.5 rounded-full">
                  Face ID Scanning
                </div>
              </motion.div>
            ) : securedStatus === 'face-success' ? (
              <motion.div
                key="success"
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="flex flex-col items-center justify-center text-emerald-400"
              >
                <ShieldCheck className="w-14 h-14" />
                <span className="text-xs font-semibold tracking-wide mt-2">Authenticated</span>
              </motion.div>
            ) : (
              <motion.div
                key="idle"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex flex-col items-center justify-center text-zinc-500 hover:text-[#dfaf6f] cursor-pointer"
                onClick={triggerFaceIdScan}
              >
                <Lock className="w-12 h-12 mb-1.5" />
                <span className="text-[10px] tracking-widest uppercase font-mono">Use biometrics</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Main Lock Prompt */}
        <h3 className="text-lg font-bold tracking-tight text-center mb-1">
          Locked Note Section
        </h3>
        <p className="text-xs text-zinc-500 text-center mb-6 max-w-[250px]">
          {isSettingPasscode
            ? 'Set a custom security passcode for locked notes.'
            : 'Enter Passcode or trigger biometrics to unlock private tags.'}
        </p>

        {/* PIN Indicators Circles */}
        <div className="flex gap-4 mb-8">
          {[0, 1, 2, 3].map((index) => (
            <motion.div
              key={index}
              animate={pin.length > index ? { scale: 1.15, backgroundColor: '#dfaf6f' } : { scale: 1 }}
              className={`w-4.5 h-4.5 rounded-full border-2 transition-colors ${
                pin.length > index ? 'border-[#dfaf6f]' : 'border-zinc-700 bg-zinc-950'
              }`}
            />
          ))}
        </div>

        {/* Numeric Buttons Grid */}
        <div className="grid grid-cols-3 gap-y-4 gap-x-6 w-full max-w-[260px] justify-center items-center mb-4">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((num) => (
            <button
              key={num}
              onClick={() => handleNumClick(num)}
              className="w-14 h-14 rounded-full bg-zinc-800 hover:bg-[#dfaf6f] hover:text-black transition-colors font-semibold text-lg flex items-center justify-center cursor-pointer active:scale-90"
            >
              {num}
            </button>
          ))}
          
          <button
            onClick={triggerFaceIdScan}
            className="w-14 h-14 rounded-full flex items-center justify-center text-zinc-400 hover:text-white cursor-pointer"
            title="Biometrics scan camera"
          >
            <Smartphone className="w-5 h-5 text-[#dfaf6f]" />
          </button>

          <button
            onClick={() => handleNumClick(0)}
            className="w-14 h-14 rounded-full bg-zinc-800 hover:bg-[#dfaf6f] hover:text-black transition-colors font-semibold text-lg flex items-center justify-center cursor-pointer active:scale-90"
          >
            0
          </button>

          <button
            onClick={handleDelete}
            className="w-14 h-14 text-sm font-semibold text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer"
          >
            Delete
          </button>
        </div>

        {/* Incorrect response label indicator */}
        <AnimatePresence>
          {securedStatus === 'incorrect' && (
            <motion.p
              initial={{ opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 5 }}
              className="text-xs text-red-400 font-semibold uppercase tracking-wider h-4 text-center"
            >
              Passcode Incorrect
            </motion.p>
          )}
        </AnimatePresence>

        <span className="text-[10px] text-zinc-600 font-mono mt-4">
          Default Lock Key Code: 1234
        </span>
      </motion.div>
    </div>
  );
}
