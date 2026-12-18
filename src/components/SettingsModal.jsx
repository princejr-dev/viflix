import { useState } from "react";
import { X, User, Check, LogOut, Loader2 } from "lucide-react";

export default function SettingsModal({
  user,
  onClose,
  onUpdateDisplayName,
  onRequestLogout,
}) {
  const [nameInput, setNameInput] = useState(user?.displayName || "");
  const [isSaving, setIsSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = nameInput.trim();

    if (trimmed.length < 2) {
      setErrorMsg("Le pseudo doit contenir au moins 2 caractères.");
      return;
    }

    setErrorMsg("");
    setIsSaving(true);
    try {
      await onUpdateDisplayName(trimmed);
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2000);
    } catch (error) {
      console.error("Erreur mise à jour pseudo :", error);
      setErrorMsg("Impossible de mettre à jour le pseudo pour le moment.");
    } finally {
      setIsSaving(false);
    }
  };

  const initial = (
    user?.displayName?.[0] ||
    user?.email?.[0] ||
    "U"
  ).toUpperCase();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md overflow-hidden rounded-3xl border border-white/10 bg-[#111116] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="absolute inset-x-0 top-0 h-0.5 bg-linear-to-r from-transparent via-[#c74545] to-transparent" />

        {/* En-tête */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#d65353]">
              Paramètres
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="flex h-9 w-9 items-center justify-center rounded-full text-gray-400 hover:bg-white/8 hover:text-white transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Aperçu profil */}
        <div className="flex items-center gap-3.5 rounded-2xl border border-white/8 bg-[#0b0b10] p-3.5 mb-6">
          {user?.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName || "Profil"}
              className="w-11 h-11 rounded-full shrink-0 object-cover"
            />
          ) : (
            <div className="w-11 h-11 rounded-full bg-[#c74545] flex items-center justify-center text-sm font-bold text-white shrink-0">
              {initial}
            </div>
          )}
          <div className="min-w-0">
            <p className="text-sm font-bold text-white truncate">
              {user?.displayName || "Utilisateur"}
            </p>
            <p className="text-xs text-gray-500 truncate">
              {user?.email || "Connecté via le cloud"}
            </p>
          </div>
        </div>

        {/* Formulaire de modification du pseudo */}
        <form onSubmit={handleSubmit} className="space-y-3">
          <label
            htmlFor="viflix-display-name"
            className="block text-xs font-semibold text-gray-300"
          >
            Modifier le pseudo
          </label>

          <div className="relative">
            <User className="w-4 h-4 text-gray-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="viflix-display-name"
              type="text"
              maxLength={32}
              value={nameInput}
              onChange={(e) => {
                setNameInput(e.target.value);
                if (errorMsg) setErrorMsg("");
              }}
              placeholder="Ton pseudo..."
              className="w-full rounded-xl border border-white/10 bg-[#0b0b10] pl-10 pr-4 py-2.5 text-sm text-white placeholder-gray-600 focus:outline-none focus:border-[#c74545] transition"
            />
          </div>

          {errorMsg && <p className="text-xs text-rose-400">{errorMsg}</p>}

          <div className="flex items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={
                isSaving || nameInput.trim() === (user?.displayName || "")
              }
              className="flex items-center justify-center gap-2 rounded-xl bg-[#c74545] hover:bg-[#b33a3a] disabled:opacity-50 px-5 py-2.5 text-xs font-semibold text-white transition cursor-pointer"
            >
              {isSaving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : savedToast ? (
                <Check className="w-4 h-4" />
              ) : null}
              <span>{savedToast ? "Enregistré" : "Valider"}</span>
            </button>
          </div>
        </form>

        <div className="my-6 h-px bg-white/8" />

        {/* Déconnexion centralisée */}
        <button
          type="button"
          onClick={onRequestLogout}
          className="w-full flex items-center justify-center gap-2 rounded-xl border border-rose-500/25 bg-rose-500/10 hover:bg-rose-500/20 px-4 py-3 text-sm font-semibold text-rose-400 transition cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
          <span>Se déconnecter</span>
        </button>
      </div>
    </div>
  );
}
