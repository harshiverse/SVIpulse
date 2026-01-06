import { initializeApp } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-app.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-analytics.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/12.7.0/firebase-firestore.js";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAl2GeaelxTVNRBqSAmMFk3_yh4422P3Ys",
  authDomain: "svipulse.firebaseapp.com",
  projectId: "svipulse",
  storageBucket: "svipulse.firebasestorage.app",
  messagingSenderId: "395032414094",
  appId: "1:395032414094:web:525a5254c1e498ba8c86df",
  measurementId: "G-FSTLGBF8LF"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const auth = getAuth(app);
const db = getFirestore(app);

export { auth, db };