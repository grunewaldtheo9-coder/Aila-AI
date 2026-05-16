export type Mode = 'normal' | 'programming' | 'image';

export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  imageUrl?: string;
  fileUrl?: string;
  fileName?: string;
  mode: Mode;
  timestamp: Date;
}

export interface ChatRequest {
  messages: Array<{ role: string; content: string }>;
  mode: Mode;
}

export interface ImageRequest {
  prompt: string;
}
