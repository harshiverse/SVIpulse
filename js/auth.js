// js/auth.js

import { auth, db } from "./firebase.js";

import {
  signInWithEmailAndPassword,
  signInWithPopup,
  GoogleAuthProvider,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.7.0/firebase-auth.js";

import {
  doc,
  getDoc,
  setDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.7.0/firebase-firestore.js";

// --------------------
// CREATE USER IN FIRESTORE (IF NOT EXISTS)
// --------------------
async function createUserIfNotExists(user) {
  const userRef = doc(db, "users", user.uid);
  const userSnap = await getDoc(userRef);

  if (!userSnap.exists()) {
    await setDoc(userRef, {
      name: user.displayName || "User",
      email: user.email,
      role: "student", // DEFAULT ROLE
      createdAt: serverTimestamp()
    });
    console.log("User document created in Firestore");
  } else {
    console.log("User document already exists");
  }
}

// --------------------
// AUTH STATE OBSERVER (SINGLE SOURCE OF TRUTH)
// --------------------
onAuthStateChanged(auth, async (user) => {
  if (!user) return;

  console.log("Auth user detected:", user.uid);

  // Create user document if it doesn't exist
  await createUserIfNotExists(user);

  const userRef = doc(db, "users", user.uid);
  const userSnap = await getDoc(userRef);

  if (!userSnap.exists()) {
    console.error("User doc missing in Firestore");
    return;
  }

  const role = userSnap.data().role;
  console.log("User role:", role);

  const currentPage = window.location.pathname;

  // 🔁 Redirect logic
  if (role === "admin" && !currentPage.includes("admin.html")) {
    window.location.href = "admin.html";
  }

  if (role === "student" && currentPage.includes("login.html")) {
    window.location.href = "index.html";
  }
});

// --------------------
// DOM EVENTS
// --------------------
document.addEventListener("DOMContentLoaded", () => {

  // Email / Password Login
  const loginForm = document.getElementById("loginForm");
  if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const email = document.getElementById("email").value;
      const password = document.getElementById("password").value;

      if (!email || !password) {
        console.error("Email and password required");
        return;
      }

      try {
        await signInWithEmailAndPassword(auth, email, password);
        console.log("Email/password login successful");
        // Redirect handled by onAuthStateChanged
      } catch (err) {
        console.error("Login error:", err.message);
      }
    });
  }

  // Google Sign-In
  const googleBtn = document.getElementById("googleSignIn");
  if (googleBtn) {
    googleBtn.addEventListener("click", async () => {
      try {
        const provider = new GoogleAuthProvider();
        await signInWithPopup(auth, provider);
        console.log("Google sign-in successful");
        // Redirect handled by onAuthStateChanged
      } catch (err) {
        console.error("Google sign-in error:", err.message);
      }
    });
  }
});
