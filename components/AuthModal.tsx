import React, { useState } from 'react';
import { auth, db } from '../firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        // Login Logic
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        // Sign Up Logic
        if (!name) throw new Error("দয়া করে আপনার নাম দিন");
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        // Update Auth Profile
        await updateProfile(user, { displayName: name });

        // Save to Firestore
        await setDoc(doc(db, 'users', user.uid), {
          uid: user.uid,
          email: user.email,
          displayName: name,
          lastSeen: serverTimestamp(),
        }, { merge: true });
      }
      onClose();
    } catch (err: any) {
      setError(err.message || "সমস্যা হয়েছে। আবার চেষ্টা করুন।");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg w-full max-w-sm overflow-hidden shadow-xl transform transition-all">
        <div className="bg-[#00897b] p-4 text-white flex justify-between items-center">
          <h2 className="text-lg font-bold">{isLogin ? 'লগিন করুন' : 'নতুন একাউন্ট খুলুন'}</h2>
          <button onClick={onClose} className="text-white hover:text-gray-200"><i className="fas fa-times"></i></button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {!isLogin && (
            <div>
              <label className="block text-sm font-medium text-gray-700">আপনার নাম</label>
              <input 
                type="text" 
                required 
                className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 focus:ring-[#00897b] focus:border-[#00897b]"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>
          )}
          
          <div>
            <label className="block text-sm font-medium text-gray-700">ইমেইল</label>
            <input 
              type="email" 
              required 
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 focus:ring-[#00897b] focus:border-[#00897b]"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700">পাসওয়ার্ড</label>
            <input 
              type="password" 
              required 
              minLength={6}
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm p-2 focus:ring-[#00897b] focus:border-[#00897b]"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          {error && <p className="text-red-500 text-xs">{error}</p>}

          <button 
            type="submit" 
            disabled={loading}
            className="w-full bg-[#00897b] text-white py-2 px-4 rounded-md hover:bg-teal-700 transition disabled:opacity-50"
          >
            {loading ? <i className="fas fa-spinner fa-spin"></i> : (isLogin ? 'লগিন' : 'সাইন আপ')}
          </button>

          <div className="text-center text-sm text-gray-600">
            {isLogin ? "একাউন্ট নেই? " : "আগেই একাউন্ট আছে? "}
            <span 
              onClick={() => setIsLogin(!isLogin)} 
              className="text-[#00897b] cursor-pointer font-bold hover:underline"
            >
              {isLogin ? "সাইন আপ করুন" : "লগিন করুন"}
            </span>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AuthModal;