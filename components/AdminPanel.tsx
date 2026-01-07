import React, { useState, useEffect } from 'react';
import { db } from '../firebase';
import { collection, addDoc, serverTimestamp, getDocs, query, orderBy, deleteDoc, doc, setDoc, getDoc } from 'firebase/firestore';
import { AppCategory, AppClass } from '../types';

const AdminPanel: React.FC = () => {
  const [tab, setTab] = useState<'post' | 'quiz' | 'manage' | 'settings'>('post');
  
  // --- CONFIG STATE ---
  const [categories, setCategories] = useState<AppCategory[]>([
    { id: 'study', name: 'পড়ালেখা (Study)', icon: 'fa-graduation-cap', active: true },
    { id: 'tech', name: 'টেক হেল্প (Tech)', icon: 'fa-mobile-alt', active: true },
    { id: 'life', name: 'লাইফ হ্যাকস (Life)', icon: 'fa-heartbeat', active: true },
    { id: 'skills', name: 'স্কিলস (Skills)', icon: 'fa-laptop-code', active: true }
  ]);
  const [classes, setClasses] = useState<AppClass[]>([
    { id: 'general', name: 'সবার জন্য (General)' },
    { id: 'class1', name: 'Class 1' },
    { id: 'class2', name: 'Class 2' },
    { id: 'class3', name: 'Class 3' },
    { id: 'class4', name: 'Class 4' },
    { id: 'class5', name: 'Class 5' },
    { id: 'class6', name: 'Class 6' },
    { id: 'class7', name: 'Class 7' },
    { id: 'class8', name: 'Class 8' },
    { id: 'class9', name: 'SSC (9-10)' },
    { id: 'class11', name: 'HSC (11-12)' }
  ]);

  // --- POST STATE ---
  const [postData, setPostData] = useState({ 
    category: 'study', 
    class: 'general', 
    subject: '', 
    chapter: '', 
    title: '', 
    content: '' 
  });

  // --- QUIZ STATE ---
  const [quizMeta, setQuizMeta] = useState({ 
    title: '', 
    class: 'general', 
    subject: '', 
    chapter: '' 
  });
  
  const [rawText, setRawText] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [manualQ, setManualQ] = useState('');
  const [manualOps, setManualOps] = useState(['', '', '', '']);
  const [manualAns, setManualAns] = useState(0);
  const [quizDraft, setQuizDraft] = useState<any[]>([]);

  // --- MANAGE STATE ---
  const [manageList, setManageList] = useState<any[]>([]);
  const [manageType, setManageType] = useState<'posts' | 'quizzes'>('posts');
  const [loadingList, setLoadingList] = useState(false);

  // --- SETTINGS STATE ---
  const [newCatName, setNewCatName] = useState('');
  const [newCatIcon, setNewCatIcon] = useState('fa-star');
  const [newCatId, setNewCatId] = useState('');
  const [newClassName, setNewClassName] = useState('');
  const [newClassId, setNewClassId] = useState('');

  // Initial Load of Settings
  useEffect(() => {
    const fetchConfig = async () => {
      try {
        const docRef = doc(db, 'settings', 'config');
        const snap = await getDoc(docRef);
        if (snap.exists()) {
          const data = snap.data();
          if (data.categories) setCategories(data.categories);
          if (data.classes) setClasses(data.classes);
        }
      } catch (e) {
        console.error("Config fetch error", e);
      }
    };
    fetchConfig();
  }, []);

  const saveConfig = async (newCats: AppCategory[], newClasses: AppClass[]) => {
    try {
      await setDoc(doc(db, 'settings', 'config'), {
        categories: newCats,
        classes: newClasses
      }, { merge: true });
      setCategories(newCats);
      setClasses(newClasses);
      alert("✅ সেটিংস সেভ হয়েছে!");
    } catch (e) {
      alert("সেভ করা যায়নি!");
    }
  };

  // 1. ADD POST
  const handlePostSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postData.title || !postData.content) return alert("সব তথ্য দিন");
    try {
      await addDoc(collection(db, 'posts'), {
        ...postData,
        targetClass: postData.class,
        timestamp: serverTimestamp()
      });
      alert("✅ পোস্ট পাবলিশ হয়েছে!");
      setPostData({ ...postData, title: '', content: '' });
    } catch (e) {
      alert("Error uploading post");
    }
  };

  // 2. QUIZ LOGIC (AI & Manual) - Same as before
  const generateQuizAI = async () => {
    if (!rawText) return alert("টেক্সট দিন");
    setAiLoading(true);
    const systemPrompt = `You are a strict JSON converter assistant. Convert text to JSON array of objects: [{"question": "...", "options": ["...", ...], "answer": 0}]. Output ONLY JSON. If options < 4, fill "N/A".`;

    try {
      const response = await fetch('https://text.pollinations.ai/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: rawText }],
          model: 'openai'
        })
      });
      let text = await response.text();
      text = text.replace(/```json/g, '').replace(/```/g, '');
      const jsonMatch = text.match(/\[.*\]/s);
      if (jsonMatch) text = jsonMatch[0];
      const questions = JSON.parse(text);
      if (Array.isArray(questions)) {
        setQuizDraft([...quizDraft, ...questions]);
        setRawText('');
      } else throw new Error();
    } catch (e) {
      alert("AI Failed. Try again.");
    } finally {
      setAiLoading(false);
    }
  };

  const addManualQuestion = () => {
    if (!manualQ || manualOps.some(o => !o)) return alert("সব অপশন পূরণ করুন");
    setQuizDraft([...quizDraft, { question: manualQ, options: [...manualOps], answer: Number(manualAns) }]);
    setManualQ('');
    setManualOps(['', '', '', '']);
    setManualAns(0);
  };

  const uploadQuiz = async () => {
    if (!quizMeta.title || quizDraft.length === 0) return alert("টাইটেল এবং প্রশ্ন নিশ্চিত করুন");
    try {
      await addDoc(collection(db, 'quizzes'), {
        ...quizMeta,
        targetClass: quizMeta.class,
        questions: quizDraft,
        timestamp: serverTimestamp()
      });
      alert("✅ কুইজ আপলোড সম্পন্ন!");
      setQuizDraft([]);
      setQuizMeta({ ...quizMeta, title: '' });
    } catch (e) {
      alert("Upload failed");
    }
  };

  // 3. MANAGE LOGIC
  useEffect(() => {
    if (tab === 'manage') {
      const q = query(collection(db, manageType), orderBy('timestamp', 'desc'));
      getDocs(q).then(snap => {
         const list: any[] = [];
         snap.forEach(d => list.push({ id: d.id, ...d.data() }));
         setManageList(list);
      });
    }
  }, [tab, manageType]);

  const deleteItem = async (id: string) => {
    if (!window.confirm("ডিলিট করবেন?")) return;
    await deleteDoc(doc(db, manageType, id));
    setManageList(prev => prev.filter(item => item.id !== id));
  };

  // 4. SETTINGS HANDLERS
  const addCategory = () => {
    if (!newCatName || !newCatId) return alert("নাম এবং ID দিন");
    const newCats = [...categories, { id: newCatId.toLowerCase().replace(/\s/g, ''), name: newCatName, icon: newCatIcon, active: true }];
    saveConfig(newCats, classes);
    setNewCatName(''); setNewCatId('');
  };
  const toggleCategory = (id: string) => {
    const newCats = categories.map(c => c.id === id ? { ...c, active: !c.active } : c);
    saveConfig(newCats, classes);
  };
  const deleteCategory = (id: string) => {
    if(!window.confirm("Sure?")) return;
    const newCats = categories.filter(c => c.id !== id);
    saveConfig(newCats, classes);
  };

  const addClass = () => {
    if (!newClassName || !newClassId) return alert("নাম এবং ID দিন");
    const newCls = [...classes, { id: newClassId.toLowerCase().replace(/\s/g, ''), name: newClassName }];
    saveConfig(categories, newCls);
    setNewClassName(''); setNewClassId('');
  };
  const deleteClass = (id: string) => {
    if(!window.confirm("Sure?")) return;
    const newCls = classes.filter(c => c.id !== id);
    saveConfig(categories, newCls);
  };

  return (
    <div className="bg-white p-4 rounded-lg shadow-lg border-2 border-red-100 mt-4 animate-fade-in">
      <div className="bg-red-50 text-red-800 p-2 rounded mb-4 text-center font-bold text-sm">
        <i className="fas fa-shield-alt"></i> অ্যাডমিন কন্ট্রোল রুম
      </div>

      {/* Tabs */}
      <div className="flex border-b mb-4 text-sm overflow-x-auto">
        <button className={`flex-1 min-w-[80px] p-2 ${tab === 'post' ? 'border-b-2 border-[#00897b] font-bold text-[#00897b]' : 'text-gray-500'}`} onClick={() => setTab('post')}>পোস্ট</button>
        <button className={`flex-1 min-w-[80px] p-2 ${tab === 'quiz' ? 'border-b-2 border-[#00897b] font-bold text-[#00897b]' : 'text-gray-500'}`} onClick={() => setTab('quiz')}>কুইজ</button>
        <button className={`flex-1 min-w-[80px] p-2 ${tab === 'manage' ? 'border-b-2 border-[#00897b] font-bold text-[#00897b]' : 'text-gray-500'}`} onClick={() => setTab('manage')}>ম্যানেজ</button>
        <button className={`flex-1 min-w-[80px] p-2 ${tab === 'settings' ? 'border-b-2 border-[#00897b] font-bold text-[#00897b]' : 'text-gray-500'}`} onClick={() => setTab('settings')}><i className="fas fa-cogs"></i> সেটিংস</button>
      </div>

      {/* --- 1. POST TAB --- */}
      {tab === 'post' && (
        <form onSubmit={handlePostSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <div>
                <label className="text-xs font-bold text-gray-500">ক্যাটাগরি</label>
                <select className="w-full p-2 border rounded text-sm bg-gray-50" value={postData.category} onChange={e => setPostData({...postData, category: e.target.value})}>
                    {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
            </div>
            <div>
                <label className="text-xs font-bold text-gray-500">ক্লাস</label>
                <select className="w-full p-2 border rounded text-sm bg-gray-50" value={postData.class} onChange={e => setPostData({...postData, class: e.target.value})}>
                    {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
             <input className="w-full p-2 border rounded text-sm" placeholder="বিষয় (Subject)" value={postData.subject} onChange={e => setPostData({...postData, subject: e.target.value})} />
             <input className="w-full p-2 border rounded text-sm" placeholder="অধ্যায় (Chapter)" value={postData.chapter} onChange={e => setPostData({...postData, chapter: e.target.value})} />
          </div>
          <input className="w-full p-2 border rounded text-sm font-bold" placeholder="পোস্টের শিরোনাম" value={postData.title} onChange={e => setPostData({...postData, title: e.target.value})} />
          <textarea className="w-full p-2 border rounded text-sm h-32" placeholder="বিস্তারিত লিখুন..." value={postData.content} onChange={e => setPostData({...postData, content: e.target.value})} />
          <button type="submit" className="w-full bg-[#00897b] text-white py-2 rounded shadow font-bold">পোস্ট করুন</button>
        </form>
      )}

      {/* --- 2. QUIZ TAB --- */}
      {tab === 'quiz' && (
        <div className="space-y-4">
           <div className="bg-gray-50 p-3 rounded border">
              <label className="text-xs font-bold block mb-1">কুইজ তথ্য</label>
              <div className="grid grid-cols-2 gap-2 mb-2">
                 <select className="w-full p-1 border rounded text-sm" value={quizMeta.class} onChange={e => setQuizMeta({...quizMeta, class: e.target.value})}>
                    {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                 </select>
                 <input className="w-full p-1 border rounded text-sm" placeholder="Subject" value={quizMeta.subject} onChange={e => setQuizMeta({...quizMeta, subject: e.target.value})} />
              </div>
              <div className="grid grid-cols-2 gap-2 mb-2">
                  <input className="w-full p-1 border rounded text-sm" placeholder="Chapter" value={quizMeta.chapter} onChange={e => setQuizMeta({...quizMeta, chapter: e.target.value})} />
                  <input className="w-full p-1 border rounded text-sm" placeholder="Quiz Title" value={quizMeta.title} onChange={e => setQuizMeta({...quizMeta, title: e.target.value})} />
              </div>
           </div>
           {/* ... AI and Manual Sections (Keeping concise) ... */}
           <div className="bg-blue-50 p-3 rounded border border-blue-200">
             <h4 className="text-sm font-bold text-blue-800 mb-2">AI কুইজ মেকার</h4>
             <textarea className="w-full p-2 border rounded text-sm h-20 mb-2" placeholder="টেক্সট পেস্ট করুন..." value={rawText} onChange={e => setRawText(e.target.value)} />
             <button onClick={generateQuizAI} disabled={aiLoading} className="w-full bg-blue-600 text-white text-sm py-1 rounded">{aiLoading ? '...' : 'Generate'}</button>
           </div>
           <div className="bg-yellow-50 p-3 rounded border border-yellow-200">
             <h4 className="text-sm font-bold text-yellow-800 mb-2">ম্যানুয়ালি যোগ</h4>
             <input className="w-full p-2 border rounded text-sm mb-2" placeholder="প্রশ্ন..." value={manualQ} onChange={e => setManualQ(e.target.value)} />
             <div className="grid grid-cols-2 gap-2 mb-2">
                {manualOps.map((op, i) => <input key={i} className="w-full p-1 border rounded text-xs" placeholder={`অপশন ${i+1}`} value={op} onChange={e => {const n=[...manualOps];n[i]=e.target.value;setManualOps(n)}} />)}
             </div>
             <div className="flex items-center gap-2">
                <select className="border p-1 rounded text-xs" value={manualAns} onChange={e => setManualAns(Number(e.target.value))}><option value={0}>1</option><option value={1}>2</option><option value={2}>3</option><option value={3}>4</option></select>
                <button onClick={addManualQuestion} className="bg-gray-700 text-white text-xs px-3 py-1 rounded ml-auto">Add (+)</button>
             </div>
           </div>
           <div className="border-t pt-2">
             <button onClick={uploadQuiz} className="w-full bg-green-600 text-white font-bold py-2 rounded shadow">পাবলিশ কুইজ ({quizDraft.length})</button>
           </div>
        </div>
      )}

      {/* --- 3. MANAGE TAB --- */}
      {tab === 'manage' && (
        <div>
           <div className="flex gap-2 mb-3">
              <button onClick={() => setManageType('posts')} className={`flex-1 text-xs py-1 rounded border ${manageType === 'posts' ? 'bg-teal-100 border-teal-500' : 'bg-white'}`}>সব পোস্ট</button>
              <button onClick={() => setManageType('quizzes')} className={`flex-1 text-xs py-1 rounded border ${manageType === 'quizzes' ? 'bg-teal-100 border-teal-500' : 'bg-white'}`}>সব কুইজ</button>
           </div>
           <div className="max-h-60 overflow-y-auto space-y-2">
              {manageList.map((item) => (
                <div key={item.id} className="flex justify-between items-center bg-gray-50 p-2 rounded border text-sm">
                   <div className="overflow-hidden w-48"><div className="font-bold truncate">{item.title}</div><div className="text-xs text-gray-500">{item.class}</div></div>
                   <button onClick={() => deleteItem(item.id)} className="text-red-600"><i className="fas fa-trash"></i></button>
                </div>
              ))}
           </div>
        </div>
      )}

      {/* --- 4. SETTINGS TAB (NEW) --- */}
      {tab === 'settings' && (
        <div className="space-y-4">
            
            {/* Category Manager */}
            <div className="border rounded p-3 bg-gray-50">
                <h4 className="font-bold text-gray-700 mb-2 text-sm border-b pb-1">১. অ্যাপ ক্যাটাগরি / ফিচার</h4>
                <div className="space-y-2 mb-3">
                    {categories.map(c => (
                        <div key={c.id} className="flex items-center justify-between bg-white p-2 rounded shadow-sm">
                            <div className="flex items-center gap-2">
                                <i className={`fas ${c.icon} text-teal-600 w-6 text-center`}></i>
                                <span className="text-sm font-bold">{c.name}</span>
                                <span className="text-xs text-gray-400">({c.id})</span>
                            </div>
                            <div className="flex gap-2">
                                <button onClick={() => toggleCategory(c.id)} className={`text-xs px-2 py-1 rounded ${c.active ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-500'}`}>
                                    {c.active ? 'On' : 'Off'}
                                </button>
                                <button onClick={() => deleteCategory(c.id)} className="text-red-500 px-1"><i className="fas fa-trash"></i></button>
                            </div>
                        </div>
                    ))}
                </div>
                <div className="flex gap-1">
                    <input className="flex-1 p-1 border rounded text-xs" placeholder="নাম (ex: Sports)" value={newCatName} onChange={e => setNewCatName(e.target.value)} />
                    <input className="w-20 p-1 border rounded text-xs" placeholder="ID (ex: sports)" value={newCatId} onChange={e => setNewCatId(e.target.value)} />
                    <select className="w-20 p-1 border rounded text-xs" value={newCatIcon} onChange={e => setNewCatIcon(e.target.value)}>
                        <option value="fa-star">Star</option>
                        <option value="fa-futbol">Sport</option>
                        <option value="fa-newspaper">News</option>
                        <option value="fa-gamepad">Game</option>
                        <option value="fa-music">Music</option>
                        <option value="fa-video">Video</option>
                        <option value="fa-book">Book</option>
                        <option value="fa-globe">Globe</option>
                    </select>
                    <button onClick={addCategory} className="bg-teal-600 text-white px-3 rounded text-xs">Add</button>
                </div>
            </div>

            {/* Class Manager */}
            <div className="border rounded p-3 bg-gray-50">
                <h4 className="font-bold text-gray-700 mb-2 text-sm border-b pb-1">২. ক্লাস লিস্ট</h4>
                <div className="max-h-40 overflow-y-auto space-y-1 mb-3">
                    {classes.map(c => (
                        <div key={c.id} className="flex justify-between items-center bg-white p-2 rounded shadow-sm text-sm">
                            <span>{c.name}</span>
                            <button onClick={() => deleteClass(c.id)} className="text-red-500 text-xs"><i className="fas fa-trash"></i></button>
                        </div>
                    ))}
                </div>
                <div className="flex gap-1">
                    <input className="flex-1 p-1 border rounded text-xs" placeholder="ক্লাসের নাম (ex: Admission)" value={newClassName} onChange={e => setNewClassName(e.target.value)} />
                    <input className="w-24 p-1 border rounded text-xs" placeholder="ID (ex: admission)" value={newClassId} onChange={e => setNewClassId(e.target.value)} />
                    <button onClick={addClass} className="bg-teal-600 text-white px-3 rounded text-xs">Add</button>
                </div>
            </div>
        </div>
      )}

    </div>
  );
};

export default AdminPanel;