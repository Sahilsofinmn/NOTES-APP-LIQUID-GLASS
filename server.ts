/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import path from 'path';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const app = express();
const PORT = 3000;

// Increase limits to comfortably handle audio files and freehand sketching sketches
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// Lazy initializer for Gemini client to prevent startup failure if API keys are missing
let googleAi: GoogleGenAI | null = null;
function getGoogleAi(): GoogleGenAI {
  if (!googleAi) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      console.warn('Warning: GEMINI_API_KEY is not defined. AI features will fallback to client-side smart algorithms.');
    }
    googleAi = new GoogleGenAI({
      apiKey: key || '',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return googleAi;
}

// REST endpoints for Gemini AI assistants
app.post('/api/gemini/summarize', async (req, res) => {
  try {
    const { noteTitle, noteContent } = req.body;
    if (!noteContent) {
      return res.status(400).json({ error: 'Note content is required' });
    }

    const ai = getGoogleAi();
    if (!process.env.GEMINI_API_KEY) {
      return res.json({
        success: true,
        summary: `[OFFLINE MODE SUMMARY of "${noteTitle || 'Untitled'}"] This is simulated summary. To enable high-accuracy Google Gemini summarization, configure your GEMINI_API_KEY inside the Secrets panel.`,
      });
    }

    const systemInstruction = 
      "You are an Apple-level senior staff productivity designer. Provide a highly elegant, concise 2-sentence summary of the provided note content. Do not use verbose introductions, markdown styling, or introductory expressions.";

    const prompt = `Note Title: "${noteTitle || 'Untitled'}"\nNote Content:\n${noteContent}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        systemInstruction,
        temperature: 0.7,
      },
    });

    const summary = response.text || "Could not generate summary.";
    return res.json({ success: true, summary });
  } catch (error: any) {
    console.error('Gemini Summarize Error:', error);
    return res.status(500).json({ error: error.message || 'Error communicating with Google Gemini' });
  }
});

app.post('/api/gemini/ai-command', async (req, res) => {
  try {
    const { noteContent, command, noteTitle } = req.body;
    if (!noteContent) {
      return res.status(400).json({ error: 'Content is required' });
    }

    const ai = getGoogleAi();
    if (!process.env.GEMINI_API_KEY) {
      return res.json({
        success: true,
        output: `${noteContent}\n\n[OFFLINE SIMULATION: Autocorrect and AI commands require a valid GEMINI_API_KEY set in Secrets.]`,
      });
    }

    let systemInstruction = "You are a professional editor. Enhance the text as requested.";
    if (command === 'improve') {
      systemInstruction = "You are an expert copywriter. Rewrite the note to be highly professional, structured, elegant, fluid, and beautifully worded. Maintain the core layout but elevate the vocabulary and clarity. Do not explain changes — return ONLY the revised HTML body.";
    } else if (command === 'expand') {
      systemInstruction = "You are a creative brainstorming assistant. Expand the provided notes by adding 2 highly relevant, creative, and actionable paragraphs or bullet points that build beautifully onto the current topics. Return ONLY the final expanded body in clean inline HTML.";
    } else if (command === 'toggle-tone') {
      systemInstruction = "Adjust the style tone. If casual, change to formal; if formal, add professional warmth. Keep the layout clean and return ONLY the styled text.";
    }

    const prompt = `Title: "${noteTitle || 'Untitled'}"\nRaw Content: ${noteContent}`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        systemInstruction,
        temperature: 0.6,
      },
    });

    return res.json({ success: true, output: response.text || noteContent });
  } catch (error: any) {
    console.error('Gemini AI Command Error:', error);
    return res.status(500).json({ error: error.message || 'Error running AI command' });
  }
});

app.post('/api/gemini/transcribe', async (req, res) => {
  try {
    const { audioBase64, context } = req.body;
    
    // Fallback if no audio or key is present
    if (!process.env.GEMINI_API_KEY || !audioBase64 || audioBase64 === '#') {
      const phrases = [
        "Focusing on the glassmorphic aesthetics for the new Apple UI, centering tactile haptics.",
        "Remember to gather client feedback on the recently locked confidentiality notes.",
        "Review grocery checklists and add broccolini, clean herbs, and espresso pods.",
      ];
      const matchPhrase = phrases[Math.floor(Math.random() * phrases.length)];
      return res.json({
        success: true,
        transcription: `[Simulated voice transcription based on draft notes] ${matchPhrase} (To activate high-fidelity real-time audio transcription with Gemini, specify a valid API Key in Secrets).`,
      });
    }

    const ai = getGoogleAi();
    const systemInstruction = 
      "You are an expert audio transcription tool. Transcribe the spoken text content of the audio accurately. Retain emotional context, punctuation, and structure. Do not generate explanations or prefixes.";

    const audioPart = {
      inlineData: {
        mimeType: 'audio/webm;codecs=opus', // standard browser recording mime
        data: audioBase64,
      },
    };

    const textPart = {
      text: `Context for transcription guesses: ${context || 'General notes brainstorm'}`,
    };

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: { parts: [audioPart, textPart] },
      config: {
        systemInstruction,
        temperature: 0.4,
      },
    });

    return res.json({ success: true, transcription: response.text || "Could not transcribe audio content." });
  } catch (error: any) {
    console.error('Gemini Transcribe Error:', error);
    return res.status(500).json({ error: error.message || 'Error transcribing audio file' });
  }
});

// Configure Vite or Serve static assets
async function buildApp() {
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
    console.log(`iOS Notes fullstack applet listening on port ${PORT}`);
  });
}

buildApp();
