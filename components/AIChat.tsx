import React, { useState, useRef, useEffect } from 'react';
import { playSound } from '../utils/audio';

interface AIChatProps {
  isOpen: boolean;
  onClose: () => void;
}

interface Message {
  role: 'user' | 'ai';
  text: string;
}

const AIChat: React.FC<AIChatProps> = ({ isOpen, onClose }) => {
  const [messages, setMessages] = useState<Message[]>([{ role: 'ai', text: 'আসসালামু আলাইকুম! আমি লিওন (Leon), আপনার বিজ্ঞান ও গণিত শিক্ষক। কিভাবে সাহায্য করতে পারি?' }]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim()) return;
    playSound('sent');
    const userMsg = input;
    setMessages(prev => [...prev, { role: 'user', text: userMsg }]);
    setInput('');
    setLoading(true);

    try {
      const systemPrompt = "You are Leon, an expert Science and Math teacher. Reply in Bangla. When solving math problems, show the solution Step-by-Step logically. Use formulas and explain clearly. Do not give long paragraphs, use bullet points.";

      // Use text.pollinations.ai with POST to include system prompt
      const response = await fetch('https://text.pollinations.ai/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userMsg }
          ],
          model: 'openai',
          seed: 42
        })
      });

      const data = await response.text();
      // Simple format clean up for bold text but keep structure
      const cleanData = data.replace(/\*\*(.*?)\*\*/g, '$1');
      setMessages(prev => [...prev, { role: 'ai', text: cleanData }]);
      playSound('message');
    } catch (e) {
      setMessages(prev => [...prev, { role: 'ai', text: 'দুঃখিত, সমস্যা হয়েছে। আবার চেষ্টা করুন।' }]);
      playSound('error');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed bottom-[140px] right-5 w-[320px] h-[450px] bg-white rounded-xl shadow-2xl flex flex-col z-50 border border-gray-200 overflow-hidden">
      <div className="bg-[#6200ea] text-white p-3 font-bold flex justify-between items-center">
        <span>🤖 AI Teacher (Leon)</span>
        <button onClick={() => { playSound('click'); onClose(); }}><i className="fas fa-times"></i></button>
      </div>
      
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-3 bg-gray-50 space-y-3">
        {messages.map((m, i) => (
          <div key={i} className={`p-2 px-3 rounded-lg max-w-[85%] text-sm ${m.role === 'user' ? 'bg-gray-200 ml-auto rounded-br-none' : 'bg-indigo-50 border border-indigo-100 mr-auto rounded-bl-none'}`}>
            <div className="whitespace-pre-wrap">{m.text}</div>
          </div>
        ))}
        {loading && <div className="text-xs text-gray-400 italic">লিওন ভাবছে...</div>}
      </div>

      <div className="p-2 bg-white border-t flex gap-2">
        <input 
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
          placeholder="প্রশ্ন করুন..."
          className="flex-1 border rounded-full px-3 py-1 outline-none text-sm"
        />
        <button onClick={sendMessage} className="w-8 h-8 bg-[#6200ea] text-white rounded-full flex items-center justify-center">
          <i className="fas fa-paper-plane text-xs"></i>
        </button>
      </div>
    </div>
  );
};

export default AIChat;