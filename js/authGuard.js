import { auth } from './firebase.js';
import { 
    onAuthStateChanged,
    signOut
} from "https://www.gstatic.com/firebasejs/12.7.0/firebase-auth.js";

// Wait for DOM to be fully loaded
document.addEventListener('DOMContentLoaded', () => {
    // Check authentication status
    onAuthStateChanged(auth, (user) => {
        if (!user) {
            // User not logged in, redirect to login page
            window.location.href = 'login.html';
        } else {
            // User is logged in, update UI
            updateUserIndicator(user);
            initializeLogout();
        }
    });
});

/**
 * Update user indicator with actual user email
 */
function updateUserIndicator(user) {
    const userIndicator = document.querySelector('.user-indicator');
    if (userIndicator && user.email) {
        userIndicator.textContent = `Logged in as ${user.email}`;
    }
}

/**
 * Initialize logout button functionality
 */
function initializeLogout() {
    const logoutBtn = document.querySelector('.logout-btn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', handleLogout);
    }
}

/**
 * Handle logout
 */
async function handleLogout() {
    try {
        await signOut(auth);
        window.location.href = 'login.html';
    } catch (error) {
        console.error('Logout error:', error.message);
    }
}

