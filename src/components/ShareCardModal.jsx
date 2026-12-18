import { useEffect, useRef, useState } from "react";
import { X, Download, Share2, Check, Loader2 } from "lucide-react";

function formatMonthLabel(monthKey) {
  if (!monthKey) return "";
  const [year, month] = monthKey.split("-").map(Number);
  return new Date(year, month - 1, 1).toLocaleDateString("fr-FR", {
    month: "long",
    year: "numeric",
  });
}

// Découpe proprement un texte long sur plusieurs lignes pour le Canvas
function wrapText(ctx, text, maxWidth) {
  const words = text.split(" ");
  const lines = [];
  let currentLine = words[0] || "";

  for (let i = 1; i < words.length; i += 1) {
    const testLine = `${currentLine} ${words[i]}`;
    if (ctx.measureText(testLine).width > maxWidth) {
      lines.push(currentLine);
      currentLine = words[i];
    } else {
      currentLine = testLine;
    }
  }
  lines.push(currentLine);
  return lines;
}

function drawRoundedRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawRewardCard(canvas, objective, userName) {
  const W = 1080;
  const H = 1920;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");

  // 1. Fond sombre dégradé
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#0d0d13");
  bg.addColorStop(0.5, "#09090d");
  bg.addColorStop(1, "#120b0d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // 2. Halo lumineux rouge subtil en haut et au centre
  const glow = ctx.createRadialGradient(W / 2, 720, 60, W / 2, 720, 620);
  glow.addColorStop(0, "rgba(199, 69, 69, 0.28)");
  glow.addColorStop(0.6, "rgba(199, 69, 69, 0.06)");
  glow.addColorStop(1, "rgba(9, 9, 13, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);

  // 3. Cadre intérieur fin
  drawRoundedRect(ctx, 64, 64, W - 128, H - 128, 48);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
  ctx.lineWidth = 3;
  ctx.stroke();

  // Accent rouge en haut du cadre
  const topLine = ctx.createLinearGradient(200, 64, W - 200, 64);
  topLine.addColorStop(0, "rgba(199, 69, 69, 0)");
  topLine.addColorStop(0.5, "#c74545");
  topLine.addColorStop(1, "rgba(199, 69, 69, 0)");
  ctx.fillStyle = topLine;
  ctx.fillRect(200, 62, W - 400, 6);

  // 4. Logo VIFLIX
  ctx.textAlign = "center";
  ctx.fillStyle = "#c74545";
  ctx.font = "900 84px 'Bebas Neue', sans-serif";
  ctx.fillText("VIFLIX", W / 2, 220);

  ctx.fillStyle = "rgba(255, 255, 255, 0.45)";
  ctx.font = "600 28px Inter, system-ui, sans-serif";
  ctx.fillText("OBJECTIF DÉBLOQUÉ", W / 2, 278);

  // 5. Médaillon central
  const cx = W / 2;
  const cy = 660;
  ctx.beginPath();
  ctx.arc(cx, cy, 175, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(199, 69, 69, 0.14)";
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = "rgba(199, 69, 69, 0.65)";
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(cx, cy, 138, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Valeur principale au centre du médaillon
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 96px Inter, system-ui, sans-serif";
  ctx.fillText(`${objective.target}`, cx, cy + 16);
  ctx.fillStyle = "#e06363";
  ctx.font = "700 26px Inter, system-ui, sans-serif";
  ctx.fillText((objective.category || "PALIER").toUpperCase(), cx, cy + 68);

  // 6. Badge scope (Mensuel / Cumulable)
  const scopeLabel =
    objective.scope === "monthly" && objective.monthKey
      ? `DÉFI DE ${formatMonthLabel(objective.monthKey).toUpperCase()}`
      : "OBJECTIF CUMULABLE";

  ctx.font = "700 24px Inter, system-ui, sans-serif";
  const badgeWidth = ctx.measureText(scopeLabel).width + 72;
  drawRoundedRect(ctx, W / 2 - badgeWidth / 2, 920, badgeWidth, 56, 28);
  ctx.fillStyle = "rgba(255, 255, 255, 0.06)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = "#d1d5db";
  ctx.fillText(scopeLabel, W / 2, 956);

  // 7. Titre & description de la récompense
  ctx.fillStyle = "#ffffff";
  ctx.font = "800 68px Inter, system-ui, sans-serif";
  const titleLines = wrapText(ctx, objective.title, W - 220);
  let y = 1090;
  titleLines.forEach((line) => {
    ctx.fillText(line, W / 2, y);
    y += 82;
  });

  ctx.fillStyle = "#9ca3af";
  ctx.font = "400 36px Inter, system-ui, sans-serif";
  const descLines = wrapText(ctx, objective.description, W - 260);
  y += 24;
  descLines.forEach((line) => {
    ctx.fillText(line, W / 2, y);
    y += 52;
  });

  // 8. Carte de progression validée
  const boxX = 160;
  const boxY = 1380;
  const boxW = W - 320;
  const boxH = 190;
  drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 32);
  ctx.fillStyle = "rgba(255, 255, 255, 0.04)";
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.09)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.textAlign = "left";
  ctx.fillStyle = "#9ca3af";
  ctx.font = "600 26px Inter, system-ui, sans-serif";
  ctx.fillText("PROGRESSION VALIDÉE", boxX + 48, boxY + 66);

  ctx.textAlign = "right";
  ctx.fillStyle = "#e06363";
  ctx.font = "800 32px Inter, system-ui, sans-serif";

  const displayedCurrent = Math.min(objective.current, objective.target);

  ctx.fillText(
    `${displayedCurrent} / ${objective.target}`,
    boxX + boxW - 48,
    boxY + 66,
  );

  // Barre pleine
  drawRoundedRect(ctx, boxX + 48, boxY + 102, boxW - 96, 30, 15);
  ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
  ctx.fill();

  const fillW = Math.min(1, objective.current / objective.target) * (boxW - 96);
  drawRoundedRect(ctx, boxX + 48, boxY + 102, fillW, 30, 15);
  const barGrad = ctx.createLinearGradient(boxX + 48, 0, boxX + boxW - 48, 0);
  barGrad.addColorStop(0, "#c74545");
  barGrad.addColorStop(1, "#e06363");
  ctx.fillStyle = barGrad;
  ctx.fill();

  // 9. Pied de carte (utilisateur + date)
  ctx.textAlign = "center";
  const todayFormatted = new Date().toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  if (userName) {
    ctx.fillStyle = "#ffffff";
    ctx.font = "700 30px Inter, system-ui, sans-serif";
    ctx.fillText(userName, W / 2, 1690);
  }

  ctx.fillStyle = "#6b7280";
  ctx.font = "500 26px Inter, system-ui, sans-serif";
  ctx.fillText(todayFormatted, W / 2, userName ? 1738 : 1715);

  ctx.fillStyle = "rgba(199, 69, 69, 0.85)";
  ctx.font = "700 24px Inter, system-ui, sans-serif";
  ctx.fillText("SUIVI K-DRAMA • VIFLIX", W / 2, 1800);
}

export default function ShareCardModal({ objective, userName = "", onClose }) {
  const canvasRef = useRef(null);
  const [previewUrl, setPreviewUrl] = useState("");
  const [isPreparing, setIsPreparing] = useState(true);
  const [copiedOrShared, setCopiedOrShared] = useState(false);

  const canNativeShare =
    typeof navigator !== "undefined" && typeof navigator.share === "function";

  useEffect(() => {
    if (!objective || !canvasRef.current) return;

    let cancelled = false;

    const generate = async () => {
      setIsPreparing(true);
      if (document.fonts?.ready) {
        await document.fonts.ready;
      }
      if (cancelled || !canvasRef.current) return;

      drawRewardCard(canvasRef.current, objective, userName);
      setPreviewUrl(canvasRef.current.toDataURL("image/png"));
      setIsPreparing(false);
    };

    generate();
    return () => {
      cancelled = true;
    };
  }, [objective, userName]);

  if (!objective) return null;

  const fileName = `viflix-${objective.id}.png`;

  const handleDownload = () => {
    if (!previewUrl) return;
    const link = document.createElement("a");
    link.href = previewUrl;
    link.download = fileName;
    link.click();
    setCopiedOrShared(true);
    setTimeout(() => setCopiedOrShared(false), 2000);
  };

  const handleShare = async () => {
    if (!canvasRef.current) return;

    try {
      const blob = await new Promise((resolve) =>
        canvasRef.current.toBlob(resolve, "image/png"),
      );
      if (!blob) {
        handleDownload();
        return;
      }

      const file = new File([blob], fileName, { type: "image/png" });

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `VIFLIX — ${objective.title}`,
          text: `J'ai débloqué l'objectif « ${objective.title} » sur VIFLIX.`,
          files: [file],
        });
        setCopiedOrShared(true);
        setTimeout(() => setCopiedOrShared(false), 2000);
      } else {
        handleDownload();
      }
    } catch (error) {
      // L'utilisateur a annulé la fenêtre de partage natif
      if (error?.name !== "AbortError") {
        handleDownload();
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md rounded-3xl border border-white/10 bg-[#111116] p-5 sm:p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#d65353]">
              Carte récompense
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

        {/* Canvas caché qui génère la vraie image 1080x1920 */}
        <canvas ref={canvasRef} className="hidden" />

        {/* Aperçu vertical 9:16 */}
        <div className="mx-auto mb-5 w-full max-w-65 aspect-9/16 overflow-hidden rounded-2xl border border-white/10 bg-[#09090d] flex items-center justify-center">
          {isPreparing || !previewUrl ? (
            <Loader2 className="w-6 h-6 animate-spin text-[#d65353]" />
          ) : (
            <img
              src={previewUrl}
              alt={`Carte récompense ${objective.title}`}
              className="h-full w-full object-contain"
            />
          )}
        </div>

        {/* Boutons d'action */}
        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={handleDownload}
            disabled={isPreparing}
            className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-semibold text-white transition hover:bg-white/10 disabled:opacity-50 cursor-pointer"
          >
            {copiedOrShared ? (
              <Check className="w-4 h-4 text-emerald-400" />
            ) : (
              <Download className="w-4 h-4" />
            )}
            <span>Télécharger</span>
          </button>

          <button
            type="button"
            onClick={canNativeShare ? handleShare : handleDownload}
            disabled={isPreparing}
            className="flex items-center justify-center gap-2 rounded-xl bg-[#c74545] px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-[#c74545]/20 transition hover:bg-[#b33a3a] disabled:opacity-50 cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            <span>Partager</span>
          </button>
        </div>
      </div>
    </div>
  );
}
