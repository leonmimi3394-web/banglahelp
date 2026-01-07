import React, { useState, useEffect, useCallback } from 'react';
import { auth, db } from './firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { collection, query, orderBy, limit, onSnapshot, getDocs, where, addDoc, doc, setDoc, getDoc, serverTimestamp, updateDoc } from 'firebase/firestore';
import { UserProfile, Post, Quiz, ChatSession, AppCategory, AppClass } from './types';
import AuthModal from './components/AuthModal';
import AIChat from './components/AIChat';
import AdminPanel from './components/AdminPanel';
import { playSound } from './utils/audio';

// --- DEFAULTS (Fallback if no config in DB) ---
const DEFAULT_CATEGORIES: AppCategory[] = [
  { id: 'study', name: 'পড়ালেখা', icon: 'fa-graduation-cap', active: true },
  { id: 'tech', name: 'টেক হেল্প', icon: 'fa-mobile-alt', active: true },
  { id: 'life', name: 'লাইফ হ্যাকস', icon: 'fa-heartbeat', active: true },
  { id: 'skills', name: 'স্কিলস', icon: 'fa-laptop-code', active: true }
];

const DEFAULT_CLASSES: AppClass[] = [
  { id: 'class1', name: '১ম শ্রেণী' }, { id: 'class2', name: '২য় শ্রেণী' },
  { id: 'class3', name: '৩য় শ্রেণী' }, { id: 'class4', name: '৪র্থ শ্রেণী' },
  { id: 'class5', name: '৫ম শ্রেণী (PSC)' }, { id: 'class6', name: '৬ষ্ঠ শ্রেণী' },
  { id: 'class7', name: '৭ম শ্রেণী' }, { id: 'class8', name: '৮ম শ্রেণী (JSC)' },
  { id: 'class9', name: 'SSC (৯ম-১০ম)' }, { id: 'class11', name: 'HSC (১১-১২)' }
];

// --- COMPONENTS ---

const Navbar = ({ user, onAuthClick, onHomeClick, canGoBack, onBack }: any) => (
  <nav className="bg-[#00897b] p-3 h-[60px] flex justify-between items-center sticky top-0 z-40 shadow-sm text-white px-4">
    <div className="flex items-center gap-2">
      {canGoBack && (
        <button onClick={() => { playSound('click'); onBack(); }} className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-teal-800 transition active:scale-95">
          <i className="fas fa-arrow-left"></i>
        </button>
      )}
      <div className="text-lg font-bold cursor-pointer select-none" onClick={() => { playSound('click'); onHomeClick(); }}>🇧🇩 BanglaHelp</div>
    </div>
    <button onClick={() => { playSound('click'); onAuthClick(); }} className={`px-3 py-1 rounded-full text-sm font-bold flex items-center gap-2 transition active:scale-95 shadow-sm ${user ? 'bg-red-50 text-red-600' : 'bg-white text-[#00897b]'}`}>
      {user ? <><i className="fas fa-power-off"></i></> : <><i className="fas fa-user"></i> Login</>}
    </button>
  </nav>
);

const SearchBar = ({ onSearch }: { onSearch: (val: string) => void }) => (
  <div className="sticky top-[60px] bg-white p-3 z-30 shadow-sm">
    <input type="text" placeholder="কি খুঁজতে চান? (লিখে সার্চ দিন)..." className="w-full p-2 border border-gray-200 rounded-md outline-none focus:border-[#00897b]" onChange={(e) => onSearch(e.target.value)} />
  </div>
);

const PostCard = ({ post }: { post: Post }) => {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="bg-white p-4 mb-3 rounded-lg shadow-sm border border-gray-100">
      <span className="text-[10px] bg-teal-50 text-[#00897b] px-2 py-0.5 rounded uppercase font-bold">{post.category}</span>
      <h3 className="text-lg font-semibold text-gray-800 cursor-pointer mt-1" onClick={() => { playSound('click'); setExpanded(!expanded); }}>{post.title}</h3>
      {expanded && <div className="mt-3 pt-3 border-t text-gray-600 text-sm whitespace-pre-line leading-relaxed">{post.content}</div>}
    </div>
  );
};

const QuizRunner = ({ questions, onExit }: { questions: any[], onExit: () => void }) => {
  const [index, setIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [finished, setFinished] = useState