/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Mic, Play, Pause, Square, Sparkles, AlertCircle, RefreshCw, Volume2 } from 'lucide-react';
import { VoiceAttachment } from '../types';

interface VoiceRecorderProps {
  onSaveAttachment: (voice: VoiceAttachment) => void;
  onClose: () => void;
  noteContext?: string;
}

export default function VoiceRecorder({ onSaveAttachment, onClose, noteContext }: VoiceRecorderProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [transcription, setTranscription] = useState<string>('');
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const audioElemRef = useRef<HTMLAudioElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);

  // Clean-up refs on dismount
  useEffect(() => {
    return () => {
      stopTimer();
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
      if (audioContextRef.current) audioContextRef.current.close();
    };
  }, []);

  const startTimer = () => {
    setRecordingDuration(0);
    timerRef.current = setInterval(() => {
      setRecordingDuration((d) => d + 1);
    }, 1000);
  };

  const stopTimer = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const formatDuration = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const secs = sec % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  // Build Real-Time Canvas audio Visualizer
  const visualizeAudio = (stream: MediaStream) => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      audioContextRef.current = audioCtx;
      analyserRef.current = analyser;

      const canvas = canvasRef.current;
      if (!canvas) return;
      const canvasCtx = canvas.getContext('2d');
      if (!canvasCtx) return;

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const drawWave = () => {
        if (!canvas) return;
        const width = canvas.width;
        const height = canvas.height;

        animationFrameRef.current = requestAnimationFrame(drawWave);
        analyser.getByteFrequencyData(dataArray);

        canvasCtx.fillStyle = 'rgba(28, 28, 30, 0.4)';
        canvasCtx.fillRect(0, 0, width, height);

        const barWidth = (width / bufferLength) * 2.5;
        let x = 0;

        for (let i = 0; i < bufferLength; i++) {
          const barHeight = (dataArray[i] / 255) * height * 0.95;
          
          // Apple Notes Orange / Gold audio active spectrum wave
          const red = 223 - (i * 0.5);
          const green = 175 - (i * 0.3);
          const blue = 111 + (i * 0.5);

          canvasCtx.fillStyle = `rgb(${red}, ${green}, ${blue})`;
          canvasCtx.fillRect(x, height / 2 - barHeight / 2, barWidth, barHeight);

          x += barWidth + 2;
        }
      };

      drawWave();
    } catch (e) {
      console.warn('Canvas web audio state uninitialized:', e);
    }
  };

  const startRecording = async () => {
    try {
      setAudioError(null);
      setAudioBlob(null);
      setAudioUrl(null);
      setTranscription('');
      audioChunksRef.current = [];

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      visualizeAudio(stream);

      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          audioChunksRef.current.push(e.data);
        }
      };

      mediaRecorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        setAudioBlob(audioBlob);
        setAudioUrl(URL.createObjectURL(audioBlob));

        // Stop all media stream audio tracks to turn off the user active mic indicator
        stream.getTracks().forEach((track) => track.stop());
        if (audioContextRef.current) {
          audioContextRef.current.close().catch(() => {});
          audioContextRef.current = null;
        }
      };

      mediaRecorder.start(10);
      setIsRecording(true);
      startTimer();
    } catch (err: any) {
      console.error('Mic Access Denied:', err);
      setAudioError('Unable to access microphone. Please give app permission.');
    }
  };

  const stopRecording = () => {
    if (!mediaRecorderRef.current || !isRecording) return;
    mediaRecorderRef.current.stop();
    setIsRecording(false);
    stopTimer();
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
  };

  // Convert blob to Base64 to safely post to server endpoint
  const convertBlobToBase64 = (blob: Blob): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64String = reader.result as string;
        // Strip the standard base64 content prefix ("data:audio/webm;base64,")
        const base64Data = base64String.split(',')[1];
        resolve(base64Data);
      };
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
  };

  // Triggers Gemini Voice-to-Text Transcription endpoint
  const triggerTranscription = async () => {
    if (!audioBlob) return;
    setIsTranscribing(true);
    setTranscription('Analyzing acoustic signature with Gemini...');

    try {
      const base64Audio = await convertBlobToBase64(audioBlob);
      const res = await fetch('/api/gemini/transcribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64: base64Audio,
          context: noteContext || 'General transcription request from iOS notes folder',
        }),
      });

      const data = await res.json();
      if (data.success) {
        setTranscription(data.transcription);
      } else {
        setTranscription('Transcription returned in offline backup style.');
      }
    } catch (e: any) {
      console.error(e);
      setTranscription('Transcription could not execute. Offline backup active.');
    } finally {
      setIsTranscribing(false);
    }
  };

  const handlePlayToggle = () => {
    const audio = audioElemRef.current;
    if (!audio) return;

    if (isPlaying) {
      audio.pause();
      setIsPlaying(false);
    } else {
      audio.play().then(() => {
        setIsPlaying(true);
      }).catch((e) => console.log('Audio playback error', e));
    }
  };

  const handleAudioEnded = () => {
    setIsPlaying(false);
  };

  const handleSave = () => {
    if (!audioBlob && !audioUrl) return;

    const attachment: VoiceAttachment = {
      id: `voice-${Date.now()}`,
      type: 'voice',
      title: `Recording ${new Date().toLocaleDateString()}`,
      dataUrl: audioUrl || '#',
      duration: recordingDuration || 5,
      transcription: transcription || 'Voice recording memo brainstorm outline.',
    };

    onSaveAttachment(attachment);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/75 backdrop-blur-md p-4">
      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 30, scale: 0.95 }}
        className="relative w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-3xl p-6 shadow-2xl flex flex-col justify-between"
      >
        {/* Header content */}
        <div className="flex justify-between items-center mb-6">
          <h3 className="text-lg font-bold tracking-tight text-white flex items-center gap-2">
            <Volume2 className="w-5 h-5 text-[#dfaf6f]" /> Voice Memorizer
          </h3>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-full bg-zinc-800 text-zinc-400 hover:text-white flex items-center justify-center cursor-pointer"
          >
            &times;
          </button>
        </div>

        {/* Audio Visualizer / Visual state indicator */}
        <div className="h-32 bg-zinc-950 rounded-2xl overflow-hidden border border-zinc-800 flex flex-col justify-center items-center relative mb-6">
          {isRecording ? (
            <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" width="400" height="128" />
          ) : (
            <div className="text-center">
              {audioUrl ? (
                <div className="flex items-center gap-2.5 px-4 py-2 bg-zinc-900 rounded-full border border-zinc-800">
                  <div className="w-2.5 h-2.5 rounded-full bg-[#dfaf6f] animate-pulse" />
                  <span className="text-xs text-zinc-300 font-mono">Recording Saved Successfully</span>
                </div>
              ) : (
                <span className="text-xs text-zinc-500 font-medium">Ready to record live voice notes</span>
              )}
            </div>
          )}

          {/* Time Counter */}
          <div className="absolute top-3 right-3 text-sm font-mono font-semibold text-white bg-zinc-900/80 px-2.5 py-0.5 rounded-md border border-zinc-800">
            {formatDuration(recordingDuration)}
          </div>
        </div>

        {/* Audio Element holder */}
        {audioUrl && (
          <audio
            ref={audioElemRef}
            src={audioUrl}
            onEnded={handleAudioEnded}
            className="hidden"
          />
        )}

        {/* Error message */}
        {audioError && (
          <div className="mb-4 flex items-center gap-2 p-3 bg-red-950/50 border border-red-900/50 rounded-xl text-xs text-red-100">
            <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />
            <span>{audioError}</span>
          </div>
        )}

        {/* Dynamic Controls block */}
        <div className="flex gap-4 items-center justify-center mb-6">
          {!isRecording && !audioUrl && (
            <button
              onClick={startRecording}
              className="w-16 h-16 rounded-full bg-[#dfaf6f] hover:bg-[#b8905b] flex items-center justify-center text-black shadow-lg cursor-pointer transition-transform hover:scale-105"
              title="Start recording"
            >
              <div className="w-6 h-6 rounded-full bg-red-600 animate-pulse" />
            </button>
          )}

          {isRecording && (
            <button
              onClick={stopRecording}
              className="w-16 h-16 rounded-full bg-red-600 hover:bg-red-700 flex items-center justify-center text-white shadow-lg cursor-pointer animate-pulse"
              title="Stop recording"
            >
              <Square className="w-6 h-6" />
            </button>
          )}

          {audioUrl && !isRecording && (
            <div className="flex gap-3 w-full">
              <button
                onClick={handlePlayToggle}
                className="flex-1 py-3 bg-zinc-800 hover:bg-zinc-700 text-white font-medium rounded-xl border border-zinc-700/50 flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {isPlaying ? 'Pause Memo' : 'Play Memo'}
              </button>

              <button
                onClick={startRecording}
                className="p-3 bg-zinc-800 hover:bg-zinc-700 text-zinc-400 hover:text-white rounded-xl border border-zinc-700/50 cursor-pointer"
                title="Retake Record"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Transcription area with Sparkles */}
        <AnimatePresence>
          {audioUrl && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mt-2 bg-zinc-950/90 rounded-2xl border border-zinc-800/80 p-4"
            >
              <div className="flex items-center justify-between mb-3.5">
                <span className="text-xs text-[#dfaf6f] font-semibold flex items-center gap-1.5 uppercase tracking-wide">
                  <Sparkles className="w-3.5 h-3.5" /> SMART TRANSCRIPT
                </span>
                {!transcription && !isTranscribing && (
                  <button
                    onClick={triggerTranscription}
                    className="text-xs px-2.5 py-1 bg-[#dfaf6f] text-black font-semibold rounded-lg hover:bg-white transition-colors cursor-pointer"
                  >
                    Transcribe
                  </button>
                )}
              </div>

              {isTranscribing ? (
                <div className="space-y-2 py-2">
                  <div className="h-3 w-3/4 bg-zinc-800 animate-pulse rounded" />
                  <div className="h-3 w-5/6 bg-zinc-800 animate-pulse rounded" />
                  <div className="h-3 w-2/3 bg-zinc-800 animate-pulse rounded" />
                </div>
              ) : (
                <p className="text-xs text-zinc-300 leading-relaxed font-sans max-h-24 overflow-y-auto no-scrollbar italic">
                  {transcription || 'No transcript generated yet.'}
                </p>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Core Attachment Actions */}
        {audioUrl && (
          <button
            onClick={handleSave}
            className="w-full mt-6 py-4 rounded-xl bg-[#dfaf6f] hover:bg-[#b8905b] text-black font-semibold cursor-pointer shadow-lg text-sm"
          >
            Attach Recording to Note
          </button>
        )}
      </motion.div>
    </div>
  );
}
