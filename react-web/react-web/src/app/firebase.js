import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { GoogleAuthProvider } from "firebase/auth";
const firebaseConfig = {
  apiKey: "AIzaSyCmhutqTEaiu31aSEAjt3Dnq2M9z3rN1SU",
  authDomain: "finalproject-7bdc8.firebaseapp.com",
  projectId: "finalproject-7bdc8",
  storageBucket: "finalproject-7bdc8.firebasestorage.app",
  messagingSenderId: "428854631551",
  appId: "1:428854631551:web:95ddcabb904f9379c5f34a",
  measurementId: "G-HQTJLM1F8M"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: "select_account",
});

export default app;