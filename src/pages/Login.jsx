import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  Cloud,
  Smartphone,
  Loader2,
  Clapperboard,
  Star,
  ExternalLink,
  Copy,
  Check,
} from "lucide-react";
import { useAuth } from "../context/contexts";
import {
  isInAppBrowser,
  isAndroid,
  openInExternalBrowser,
  copyCurrentUrl,
} from "../utils/inAppBrowser";

export default function Login() {
  const { user, authLoading, loginWithGoogle } = useAuth();
  const navigate = useNavigate();
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const inApp = isInAppBrowser();
  const [copied, setCopied] = useState(false);

  const handleCopyLink = async () => {
    const ok = await copyCurrentUrl();
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleOpenExternal = () => {
    openInExternalBrowser();
  };

  useEffect(() => {
    document.title = "Connexion - VIFLIX";
    if (!authLoading && user) {
      navigate("/home", { replace: true });
    }
  }, [user, authLoading, navigate]);

  const handleGoogleSignIn = async () => {
    setErrorMsg("");
    setIsSigningIn(true);

    try {
      await loginWithGoogle();
      navigate("/home", { replace: true });
    } catch {
      setErrorMsg(
        "La connexion avec Google a été annulée ou bloquée. Réessaie.",
      );
      setIsSigningIn(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col overflow-hidden bg-[#09090d] text-white selection:bg-[#c74545] selection:text-white">
      {/* Background optimisé mobile (zéro blur GPU) */}
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_25%,rgba(199,69,69,0.12),transparent_55%),radial-gradient(circle_at_85%_85%,rgba(127,36,36,0.10),transparent_50%)]" />
        <div className="hidden sm:block absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.018)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.018)_1px,transparent_1px)] bg-size-[64px_64px] opacity-20" />
      </div>

      {/* Header */}
      <header className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-7 sm:px-10">
        <Link to="/" className="inline-flex items-center gap-2">
          <span className="text-3xl font-['Bebas_Neue'] tracking-[0.15em] text-[#d65353]">
            VIFLIX
          </span>
          <span className="mt-1 h-1.5 w-1.5 rounded-full bg-[#c74545]" />
        </Link>

        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs text-gray-500 transition hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Retour à l'accueil
        </Link>
      </header>

      {/* Login card */}
      <main className="relative z-10 flex flex-1 items-center justify-center px-5 py-10 sm:px-8">
        <div className="w-full max-w-107.5">
          <div className="rounded-[26px] border border-white/9 bg-[#14141b] p-7 shadow-2xl sm:p-10">
            {/* Heading */}
            <div className="mb-9 text-center">
              <div className="mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#c74545]/20 bg-[#c74545]/9 shadow-[0_0_35px_rgba(199,69,69,0.08)]">
                <Clapperboard className="h-6 w-6 text-[#d65353]" />
              </div>

              <p className="text-[10px] font-semibold uppercase tracking-[0.23em] text-[#d65353]">
                Bienvenue sur Viflix
              </p>

              <h1 className="mt-3 text-3xl font-bold tracking-tight">
                Retrouve ton univers.
              </h1>

              <p className="mx-auto mt-4 max-w-sm text-sm leading-7 text-gray-500">
                Connecte-toi pour retrouver ta bibliothèque et sauvegarder
                automatiquement tes activités.
              </p>
            </div>

            {/* Authentication */}
            <div>
              {errorMsg && (
                <div
                  role="alert"
                  className="mb-5 rounded-xl border border-rose-500/25 bg-rose-500/8 p-4 text-xs leading-6 text-rose-300"
                >
                  {errorMsg}
                </div>
              )}

              {inApp ? (
                <div className="rounded-2xl border border-[#c74545]/30 bg-[#c74545]/10 p-4 space-y-3 text-center">
                  <p className="text-xs text-gray-200 leading-relaxed">
                    Pour te connecter avec Google, ouvre Viflix dans ton
                    navigateur habituel. Tu peux aussi toucher les{" "}
                    <span className="font-semibold text-white">
                      trois points
                    </span>{" "}
                    en haut à droite puis{" "}
                    <span className="font-semibold text-white">
                      Ouvrir dans le navigateur
                    </span>
                    .
                  </p>

                  {isAndroid() && (
                    <button
                      type="button"
                      onClick={handleOpenExternal}
                      className="w-full flex items-center justify-center gap-2 rounded-xl bg-[#c74545] hover:bg-[#b33a3a] px-4 py-3 text-sm font-semibold text-white transition cursor-pointer"
                    >
                      <ExternalLink className="w-4 h-4" />
                      <span>Ouvrir dans le navigateur</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleCopyLink}
                    className={`w-full flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs font-semibold transition cursor-pointer ${
                      isAndroid()
                        ? "border border-white/15 bg-white/5 hover:bg-white/10 text-gray-200"
                        : "bg-[#c74545] hover:bg-[#b33a3a] text-white py-3 text-sm"
                    }`}
                  >
                    {copied ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-400" />
                        <span>Lien copié</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>Copier le lien</span>
                      </>
                    )}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={isSigningIn}
                  className="group flex w-full cursor-pointer items-center justify-center gap-3 rounded-xl bg-white px-5 py-4 text-sm font-semibold text-[#17171b] transition duration-300 hover:-translate-y-0.5 hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
                >
                  {isSigningIn ? (
                    <Loader2 className="h-5 w-5 animate-spin text-gray-600" />
                  ) : (
                    <svg className="h-5 w-5" viewBox="0 0 24 24">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                      />
                    </svg>
                  )}

                  <span>
                    {isSigningIn
                      ? "Connexion en cours..."
                      : "Continuer avec Google"}
                  </span>

                  {!isSigningIn && (
                    <ArrowRight className="ml-auto h-4 w-4 text-gray-400 transition-transform group-hover:translate-x-1" />
                  )}
                </button>
              )}

              <div className="my-7 flex items-center gap-4">
                <div className="h-px flex-1 bg-white/8" />
                <span className="text-[10px] uppercase tracking-wider text-gray-600">
                  Connexion sécurisée
                </span>
                <div className="h-px flex-1 bg-white/8" />
              </div>

              {/* Benefits */}
              <div className="space-y-4">
                {[
                  {
                    icon: Cloud,
                    title: "Sauvegarde automatique",
                    description: "Ta bibliothèque reste enregistrée.",
                  },
                  {
                    icon: Smartphone,
                    title: "Synchronisation",
                    description: "Retrouve tes séries sur tes appareils.",
                  },
                  {
                    icon: ShieldCheck,
                    title: "Connexion simplifiée",
                    description: "Aucun mot de passe Viflix à créer.",
                  },
                ].map((item) => {
                  const Icon = item.icon;

                  return (
                    <div key={item.title} className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/4.5">
                        <Icon className="h-4 w-4 text-[#d65353]" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-gray-300">
                          {item.title}
                        </p>
                        <p className="mt-1 text-[11px] text-gray-500">
                          {item.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Guest access */}
              <div className="mt-7 border-t border-white/[0.07] pt-6 text-center">
                <Link
                  to="/home"
                  className="group inline-flex items-center gap-2 text-xs text-gray-500 transition hover:text-white"
                >
                  Continuer sans compte
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
                </Link>

                <p className="mt-2 text-[10px] text-gray-600">
                  Tes données resteront sauvegardées localement uniquement.
                </p>
              </div>
            </div>

            {/* Card footer */}
            <div className="mt-8 flex items-center justify-center gap-1.5 border-t border-white/6 pt-5 text-[10px] text-gray-600">
              <Star className="h-3 w-3 text-[#c74545]" />
              Ton univers K-Drama, à ta façon.
            </div>
          </div>
        </div>
      </main>

      <footer className="relative z-10 px-6 py-6 text-center text-[10px] text-gray-700">
        VIFLIX — Powered by TMDB
      </footer>
    </div>
  );
}
