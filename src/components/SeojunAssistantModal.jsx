import { useState } from "react";
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  CircleCheck,
  Loader2,
  MessageSquareText,
  ScanSearch,
  WandSparkles,
  Sparkles,
  Upload,
  X,
} from "lucide-react";
import { seojunAgent } from "../services/seojunAgent";
import { SeojunAgentError } from "../services/seojunAgentCore";
import { applyConfirmedViflixTask } from "../services/seojunAgentTasks";
import { resolveLocalIntent } from "../utils/seojunLocalRouter";

const errorMessages = {
  configuration_missing: "L’URL du service Seojun n’est pas configurée.",
  configuration_invalid: "L’URL du service Seojun est invalide.",
  unauthorized: "Reconnecte-toi à VIFLIX pour utiliser Seojun.",
  token_unavailable: "Impossible de renouveler la session Firebase.",
  forbidden: "Ce compte n’est pas autorisé à accéder à cette opération.",
  transmission_denied:
    "La demande a été refusée par la politique de transmission.",
  invalid_agent_response: "La réponse de Seojun n’a pas pu être validée.",
  invalid_response: "La réponse du service Seojun est invalide.",
  unsupported_command: "Cette commande n’est pas prise en charge.",
  tmdb_not_configured: "La recherche TMDB n’est pas configurée côté serveur.",
  tmdb_rate_limited:
    "TMDB limite temporairement les recherches. Réessaie plus tard.",
  tmdb_unavailable: "Le service TMDB est temporairement indisponible.",
  request_body_too_large: "La requête dépasse la taille maximale autorisée.",
  library_limit_exceeded:
    "L’analyse est indisponible : la bibliothèque dépasse la limite actuelle de 50 dramas.",
  network_error:
    "Impossible de joindre Seojun. Vérifie ta connexion et l’URL du service.",
  already_in_library: "Ce drama est déjà présent dans ta bibliothèque.",
  library_entry_missing:
    "Ce drama n’est plus dans ta bibliothèque. Relance l’analyse.",
  tmdb_match_required:
    "Aucune correspondance TMDB unique. Choisis le drama dans VIFLIX.",
  confirmation_required: "Confirme l’action avant toute modification.",
};

const tabs = [
  { id: "analyze", label: "Analyser", icon: ScanSearch },
  { id: "command", label: "Commande", icon: MessageSquareText },
  { id: "import", label: "Importer", icon: Upload },
];

function taskKey(task) {
  return `${task.type}:${task.tmdbId ?? task.query}`;
}

function taskTitle(task) {
  if (task.type === "import_drama") {
    return task.payload.updates.name || task.query || "Drama à importer";
  }
  return task.query || task.payload.updates.name || "Suggestion VIFLIX";
}

function taskTypeLabel(task) {
  if (task.type === "import_drama") return "Import";
  if (task.type === "enrich_metadata") return "Métadonnées";
  if (task.type === "suggest_complete") return "Progression";
  if (task.type === "resume_nudge") return "Reprise";
  return "Suggestion";
}

function isWriteTask(task) {
  return (
    (task.type === "import_drama" || task.type === "enrich_metadata") &&
    task.payload.action === "upsertDrama"
  );
}

export default function SeojunAssistantModal({
  libraryMap,
  upsertDrama,
  onClose,
  onResolveAmbiguous,
  onOpenDrama,
  onSelectTab,
}) {
  const [activeTab, setActiveTab] = useState("analyze");
  const [command, setCommand] = useState("");
  const [titlesText, setTitlesText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [localResult, setLocalResult] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [confirmingTask, setConfirmingTask] = useState(null);
  const [expandedTasks, setExpandedTasks] = useState(() => new Set());
  const [appliedTasks, setAppliedTasks] = useState(() => new Set());
  const [ignoredTasks, setIgnoredTasks] = useState(() => new Set());

  const runRequest = async (request) => {
    setIsLoading(true);
    setErrorMessage("");
    setLocalResult(null);
    setTasks([]);
    setConfirmingTask(null);
    setExpandedTasks(new Set());
    setAppliedTasks(new Set());
    setIgnoredTasks(new Set());

    try {
      setTasks(await request());
    } catch (error) {
      const code =
        error instanceof SeojunAgentError ? error.code : "network_error";
      setErrorMessage(
        errorMessages[code] ||
          (error instanceof SeojunAgentError && error.status >= 500
            ? "Seojun rencontre un problème temporaire. Réessaie plus tard."
            : "La demande n’a pas pu être traitée."),
      );
    } finally {
      setIsLoading(false);
    }
  };

  const submitCommand = async (event) => {
    event.preventDefault();
    const result = resolveLocalIntent(command, libraryMap);
    if (result) {
      setIsLoading(false);
      setErrorMessage("");
      setLocalResult(result);
      setTasks([]);
      setConfirmingTask(null);
      setAppliedTasks(new Set());
      setIgnoredTasks(new Set());
      return;
    }
    await runRequest(() => seojunAgent.command(command));
  };

  const submitTitles = async (event) => {
    event.preventDefault();
    const titles = titlesText
      .split(/\r?\n/)
      .map((title) => title.trim())
      .filter(Boolean);
    await runRequest(() => seojunAgent.parseList(titles));
  };

  const confirmTask = async (task) => {
    try {
      await applyConfirmedViflixTask(task, {
        confirmed: true,
        libraryMap,
        upsertDrama,
      });
      setAppliedTasks((previous) => new Set(previous).add(taskKey(task)));
      setConfirmingTask(null);
      setErrorMessage("");
    } catch (error) {
      const code =
        error instanceof SeojunAgentError ? error.code : "request_failed";
      setErrorMessage(
        errorMessages[code] || "L’action n’a pas pu être appliquée.",
      );
    }
  };

  const visibleTasks = tasks.filter((task) => !ignoredTasks.has(taskKey(task)));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-3 backdrop-blur-sm sm:p-6"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="seojun-modal-title"
        className="relative flex max-h-[88vh] sm:max-h-205 w-full max-w-170 flex-col overflow-hidden rounded-[26px] border border-white/9 bg-[#111114] text-white shadow-[0_28px_100px_rgba(0,0,0,0.6)]"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="pointer-events-none absolute inset-x-12 top-0 h-px bg-linear-to-r from-transparent via-[#d65a5a]/70 to-transparent" />

        <header className="flex items-center justify-between gap-4 border-b border-white/[0.07] px-5 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#c74545]/12 text-[#ed7777] ring-1 ring-inset ring-[#c74545]/20">
              <WandSparkles className="h-4.5 w-4.5" strokeWidth={1.8} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2
                  id="seojun-modal-title"
                  className="text-[18px] font-semibold tracking-[-0.02em]"
                >
                  Seojun
                </h2>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer l’assistant"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-white/45 transition hover:bg-white/[0.07] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d65a5a]"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <nav
          aria-label="Fonctions de Seojun"
          className="flex gap-1 border-b border-white/[0.07] px-5 py-3 sm:px-6"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-current={selected ? "page" : undefined}
                onClick={() => {
                  setActiveTab(tab.id);
                  setLocalResult(null);
                  setErrorMessage("");
                }}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d65a5a] ${
                  selected
                    ? "bg-white/9 text-white shadow-sm"
                    : "text-white/45 hover:bg-white/4.5 hover:text-white/80"
                }`}
              >
                <Icon
                  className={`h-3.5 w-3.5 ${selected ? "text-[#ed7777]" : ""}`}
                  strokeWidth={1.8}
                />
                {tab.label}
              </button>
            );
          })}
        </nav>

        <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6 sm:py-6">
          {activeTab === "analyze" && (
            <section className="space-y-5">
              <div className="flex flex-col gap-4 rounded-2xl border border-white/[0.07] bg-linear-to-br from-white/4.5 to-transparent p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                <div className="max-w-md">
                  <p className="text-sm font-semibold tracking-[-0.01em]">
                    Faire le point sur ma bibliothèque
                  </p>
                  <p className="mt-1.5 text-xs leading-5 text-white/45">
                    Seojun analyse ta bibliothèque et te propose des
                    suggestions.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={() => runRequest(() => seojunAgent.analyzeLibrary())}
                  className="min-w-40 inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#c74545] px-4 py-3 text-xs font-semibold text-white shadow-[0_6px_22px_rgba(199,69,69,0.18)] transition hover:bg-[#d45353] disabled:cursor-wait disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f08b8b] focus-visible:ring-offset-2 focus-visible:ring-offset-[#111114]"
                >
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <WandSparkles className="h-4 w-4" />
                      Lancer l’analyse
                    </>
                  )}
                </button>
              </div>
            </section>
          )}

          {activeTab === "command" && (
            <form onSubmit={submitCommand} className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold">
                  Que souhaites-tu faire ?
                </h3>
              </div>
              <textarea
                id="seojun-command"
                value={command}
                onChange={(event) => setCommand(event.target.value)}
                maxLength={2000}
                rows={5}
                placeholder="Ex. Montre-moi les dramas que j’ai mis en pause…"
                className="w-full resize-y rounded-2xl border border-white/9 bg-[#0b0b0e] px-4 py-3.5 text-sm leading-6 text-white outline-none transition placeholder:text-white/25 focus:border-[#c74545]/65 focus:ring-2 focus:ring-[#c74545]/10"
              />
              <div className="flex items-center justify-between gap-3">
                <span className="text-[10px] text-white/30">
                  {command.length}/2000
                </span>
                <button
                  type="submit"
                  disabled={isLoading || !command.trim()}
                  className="justify-center min-w-24 inline-flex min-h-10 items-center gap-2 rounded-xl bg-[#c74545] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#d45353] disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f08b8b]"
                >
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <ArrowUpRight className="h-4 w-4" />
                      Envoyer
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {activeTab === "import" && (
            <form onSubmit={submitTitles} className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold">Importer des dramas</h3>
              </div>
              <textarea
                id="seojun-titles"
                value={titlesText}
                onChange={(event) => setTitlesText(event.target.value)}
                rows={7}
                placeholder={"Crash Landing on You\nVincenzo\nMoving"}
                className="w-full resize-y rounded-2xl border border-white/9 bg-[#0b0b0e] px-4 py-3.5 text-sm leading-6 text-white outline-none transition placeholder:text-white/25 focus:border-[#c74545]/65 focus:ring-2 focus:ring-[#c74545]/10"
              />
              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="submit"
                  disabled={isLoading || !titlesText.trim()}
                  className="min-w-44 inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#c74545] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#d45353] disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f08b8b]"
                >
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>Rechercher</>
                  )}
                </button>
              </div>
            </form>
          )}

          {errorMessage && (
            <p
              role="alert"
              className="mt-5 rounded-xl border border-rose-400/15 bg-rose-400/[0.07] px-3.5 py-3 text-xs leading-5 text-rose-200"
            >
              {errorMessage}
            </p>
          )}

          {localResult && (
            <section
              aria-live="polite"
              className="mt-5 rounded-2xl border border-white/8 bg-white/3.5 p-4 sm:p-5"
            >
              <h3 className="text-sm font-semibold">{localResult.title}</h3>
              <p className="mt-2 text-xs leading-5 text-white/60">
                {localResult.message}
              </p>
              {localResult.dramas.length > 0 && (
                <ul className="mt-4 divide-y divide-white/6">
                  {localResult.dramas.slice(0, 5).map((drama, index) => {
                    const dramaId = drama.tmdbId ?? drama.id;
                    const title =
                      drama.name || drama.title || "Drama sans titre";
                    return (
                      <li
                        key={dramaId ?? `${title}-${index}`}
                        className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                      >
                        <span className="min-w-0 truncate text-xs text-white/80">
                          {title}
                        </span>
                        {onOpenDrama && dramaId != null && (
                          <button
                            type="button"
                            onClick={() => onOpenDrama(dramaId)}
                            className="shrink-0 text-[11px] font-medium text-[#ed8585] transition hover:text-white"
                          >
                            Ouvrir{" "}
                            <ArrowUpRight className="ml-0.5 inline h-3 w-3" />
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
              {onSelectTab && (
                <button
                  type="button"
                  onClick={() => {
                    onSelectTab(localResult.tab);
                    onClose();
                  }}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-white/7 px-3 py-2 text-[11px] font-medium text-white/85 transition hover:bg-white/11"
                >
                  Ouvrir cet onglet <ArrowUpRight className="h-3 w-3" />
                </button>
              )}
            </section>
          )}

          {isLoading && (
            <div
              role="status"
              aria-live="polite"
              className="flex items-center justify-center gap-2 py-10 text-xs text-white/45"
            >
              <Loader2 className="h-4 w-4 animate-spin text-[#e47777]" />
              Seojun travaille sur ta demande…
            </div>
          )}

          {visibleTasks.length > 0 && (
            <section className="mt-6" aria-live="polite">
              <div className="mb-3 flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold tracking-[-0.01em]">
                    Suggestions
                  </h3>
                  <p className="mt-0.5 text-[10px] text-white/35">
                    À examiner avant application
                  </p>
                </div>
                <span className="rounded-full bg-white/[0.07] px-2.5 py-1 text-[10px] font-semibold tabular-nums text-white/65">
                  {visibleTasks.length}
                </span>
              </div>

              <div className="overflow-hidden rounded-2xl border border-white/7 bg-[#0c0c0f]/70">
                {visibleTasks.map((task) => {
                  const key = taskKey(task);
                  const title = taskTitle(task);
                  const alreadyApplied = appliedTasks.has(key);
                  const alreadyExists = Boolean(libraryMap?.[task.tmdbId]);
                  const needsExistingEntry =
                    task.type === "enrich_metadata" && !alreadyExists;
                  const canApply =
                    isWriteTask(task) &&
                    task.tmdbId !== null &&
                    (task.type === "import_drama"
                      ? !alreadyExists
                      : !needsExistingEntry);
                  const isExpanded = expandedTasks.has(key);

                  return (
                    <article
                      key={key}
                      className="border-b border-white/5.5 px-3.5 py-3 last:border-b-0 sm:px-4"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/4.5 text-white/45">
                          {alreadyApplied ? (
                            <CircleCheck className="h-4 w-4 text-emerald-400" />
                          ) : (
                            <Sparkles className="h-4 w-4" strokeWidth={1.6} />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                            <h4 className="max-w-full truncate text-xs font-semibold text-white/90">
                              {title}
                            </h4>
                            <span className="rounded-md bg-white/5.5 px-1.5 py-0.5 text-[9px] font-medium text-white/40">
                              {taskTypeLabel(task)}
                            </span>
                          </div>
                          <p className="mt-1 text-[10px] text-white/35">
                            {alreadyApplied
                              ? "Appliqué dans VIFLIX"
                              : needsExistingEntry
                                ? "Entrée introuvable"
                                : "En attente de vérification"}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedTasks((previous) => {
                              const next = new Set(previous);
                              if (next.has(key)) next.delete(key);
                              else next.add(key);
                              return next;
                            })
                          }
                          aria-label={`${isExpanded ? "Masquer" : "Afficher"} les détails de ${title}`}
                          aria-expanded={isExpanded}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white/35 transition hover:bg-white/6 hover:text-white/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d65a5a]"
                        >
                          <ChevronDown
                            className={`h-4 w-4 transition-transform ${isExpanded ? "rotate-180" : ""}`}
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setIgnoredTasks((previous) =>
                              new Set(previous).add(key),
                            )
                          }
                          aria-label={`Ignorer la suggestion ${title}`}
                          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white/25 transition hover:bg-white/6 hover:text-white/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d65a5a]"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      {isExpanded && (
                        <div className="ml-12 mt-2.5 border-l border-white/8 pl-3.5">
                          <p className="text-[11px] leading-5 text-white/50">
                            {task.reason || "Aucun détail supplémentaire."}
                          </p>
                          {task.status === "auto_applied" && (
                            <p className="mt-2 text-[10px] leading-4 text-amber-300/80">
                              Ce statut ne confirme pas une écriture dans ta
                              bibliothèque. Vérifie puis confirme séparément.
                            </p>
                          )}
                          {task.type === "import_drama" &&
                            task.tmdbId === null && (
                              <div className="mt-3">
                                <p className="text-[10px] text-white/45">
                                  Aucune correspondance unique n’a été choisie.
                                </p>
                                <button
                                  type="button"
                                  onClick={() => onResolveAmbiguous(task.query)}
                                  className="mt-2 text-[11px] font-semibold text-[#ed8585] transition hover:text-white"
                                >
                                  Choisir dans la recherche TMDB{" "}
                                  <ArrowUpRight className="ml-0.5 inline h-3 w-3" />
                                </button>
                              </div>
                            )}
                          {alreadyExists && task.type === "import_drama" && (
                            <p className="mt-2 text-[10px] text-amber-300/80">
                              Ce drama est déjà dans ta bibliothèque. Relance la
                              recherche si nécessaire.
                            </p>
                          )}
                          {needsExistingEntry && (
                            <p className="mt-2 text-[10px] text-amber-300/80">
                              Cette entrée n’est plus dans ta bibliothèque.
                              Relance l’analyse avant d’appliquer la suggestion.
                            </p>
                          )}

                          {alreadyApplied ? (
                            <p className="mt-3 inline-flex items-center gap-1.5 text-[10px] font-semibold text-emerald-400">
                              <Check className="h-3.5 w-3.5" /> Appliqué dans
                              VIFLIX
                            </p>
                          ) : canApply && confirmingTask === key ? (
                            <div className="mt-3 rounded-xl border border-[#c74545]/20 bg-[#c74545]/[0.07] p-3">
                              <p className="text-[11px] leading-5 text-white/75">
                                Confirmer l’application de cette action dans ta
                                bibliothèque ? Les imports restent hors journal
                                d’activité.
                              </p>
                              <div className="mt-3 flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => confirmTask(task)}
                                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#c74545] px-3 py-2 text-[10px] font-semibold text-white transition hover:bg-[#d45353]"
                                >
                                  <Check className="h-3 w-3" /> Confirmer
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmingTask(null)}
                                  className="rounded-lg px-3 py-2 text-[10px] font-medium text-white/45 transition hover:bg-white/6 hover:text-white"
                                >
                                  Annuler
                                </button>
                              </div>
                            </div>
                          ) : canApply ? (
                            <button
                              type="button"
                              onClick={() => setConfirmingTask(key)}
                              className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-[10px] font-semibold text-white/75 transition hover:border-[#c74545]/50 hover:bg-[#c74545]/8 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d65a5a]"
                            >
                              Examiner l’application{" "}
                              <ArrowUpRight className="h-3 w-3" />
                            </button>
                          ) : task.payload.action === "notify" &&
                            task.tmdbId !== null ? (
                            <button
                              type="button"
                              onClick={() => onOpenDrama(task.tmdbId)}
                              className="mt-3 inline-flex items-center gap-1.5 text-[10px] font-semibold text-[#ed8585] transition hover:text-white"
                            >
                              Ouvrir la fiche dans VIFLIX{" "}
                              <ArrowUpRight className="h-3 w-3" />
                            </button>
                          ) : null}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          )}
        </main>
      </section>
    </div>
  );
}
