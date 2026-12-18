import { useEffect, useState } from "react";
import {
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
} from "firebase/auth";
import { doc, getDoc, setDoc, serverTimestamp } from "firebase/firestore";
import { auth, db, googleProvider } from "../config/firebase";
import { AuthContext } from "./contexts";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        setUser(firebaseUser);
        try {
          const userRef = doc(db, "users", firebaseUser.uid);
          const snap = await getDoc(userRef);
          if (!snap.exists()) {
            await setDoc(userRef, {
              uid: firebaseUser.uid,
              email: firebaseUser.email || "",
              displayName: firebaseUser.displayName || "Utilisateur Viflix",
              photoURL: firebaseUser.photoURL || "",
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          } else {
            // Si un pseudo personnalisé existe dans Firestore, on s'assure qu'il est reflété
            const data = snap.data();
            if (
              data.displayName &&
              data.displayName !== firebaseUser.displayName
            ) {
              setUser((prev) =>
                prev ? { ...prev, displayName: data.displayName } : prev,
              );
            }
          }
        } catch (err) {
          console.error("Erreur profil Firestore :", err);
        }
      } else {
        setUser(null);
      }
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const loginWithGoogle = async () => {
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      if (
        error.code === "auth/popup-blocked" ||
        error.code === "auth/cancelled-popup-request"
      ) {
        await signInWithRedirect(auth, googleProvider);
      } else {
        console.error("Erreur connexion Google :", error);
        throw error;
      }
    }
  };

  const updateDisplayName = async (newName) => {
    const trimmed = newName.trim();
    if (!auth.currentUser || trimmed.length < 2) return;

    const uid = auth.currentUser.uid;

    // 1. Mise à jour dans Firebase Auth
    await updateProfile(auth.currentUser, { displayName: trimmed });

    // 2. Mise à jour dans Firestore (users/{uid})
    const userRef = doc(db, "users", uid);
    await setDoc(
      userRef,
      {
        displayName: trimmed,
        updatedAt: serverTimestamp(),
      },
      { merge: true },
    );

    // 3. Mise à jour immédiate de l'UI (sidebar, modale, cartes 9:16)
    setUser((prev) => (prev ? { ...prev, displayName: trimmed } : prev));
  };

  const logout = async () => {
    await signOut(auth);
  };

  return (
    <AuthContext.Provider
      value={{ user, authLoading, loginWithGoogle, logout, updateDisplayName }}
    >
      {children}
    </AuthContext.Provider>
  );
}
