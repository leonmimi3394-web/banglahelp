import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Configuration provided by user
const firebaseConfig = {
  apiKey: "AIzaSyCrVDBdMiZ7k2_5SxVoeTzJLGRGjguMPnw",
  authDomain: "banglahelp-16196.firebaseapp.com",
  projectId: "banglahelp-16196",
  storageBucket: "banglahelp-16196.firebasestorage.app",
  messagingSenderId: "77236552302",
  appId: "1:77236552302:web:ef7fda0a2291d931c01c7f"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);