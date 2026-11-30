import { initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database";

// 키는 .env 파일에서 불러옴
const app = initializeApp({
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  databaseURL: import.meta.env.VITE_FIREBASE_DB_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
});

export const db = getDatabase(app);
