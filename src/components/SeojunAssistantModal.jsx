import { useState } from "react";
import { Check, Loader2, Sparkles, X } from "lucide-react";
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
  transmission_denied: "La demande a été refusée par la politique de transmission.",
  invalid_agent_response: "La réponse de Seojun n’a pas pu être validée.",
  invalid_response: "La réponse du service Seojun est invalide.",
  unsupported_command: "Cette commande n’est pas prise en charge.",
  tmdb_not_configured: "La recherche TMDB n’est pas configurée côté serveur.",
  tmdb_rate_limited: "TMDB limite temporairement les recherches. Réessaie plus tard.",
  tmdb_unavailable: "Le service TMDB est temporairement indisponible.",
  request_body_too_large: "La requête dépasse la taille maximale autorisée.",
  library_limit_exceeded:
    "L’analyse est indisponible : la bibliothèque dépasse la limite actuelle de 50 dramas.",
  network_error: "Impossible de joindre Seojun. Vérifie ta connexion et l’URL du service.",
  already_in_library: "Ce drama est déjà présent dans ta bibliothèque.",
  library_entry_missing: "Ce drama n’est plus dans ta bibliothèque. Relance l’analyse.",
  tmdb_match_required: "Aucune correspondance TMDB unique. Choisis le drama dans VIFLIX.",
  confirmation_required: "Confirme l’action avant toute modification.",
};

const tabs = [
  { id: "analyze", label: "Analyser" },
  { id: "command", label: "Commande" },
  { id: "import", label: "Importer une liste" },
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

function isWriteTask(task) {
  return (
    (task.type === "import_drama" || task.type === "enrich_metadata") &&
    task.payload.action === "upsertDrama"
  );
}

export default function SeojunAssistantModal({
  user,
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
  const [appliedTasks, setAppliedTasks] = useState(() => new Set());
  const [ignoredTasks, setIgnoredTasks] = useState(() => new Set());

  const runRequest = async (request) => {
    setIsLoading(true);
    setErrorMessage("");
    setLocalResult(null);
    setTasks([]);
    setConfirmingTask(null);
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="seojun-modal-title"
        className="relative flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#111116] shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="absolute inset-x-0 top-0 h-0.5 bg-linear-to-r from-transparent via-[#c74545] to-transparent" />
        <header className="flex items-start justify-between gap-4 border-b border-white/8 p-5 sm:p-6">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-[#c74545]/15 p-2 text-[#e66a6a]">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#d65353]">
                Assistant VIFLIX
              </p>
              <h2
                id="seojun-modal-title"
                className="mt-1 text-lg font-bold text-white"
              >
                Seojun AI
              </h2>
              <p className="mt-1 text-xs text-gray-400">
                Connecté en tant que {user.displayName || "utilisateur VIFLIX"}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer l’assistant"
            className="rounded-full p-2 text-gray-400 transition hover:bg-white/8 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <nav className="flex gap-2 overflow-x-auto border-b border-white/8 px-5 py-3 sm:px-6">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setLocalResult(null);
              }}
              className={`shrink-0 rounded-full px-3 py-2 text-xs font-semibold transition ${
                activeTab === tab.id
                  ? "bg-[#c74545] text-white"
                  : "border border-white/8 bg-white/3 text-gray-400 hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        <div className="overflow-y-auto p-5 sm:p-6">
          {activeTab === "analyze" && (
            <div className="space-y-3">
              <p className="text-sm text-gray-300">
                Analyse les entrées de ta bibliothèque et propose des actions
                sans modifier tes données.
              </p>
              <button
                type="button"
                disabled={isLoading}
                onClick={() => runRequest(() => seojunAgent.analyzeLibrary())}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#c74545] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#b33a3a] disabled:cursor-wait disabled:opacity-60"
              >
                {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
                Analyser ma bibliothèque
              </button>
            </div>
          )}

          {activeTab === "command" && (
            <form onSubmit={submitCommand} className="space-y-3">
              <label
                htmlFor="seojun-command"
                className="block text-sm text-gray-300"
              >
                Que souhaites-tu demander à Seojun ?
              </label>
              <textarea
                id="seojun-command"
                value={command}
                onChange={(event) => setCommand(event.target.value)}
                maxLength={2000}
                rows={4}
                placeholder="Ex. Analyse ma bibliothèque et suggère les actions utiles."
                className="w-full resize-y rounded-xl border border-white/8 bg-[#09090d] p-3 text-sm text-white placeholder-gray-500 outline-none focus:border-[#c74545]"
              />
              <button
                type="submit"
                disabled={isLoading || !command.trim()}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#c74545] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#b33a3a] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                Envoyer à Seojun
              </button>
            </form>
          )}

          {activeTab === "import" && (
            <form onSubmit={submitTitles} className="space-y-3">
              <label
                htmlFor="seojun-titles"
                className="block text-sm text-gray-300"
              >
                Un titre par ligne (30 maximum)
              </label>
              <textarea
                id="seojun-titles"
                value={titlesText}
                onChange={(event) => setTitlesText(event.target.value)}
                rows={5}
                placeholder={"Drama A\nDrama B"}
                className="w-full resize-y rounded-xl border border-white/8 bg-[#09090d] p-3 text-sm text-white placeholder-gray-500 outline-none focus:border-[#c74545]"
              />
              <p className="text-xs text-gray-500">
                Les titres proposés ne seront ajoutés qu’après ta confirmation.
              </p>
              <button
                type="submit"
                disabled={isLoading || !titlesText.trim()}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#c74545] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#b33a3a] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                Rechercher les titres
              </button>
            </form>
          )}

          {errorMessage && (
            <p
              role="alert"
              className="mt-4 rounded-xl border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-sm text-rose-300"
            >
              {errorMessage}
            </p>
          )}

          {localResult && (
            <section
              aria-live="polite"
              className="mt-5 rounded-2xl border border-white/8 bg-white/3 p-4"
            >
              <h3 className="text-sm font-bold text-white">
                {localResult.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-gray-300">
                {localResult.message}
              </p>
              {localResult.dramas.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {localResult.dramas.slice(0, 5).map((drama, index) => {
                    const dramaId = drama.tmdbId ?? drama.id;
                    const title =
                      drama.name || drama.title || "Drama sans titre";

                    return (
                      <li
                        key={dramaId ?? `${title}-${index}`}
                        className="flex items-center justify-between gap-3 rounded-xl bg-black/20 px-3 py-2"
                      >
                        <span className="min-w-0 truncate text-sm text-gray-200">
                          {title}
                        </span>
                        {onOpenDrama && dramaId != null && (
                          <button
                            type="button"
                            onClick={() => onOpenDrama(dramaId)}
                            className="shrink-0 rounded-lg border border-white/10 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white/5"
                          >
                            Ouvrir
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
                  className="mt-4 rounded-lg bg-[#c74545] px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#b33a3a]"
                >
                  Ouvrir cet onglet
                </button>
              )}
            </section>
          )}

          {!isLoading && tasks.length === 0 && !errorMessage && !localResult && (
            <p className="mt-5 rounded-xl border border-white/8 bg-white/3 px-4 py-3 text-sm text-gray-400">
              Les suggestions apparaîtront ici. Rien ne sera appliqué sans action
              explicite de ta part.
            </p>
          )}

          {visibleTasks.length > 0 && (
            <div className="mt-5 space-y-3">
              <h3 className="text-sm font-bold text-white">
                Suggestions ({visibleTasks.length})
              </h3>
              {visibleTasks.map((task) => {
                const key = taskKey(task);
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

                return (
                  <article
                    key={key}
                    className="rounded-2xl border border-white/8 bg-[#09090d]/65 p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-sm font-semibold text-white">
                            {taskTitle(task)}
                          </h4>
                          <span className="rounded-full bg-amber-400/10 px-2 py-1 text-[10px] font-semibold text-amber-300">
                            À vérifier
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-gray-400">
                          {task.reason}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setIgnoredTasks((previous) => new Set(previous).add(key))
                        }
                        aria-label={`Ignorer la suggestion ${taskTitle(task)}`}
                        className="shrink-0 rounded-full p-1.5 text-gray-500 transition hover:bg-white/8 hover:text-white"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>

                    {task.status === "auto_applied" && (
                      <p className="mt-3 text-xs text-amber-300">
                        Ce statut ne confirme pas une écriture dans ta
                        bibliothèque. Vérifie puis confirme séparément.
                      </p>
                    )}
                    {task.type === "import_drama" && task.tmdbId === null && (
                      <div className="mt-3">
                        <p className="text-xs text-gray-400">
                          Aucune correspondance unique n’a été choisie.
                        </p>
                        <button
                          type="button"
                          onClick={() => onResolveAmbiguous(task.query)}
                          className="mt-2 rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/5"
                        >
                          Choisir dans la recherche TMDB
                        </button>
                      </div>
                    )}
                    {alreadyExists && task.type === "import_drama" && (
                      <p className="mt-3 text-xs text-amber-300">
                        Ce drama est déjà dans ta bibliothèque; relance la
                        recherche si nécessaire.
                      </p>
                    )}
                    {needsExistingEntry && (
                      <p className="mt-3 text-xs text-amber-300">
                        Cette entrée n’est plus dans ta bibliothèque. Relance
                        l’analyse avant d’appliquer la suggestion.
                      </p>
                    )}

                    {alreadyApplied ? (
                      <p className="mt-3 flex items-center gap-2 text-xs font-semibold text-emerald-400">
                        <Check className="h-4 w-4" />
                        Appliqué dans VIFLIX
                      </p>
                    ) : canApply && confirmingTask === key ? (
                      <div className="mt-3 rounded-xl border border-[#c74545]/30 bg-[#c74545]/8 p-3">
                        <p className="text-xs text-gray-200">
                          Confirme l’application de cette action dans ta
                          bibliothèque. Les imports restent hors journal
                          d’activité.
                        </p>
                        <div className="mt-3 flex gap-2">
                          <button
                            type="button"
                            onClick={() => confirmTask(task)}
                            className="rounded-lg bg-[#c74545] px-3 py-2 text-xs font-semibold text-white hover:bg-[#b33a3a]"
                          >
                            Confirmer et appliquer
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmingTask(null)}
                            className="rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-gray-300 hover:bg-white/5"
                          >
                            Annuler
                          </button>
                        </div>
                      </div>
                    ) : canApply ? (
                      <button
                        type="button"
                        onClick={() => setConfirmingTask(key)}
                        className="mt-3 rounded-lg border border-[#c74545]/50 px-3 py-2 text-xs font-semibold text-white transition hover:bg-[#c74545]/10"
                      >
                        Examiner l’application
                      </button>
                    ) : task.payload.action === "notify" &&
                      task.tmdbId !== null ? (
                      <button
                        type="button"
                        onClick={() => onOpenDrama(task.tmdbId)}
                        className="mt-3 rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/5"
                      >
                        Ouvrir la fiche dans VIFLIX
                      </button>
                    ) : null}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
