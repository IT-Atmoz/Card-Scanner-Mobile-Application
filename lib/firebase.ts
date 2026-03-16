import { initializeApp, getApps } from 'firebase/app';
import { getDatabase } from 'firebase/database';

const firebaseConfig = {
  apiKey: "AIzaSyCOrnsmxv9nJwvrWTjYwFyaNniF_34vBQQ",
  authDomain: "scanner-reactnative-app.firebaseapp.com",
  databaseURL: "https://scanner-reactnative-app-default-rtdb.firebaseio.com",
  projectId: "scanner-reactnative-app",
  storageBucket: "scanner-reactnative-app.firebasestorage.app",
  messagingSenderId: "285115380270",
  appId: "1:285115380270:web:31a1d9d5301c62fe1465bf",
  measurementId: "G-FMGDPZ8LT8",
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

export const database = getDatabase(app);

export type BusinessCard = {
  id: string;
  name: string;
  company: string;
  position: string;
  email: string;
  phone: string;
  website: string;
  address: string;
  notes: string;
  imageUrl: string;
  createdAt: number;
  updatedAt: number;
};

export default app;
