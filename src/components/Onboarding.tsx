/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, PenTool, Lock, FileText, ChevronRight } from 'lucide-react';

interface OnboardingProps {
  onComplete: () => void;
}

export default function Onboarding({ onComplete }: OnboardingProps) {
  const [slide, setSlide] = useState(0);

  const slides = [
    {
      title: 'Welcome to iOS 26 Notes',
      subtitle: 'The gold standard of productivity, redesigned for fluid glass and speed.',
      icon: <FileText className="w-16 h-16 text-[#dfaf6f]" />,
      bullets: [
        { title: 'Subtle Fluidity', desc: 'Crafted with premium glassmorphism sheet materials.' },
        { title: 'Offline-First', desc: 'Seamless local storage persistence keeping notes safe.' },
      ],
    },
    {
      title: 'Confident Security',
      subtitle: 'Lock files inside the Secure Notes vault with individual Passcodes or simulated Face ID.',
      icon: <Lock className="w-16 h-16 text-emerald-500" />,
      bullets: [
        { title: 'Passcode Keys', desc: 'Lock any specific list using a customized 4-digit PIN.' },
        { title: 'Biometrics Overlay', desc: 'Sleek animated facial scanner simulation to audit vaults.' },
      ],
    },
    {
      title: 'Creative Sketching & Audio',
      subtitle: 'Sketches and voice transcripts living contextually side-by-side.',
      icon: <PenTool className="w-16 h-16 text-indigo-500" />,
      bullets: [
        { title: 'Freehand Canvas', desc: 'Pressure-sensitive spline drawing saved right in drafts.' },
        { title: 'Voice AI Transcribe', desc: 'Capture voice recordings and transcribe them in seconds using Google Gemini.' },
      ],
    },
    {
      title: 'Smart Co-Pilot',
      subtitle: 'Integrated Google Gemini AI assisting you in summarizing, phrasing, and polishing.',
      icon: <Sparkles className="w-16 h-16 text-[#dfaf6f] animate-pulse" />,
      bullets: [
        { title: 'Express Summaries', desc: 'Draft clean 2-sentence summaries for massive, busy logs.' },
        { title: 'Elite Rewriter', desc: 'Formulate structured business documents in one tap.' },
      ],
    },
  ];

  const nextSlide = () => {
    if (slide < slides.length - 1) {
      setSlide((s) => s + 1);
    } else {
      onComplete();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/75 backdrop-blur-2xl p-4">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: -15 }}
        transition={{ duration: 0.4, cubicBezier: [0.16, 1, 0.3, 1] }}
        className="relative w-full max-w-lg bg-zinc-900/95 border border-zinc-800/80 rounded-[32px] overflow-hidden shadow-2xl flex flex-col min-h-[580px] text-white p-8 justify-between"
      >
        {/* Progress Bar */}
        <div className="flex gap-1.5 w-full justify-center absolute top-5 left-0 px-8">
          {slides.map((_, i) => (
            <div
              key={i}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i === slide ? 'w-8 bg-[#dfaf6f]' : 'w-4 bg-zinc-700'
              }`}
            />
          ))}
        </div>

        {/* Content Body */}
        <div className="flex-1 flex flex-col items-center justify-center text-center mt-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={slide}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              className="flex flex-col items-center gap-6"
            >
              <div className="p-5 rounded-3xl bg-zinc-800/50 border border-zinc-700/30 shadow-inner flex items-center justify-center">
                {slides[slide].icon}
              </div>

              <div>
                <h2 className="text-2xl font-bold tracking-tight mb-2 text-zinc-100">
                  {slides[slide].title}
                </h2>
                <p className="text-sm text-zinc-400 max-w-sm mx-auto leading-relaxed">
                  {slides[slide].subtitle}
                </p>
              </div>

              {/* Bullets Group */}
              <div className="w-full text-left max-w-md bg-zinc-950/40 rounded-2xl p-4 border border-zinc-800/50 mt-2 space-y-4">
                {slides[slide].bullets.map((b, idx) => (
                  <div key={idx} className="flex gap-3">
                    <div className="w-2 h-2 rounded-full bg-[#dfaf6f] mt-1.5 flex-shrink-0" />
                    <div>
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-[#dfaf6f]">
                        {b.title}
                      </h4>
                      <p className="text-xs text-zinc-300 leading-normal">{b.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Action Button */}
        <div className="mt-6 flex justify-end">
          <button
            onClick={nextSlide}
            className="w-full py-4 rounded-2xl bg-[#dfaf6f] hover:bg-[#b8905b] font-medium text-black flex items-center justify-center gap-2 transition-all cursor-pointer shadow-lg hover:shadow-[#dfaf6f]/10"
          >
            {slide === slides.length - 1 ? 'Get Started' : 'Continue'}
            <ChevronRight className="w-5 h-5" />
          </button>
        </div>
      </motion.div>
    </div>
  );
}
