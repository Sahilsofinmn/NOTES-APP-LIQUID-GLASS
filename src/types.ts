/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface NoteFolder {
  id: string;
  name: string;
  icon: string;
  isSystem?: boolean;
}

export type AttachmentType = 'sketch' | 'voice' | 'image';

export interface BaseAttachment {
  id: string;
  type: AttachmentType;
  title: string;
  dataUrl: string; // Base64 encoding or blob url
}

export interface SketchAttachment extends BaseAttachment {
  type: 'sketch';
}

export interface VoiceAttachment extends BaseAttachment {
  type: 'voice';
  duration: number; // in seconds
  transcription?: string;
  isTranscribing?: boolean;
}

export interface ImageAttachment extends BaseAttachment {
  type: 'image';
  colorFilter?: string;
}

export type Attachment = SketchAttachment | VoiceAttachment | ImageAttachment;

export interface Note {
  id: string;
  title: string;
  content: string; // HTML format for rich text
  folderId: string;
  isPinned: boolean;
  isLocked: boolean;
  isDeleted: boolean; // Recently Deleted section
  deletedAt?: string; // delete timestamps for auto-cleanup simulation
  tags: string[];
  attachments: Attachment[];
  createdAt: string;
  updatedAt: string;
}

export interface SyncConfig {
  provider: 'icloud' | 'gmail' | 'none';
  email?: string;
  status: 'synced' | 'synced-offline' | 'error' | 'syncing';
  lastSyncedAt?: string;
}

export interface AppSettings {
  theme: 'light' | 'dark' | 'glass';
  fontSize: 'small' | 'medium' | 'large' | 'extra-large';
  paperTexture: boolean;
  haptics: boolean;
  passcode: string; // Lock pin (4 digits)
  facialAuthEnabled: boolean;
}
