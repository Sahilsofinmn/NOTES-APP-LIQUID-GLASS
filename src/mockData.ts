/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Note, NoteFolder } from './types';

export const INITIAL_FOLDERS: NoteFolder[] = [
  { id: 'all', name: 'All iCloud', icon: 'Folder', isSystem: true },
  { id: 'notes', name: 'Notes', icon: 'FileText', isSystem: true },
  { id: 'quick', name: 'Quick Notes', icon: 'Zap', isSystem: true },
  { id: 'personal', name: 'Personal', icon: 'User' },
  { id: 'work', name: 'Work', icon: 'Briefcase' },
  { id: 'pinned', name: 'Pinned Notes', icon: 'Pin', isSystem: true },
  { id: 'deleted', name: 'Recently Deleted', icon: 'Trash2', isSystem: true },
];

export const INITIAL_NOTES: Note[] = [
  {
    id: '1',
    title: 'Welcome to iOS 26 Notes 📝',
    content: `<div>Discover the next-generation Apple design interface. This notes app features full <strong>offline durability</strong>, <strong>liquid glass navigation</strong>, and <strong>smart AI transcription</strong>.</div>
<br/>
<h3>Key Crafted Elements:</h3>
<ul>
  <li><strong>Liquid Glassmorphic UI:</strong> Slide, swipe, and interact with frosted translucent sheets.</li>
  <li><strong>Freehand Sketch Canvas:</strong> Ink, brush, and save sketches on the fly.</li>
  <li><strong>Speech to Text:</strong> Record memos and prompt the integrated Gemini model to automatically transcribe and summarize them.</li>
  <li><strong>Face/PIN Locks:</strong> Secure any note block natively.</li>
</ul>
<br/>
<p>Feel free to edit this note, add tags below, or pin it using the slide gestures or top command bars!</p>`,
    folderId: 'notes',
    isPinned: true,
    isLocked: false,
    isDeleted: false,
    tags: ['welcome', 'guide'],
    attachments: [],
    createdAt: new Date(Date.now() - 3600000 * 2).toISOString(), // 2 hours ago
    updatedAt: new Date(Date.now() - 3600000 * 1.5).toISOString(),
  },
  {
    id: '2',
    title: 'Grocery List & Chores 🛒',
    content: `<div>Weekly grocery checklist. Tap the checklist circles dynamically:</div>
<br/>
<ul class="checklist-style">
  <li><input type="checkbox" checked /> 🍳 Organic free-range eggs</li>
  <li><input type="checkbox" checked /> 🥑 Fresh Haas avocado</li>
  <li><input type="checkbox" /> 🥦 Broccolini & fresh basil</li>
  <li><input type="checkbox" /> 🍶 Almond milk (unsweetened)</li>
  <li><input type="checkbox" /> ☕️ Dark roast coffee beans</li>
</ul>
<br/>
<p>Checkboxes have animated haptic-like popping scales! Drag and reorder your tasks instantly.</p>`,
    folderId: 'personal',
    isPinned: false,
    isLocked: false,
    isDeleted: false,
    tags: ['shopping', 'chores'],
    attachments: [],
    createdAt: new Date(Date.now() - 3600000 * 24).toISOString(), // 1 day ago
    updatedAt: new Date(Date.now() - 3600000 * 23).toISOString(),
  },
  {
    id: '3',
    title: 'Idea Sketch 🎨',
    content: `<div>Created a quick diagram of the visual layout of our next product using the built-in freehand canvas attachment below:</div>
<br/>
<p>You can tap on the sketching canvas tool in the attachment bar to add your own drawing layer.</p>`,
    folderId: 'notes',
    isPinned: false,
    isLocked: false,
    isDeleted: false,
    tags: ['creative', 'sketch'],
    attachments: [
      {
        id: 'att-sketch-1',
        type: 'sketch',
        title: 'Interface Layout Sketch',
        dataUrl: 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="300" height="150" viewBox="0 0 300 150"><rect width="100%" height="100%" fill="%23f9f6f0" rx="12"/><circle cx="150" cy="75" r="40" stroke="%23dfaf6f" stroke-width="3" fill="none"/><line x1="80" y1="75" x2="220" y2="75" stroke="%238fa0ad" stroke-dasharray="4" /><text x="150" y="25" fill="%236e604f" font-family="sans-serif" font-size="12" text-anchor="middle">Product Flow Chart</text></svg>',
      },
    ],
    createdAt: new Date(Date.now() - 3600000 * 48).toISOString(), // 2 days ago
    updatedAt: new Date(Date.now() - 3600000 * 47).toISOString(),
  },
  {
    id: '4',
    title: 'Project Ideas 🔒',
    content: `<div>🔒 <em>[Secured Vault Entry]</em></div>
<br/>
<p>This is a highly-confidential creative design vault. Under Apple iOS 26, locked records are fully localized and offline:</p>
<ul>
  <li>Next-gen spatial interfaces</li>
  <li>Liquid metal haptics</li>
  <li>Neuro-symbolic predictive typing</li>
</ul>
<p>Only users who input the safe passcode (default: <strong>1234</strong>) can unlock this block.</p>`,
    folderId: 'work',
    isPinned: false,
    isLocked: true,
    isDeleted: false,
    tags: ['confidential', 'creative'],
    attachments: [],
    createdAt: new Date(Date.now() - 3600000 * 12).toISOString(), // 12 hours ago
    updatedAt: new Date(Date.now() - 3600000 * 12).toISOString(),
  },
  {
    id: '5',
    title: 'AI Transcribed Memo 🎙️',
    content: `<div>Voice brainstorm on next-generation spatial computing:</div>
<br/>
<p>See the transcription from our built-in speech engine in the attachment block below. You can record a voice note and hit transcribed, and Gemini will voice-to-text the recorded clip.</p>`,
    folderId: 'notes',
    isPinned: false,
    isLocked: false,
    isDeleted: false,
    tags: ['ideas', 'voice-transcripts'],
    attachments: [
      {
        id: 'att-voice-1',
        type: 'voice',
        title: 'Project Brainstorm Recording',
        dataUrl: '#',
        duration: 28,
        transcription: 'We are focusing on modular visual layers that expand dynamically on user focus. The cards should have a glass refraction material, adjusting with the device gyroscope. The haptics will mimic a soft click when items crossing physical dividers.',
      }
    ],
    createdAt: new Date(Date.now() - 3600000 * 5).toISOString(),
    updatedAt: new Date(Date.now() - 3600000 * 4).toISOString(),
  }
];
