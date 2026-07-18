/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Comment {
  id: string;
  artworkId: string;
  author: string;
  text: string;
  timestamp: string;
  status: 'approved' | 'pending' | 'flagged';
  flagReason?: string;
  isAiBuddy?: boolean;
}

export interface Artwork {
  id: string;
  title: string;
  author: string;
  authorAge: number;
  description: string;
  imageData: string; // base64 representation of drawing
  timestamp: string;
  likes: number;
}

export interface ParentConfig {
  parentPin: string;
  aiModerationEnabled: boolean;
  presetOnlyMode: boolean; // if true, kids can only select preset comments
  requirePreApproval: boolean; // if true, comments must be manually approved by parents
  aiArtBuddyEnabled: boolean; // if true, AI automatically leaves a friendly comment
  customBlockedKeywords: string[];
}

export interface DBState {
  artworks: Artwork[];
  comments: Comment[];
  parentConfig: ParentConfig;
}
