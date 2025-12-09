/**
 * Firebase Authentication module for Finance Tracker PWA.
 * Handles user sign in, sign out, and authentication state management.
 */
(function (global) {
  const firebaseServices = global.firebaseServices || {};
  const auth = firebaseServices.auth;

  if (!auth) {
    console.error(
      "[Auth] Firebase Auth not available. Ensure firebaseConfig.js runs before auth.js."
    );
  }

  let currentUser = null;
  const authSubscribers = new Set();

  function notifyAuthChange(user) {
    currentUser = user;
    authSubscribers.forEach((callback) => {
      try {
        callback(user);
      } catch (error) {
        console.error("[Auth] Subscriber error", error);
      }
    });
  }

  // Listen to auth state changes
  if (auth) {
    auth.onAuthStateChanged((user) => {
      notifyAuthChange(user);
    });
  }

  async function signIn(email, password) {
    if (!auth) {
      throw new Error("Authentication service not available");
    }

    try {
      const userCredential = await auth.signInWithEmailAndPassword(
        email,
        password
      );
      return userCredential.user;
    } catch (error) {
      console.error("[Auth] Sign in error", error);
      throw error;
    }
  }

  async function signUp(email, password) {
    if (!auth) {
      throw new Error("Authentication service not available");
    }

    try {
      const userCredential = await auth.createUserWithEmailAndPassword(
        email,
        password
      );
      return userCredential.user;
    } catch (error) {
      console.error("[Auth] Sign up error", error);
      throw error;
    }
  }

  async function signOut() {
    if (!auth) {
      throw new Error("Authentication service not available");
    }

    try {
      await auth.signOut();
    } catch (error) {
      console.error("[Auth] Sign out error", error);
      throw error;
    }
  }

  function getCurrentUser() {
    return currentUser || (auth ? auth.currentUser : null);
  }

  function subscribe(callback) {
    if (typeof callback !== "function") return () => {};
    authSubscribers.add(callback);
    // Immediately notify with current state
    callback(getCurrentUser());
    return () => authSubscribers.delete(callback);
  }

  const api = {
    signIn,
    signUp,
    signOut,
    getCurrentUser,
    subscribe,
  };

  global.authService = api;
})(window);

