export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL?: string | null;
  isAdmin?: boolean;
}

export interface Post {
  id: string;
  category: string;
  targetClass: string;
  subject: string;
  chapter: string;
  title: string;
  content: string;
  timestamp?: any;
}

export interface Question {
  question: string;
  options: string[];
  answer: number;
}

export interface Quiz {
  id: string;
  title: string;
  targetClass: string;
  subject: string;
  chapter: string;
  questions: Question[];
  timestamp?: any;
}

export interface Message {
  id?: string;
  text: string;
  senderId: string; // 'user' (for support) or uid
  senderName?: string;
  timestamp: any;
  status: 'sent' | 'seen';
}

export interface ChatSession {
  id: string;
  users: string[]; // UIDs
  lastMessage?: Message;
  lastActive?: any;
}

export interface AppCategory {
  id: string;
  name: string;
  icon: string;
  active: boolean;
}

export interface AppClass {
  id: string;
  name: string;
}

export interface AppConfig {
  categories: AppCategory[];
  classes: AppClass[];
}