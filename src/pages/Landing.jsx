import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Play,
  Clapperboard,
  Bookmark,
  Star,
  Check,
  Layers3,
  Tv,
  Clock3,
  Plus,
} from "lucide-react";
import { useAuth } from "../context/contexts";

const features = [
  {
    icon: Layers3,
    title: "Une bibliothèque organisée",
    description:
      "Retrouve tous tes K-Dramas au même endroit et classe-les selon ton propre rythme.",
  },
  {
    icon: Clock3,
    title: "Un suivi précis",
    description:
      "Reprends chaque série là où tu l'as laissée et suis ta progression épisode par épisode.",
  },
  {
    icon: Star,
    title: "Tes propres appréciations",
    description:
      "Note tes séries, ajoute tes favoris et garde une trace de tes impressions.",
  },
];

export default function Landing() {
  const { user, authLoading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    document.title = "Ton univers K-Drama - VIFLIX";
    if (!authLoading && user) {
      navigate("/home", { replace: true });
    }
  }, [user, authLoading, navigate]);

  return (
    <div className="min-h-screen overflow-hidden bg-[#09090d] text-white selection:bg-[#c74545] selection:text-white">
      {/* Background */}
      <div className="pointer-events-none fixed inset-0">
        <div className="absolute -top-60 left-1/2 h-[600px] w-[900px] -translate-x-1/2 rounded-full bg-[#c74545]/[0.09] blur-[150px]" />
        <div className="absolute right-[-200px] top-[45%] h-[450px] w-[450px] rounded-full bg-[#7f2424]/[0.07] blur-[130px]" />
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.018)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.018)_1px,transparent_1px)] bg-[size:72px_72px] opacity-30" />
      </div>

      {/* Navbar */}
      <header className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 py-5 sm:px-6 sm:py-6 lg:px-10">
        <Link to="/" className="group flex items-center gap-2">
          <span className="text-[30px] font-['Bebas_Neue'] tracking-[0.13em] text-[#d65353]">
            VIFLIX
          </span>
          <span className="mt-1 h-1.5 w-1.5 rounded-full bg-[#c74545]" />
        </Link>

        <nav className="flex shrink-0 items-center gap-3 sm:gap-7">
          <Link
            to="/home"
            className="hidden text-sm text-gray-400 transition hover:text-white sm:block"
          >
            Catalogue
          </Link>

          <Link
            to="/login"
            className="whitespace-nowrap text-xs font-medium text-gray-300 transition hover:text-white sm:text-sm"
          >
            Se connecter
          </Link>

          <Link
            to="/login"
            className="group flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-3 py-2 text-[11px] font-semibold text-[#111116] transition hover:bg-gray-200 sm:gap-2 sm:px-5 sm:py-2.5 sm:text-sm"
          >
            Créer un compte
            <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-1 sm:h-4 sm:w-4" />
          </Link>
        </nav>
      </header>

      <main className="relative z-10">
        {/* Hero */}
        <section className="mx-auto grid max-w-7xl items-center gap-16 px-6 pb-24 pt-16 lg:grid-cols-2 lg:gap-10 lg:px-10 lg:pb-32 lg:pt-24">
          <div className="relative z-10">
            <div className="mb-8 inline-flex items-center gap-2.5 rounded-full border border-[#c74545]/25 bg-[#c74545]/[0.07] px-4 py-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[#d65353] shadow-[0_0_10px_#c74545]" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#e58b8b]">
                Ton espace dédié aux K-Dramas
              </span>
            </div>

            <h1 className="max-w-2xl text-5xl font-bold leading-[1.08] tracking-[-0.045em] sm:text-6xl lg:text-[76px]">
              Chaque histoire
              <br />
              mérite sa{" "}
              <span className="relative inline-block text-[#d65353]">
                mémoire.
                <span className="absolute -bottom-1 left-0 h-[3px] w-full bg-gradient-to-r from-[#c74545] to-transparent opacity-70" />
              </span>
            </h1>

            <p className="mt-8 max-w-lg text-base leading-8 text-gray-400 sm:text-lg">
              Ton univers K-Drama, organisé à ta façon. Suis tes épisodes,
              retrouve tes séries préférées et construis une bibliothèque qui te
              ressemble.
            </p>

            <div className="mt-10 flex flex-col gap-4 sm:flex-row">
              <Link
                to="/login"
                className="group flex items-center justify-center gap-3 rounded-xl bg-[#c74545] px-7 py-4 text-sm font-semibold text-white shadow-[0_8px_35px_rgba(199,69,69,0.22)] transition duration-300 hover:-translate-y-1 hover:bg-[#d65353] hover:shadow-[0_12px_40px_rgba(199,69,69,0.3)]"
              >
                Créer mon espace
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>

              <Link
                to="/home"
                className="group flex items-center justify-center gap-3 rounded-xl border border-white/10 bg-white/[0.035] px-7 py-4 text-sm font-semibold text-gray-200 transition hover:border-white/20 hover:bg-white/[0.07]"
              >
                <Play className="h-4 w-4 fill-current" />
                Explorer le catalogue
              </Link>
            </div>

            <div className="mt-12 flex items-center gap-5 border-t border-white/[0.07] pt-7">
              <div className="flex -space-x-2">
                <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#09090d] bg-[#28232a]">
                  <Tv className="h-4 w-4 text-gray-300" />
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#09090d] bg-[#3b2528]">
                  <Bookmark className="h-4 w-4 text-[#e58b8b]" />
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#09090d] bg-[#292a35]">
                  <Star className="h-4 w-4 text-amber-300" />
                </div>
              </div>
              <p className="text-xs leading-5 text-gray-500">
                Une bibliothèque personnelle.
                <br />
                Tes séries, tes règles, ton univers.
              </p>
            </div>
          </div>

          {/* Visual library preview */}
          <div className="relative mx-auto w-full max-w-[530px] lg:ml-auto">
            <div className="absolute -inset-8 rounded-full bg-[#c74545]/[0.10] blur-[90px]" />

            <div className="relative rotate-[1deg] rounded-[26px] border border-white/[0.12] bg-[#15151c]/95 p-4 shadow-[0_35px_100px_rgba(0,0,0,0.55)] backdrop-blur-xl sm:p-6">
              <div className="flex items-center justify-between border-b border-white/[0.07] pb-5">
                <div>
                  <div className="flex items-center gap-2">
                    <Clapperboard className="h-4 w-4 text-[#d65353]" />
                    <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gray-500">
                      Espace personnel
                    </span>
                  </div>
                  <h2 className="mt-2 text-xl font-semibold tracking-tight">
                    Ma bibliothèque
                  </h2>
                </div>
                <div className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.04]">
                  <Plus className="h-4 w-4 text-gray-300" />
                </div>
              </div>

              <div className="mt-6 grid grid-cols-3 gap-3">
                {[
                  { value: "04", label: "En cours", color: "text-sky-400" },
                  { value: "28", label: "Terminés", color: "text-emerald-400" },
                  { value: "12", label: "À regarder", color: "text-[#d65353]" },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl border border-white/[0.07] bg-white/[0.025] p-3.5 sm:p-4"
                  >
                    <p className={`text-2xl font-semibold ${item.color}`}>
                      {item.value}
                    </p>
                    <p className="mt-1 text-[10px] text-gray-500 sm:text-xs">
                      {item.label}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-7 flex items-center justify-between">
                <p className="text-xs font-semibold text-gray-300">
                  Reprendre le visionnage
                </p>
                <span className="text-[10px] text-gray-500">Voir tout</span>
              </div>

              <div className="mt-3 space-y-3">
                <div className="group flex items-center gap-3 rounded-xl border border-white/[0.07] bg-[#0e0e13] p-3 transition hover:border-white/15">
                  <div className="flex h-[68px] w-[54px] shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#572b39] via-[#321d2b] to-[#17151d]">
                    <Play className="h-5 w-5 text-white/70" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold">
                        Queen of Tears
                      </p>
                      <span className="rounded-md bg-sky-500/10 px-2 py-1 text-[9px] font-semibold text-sky-400">
                        EN COURS
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-gray-500">
                      Épisode 12 sur 16
                    </p>
                    <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-white/[0.08]">
                      <div className="h-full w-3/4 rounded-full bg-[#c74545]" />
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 rounded-xl border border-white/[0.07] bg-[#0e0e13] p-3">
                  <div className="flex h-[68px] w-[54px] shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#394b57] via-[#26353d] to-[#171a20]">
                    <Tv className="h-5 w-5 text-white/70" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-sm font-semibold">Moving</p>
                      <span className="rounded-md bg-emerald-500/10 px-2 py-1 text-[9px] font-semibold text-emerald-400">
                        TERMINÉ
                      </span>
                    </div>
                    <div className="mt-2 flex items-center gap-1.5 text-[11px] text-gray-500">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      <span className="text-gray-300">9.5 / 10</span>
                      <span className="mx-1 text-gray-700">•</span>
                      Ma note
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-white/[0.07] pt-4">
                <div className="flex items-center gap-2 text-[10px] text-gray-500">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                  Ta bibliothèque, toujours accessible
                </div>
                <Check className="h-4 w-4 text-emerald-400" />
              </div>
            </div>

            <div className="absolute -bottom-7 -left-5 hidden rounded-xl border border-white/10 bg-[#1a171c] px-4 py-3 shadow-2xl sm:block">
              <div className="flex items-center gap-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#c74545]/15">
                  <Bookmark className="h-4 w-4 text-[#d65353]" />
                </div>
                <div>
                  <p className="text-xs font-semibold">Tes favoris</p>
                  <p className="mt-0.5 text-[10px] text-gray-500">
                    À portée de main
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="relative border-t border-white/[0.07] bg-[#0d0d12]/80">
          <div className="mx-auto max-w-7xl px-6 py-20 lg:px-10 lg:py-24">
            <div className="max-w-xl">
              <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#d65353]">
                Pensé pour les passionnés
              </p>
              <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
                Plus qu'un catalogue.
                <span className="text-gray-500"> Ton espace personnel.</span>
              </h2>
            </div>

            <div className="mt-12 grid gap-4 md:grid-cols-3">
              {features.map((feature, index) => {
                const Icon = feature.icon;

                return (
                  <div
                    key={feature.title}
                    className="group rounded-2xl border border-white/[0.07] bg-white/[0.02] p-7 transition duration-300 hover:-translate-y-1 hover:border-[#c74545]/30 hover:bg-white/[0.04]"
                  >
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#c74545]/20 bg-[#c74545]/[0.08]">
                      <Icon className="h-5 w-5 text-[#d65353]" />
                    </div>
                    <p className="mt-7 text-xs font-semibold text-gray-600">
                      0{index + 1}
                    </p>
                    <h3 className="mt-2 text-lg font-semibold">
                      {feature.title}
                    </h3>
                    <p className="mt-3 text-sm leading-7 text-gray-500">
                      {feature.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="relative overflow-hidden px-6 py-24">
          <div className="absolute left-1/2 top-1/2 h-[350px] w-[600px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#c74545]/[0.09] blur-[110px]" />
          <div className="relative mx-auto max-w-3xl text-center">
            <p className="text-[10px] font-semibold uppercase tracking-[0.25em] text-[#d65353]">
              Bienvenue dans ton univers
            </p>
            <h2 className="mt-5 text-4xl font-bold tracking-tight sm:text-5xl">
              Tes prochains K-Dramas
              <br />
              commencent ici.
            </h2>
            <p className="mx-auto mt-5 max-w-lg text-sm leading-7 text-gray-500">
              Crée ton espace personnel et commence à organiser toutes les
              histoires que tu aimes.
            </p>
            <Link
              to="/login"
              className="group mt-9 inline-flex items-center gap-3 rounded-xl bg-[#c74545] px-8 py-4 text-sm font-semibold text-white shadow-[0_8px_35px_rgba(199,69,69,0.2)] transition hover:-translate-y-1 hover:bg-[#d65353]"
            >
              Rejoindre Viflix
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative border-t border-white/[0.07]">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-6 py-7 sm:flex-row lg:px-10">
          <span className="text-2xl font-['Bebas_Neue'] tracking-[0.13em] text-[#c74545]">
            VIFLIX
          </span>
          <p className="text-center text-[11px] text-gray-600">
            VIFLIX — Ta bibliothèque personnelle de K-Dramas.
          </p>
          <p className="text-[11px] text-gray-600">Powered by TMDB</p>
        </div>
      </footer>
    </div>
  );
}
