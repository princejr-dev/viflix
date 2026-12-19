export function isInAppBrowser() {
  const ua = navigator.userAgent || "";
  return /Twitter|X\s|FBAN|FBAV|Instagram|Line|TikTok|Snapchat/i.test(ua);
}

export function isAndroid() {
  return /Android/i.test(navigator.userAgent || "");
}

export function openInExternalBrowser() {
  const currentUrl = window.location.href;
  const { host, pathname, search, hash } = window.location;
  const fullPath = `${host}${pathname}${search}${hash}`;

  if (isAndroid()) {
    // Sans "package=", Android ouvre le navigateur par défaut
    // S.browser_fallback_url évite le crash si aucun navigateur n'accepte l'intent
    const fallback = encodeURIComponent(currentUrl);
    window.location.href = `intent://${fullPath}#Intent;scheme=https;action=android.intent.action.VIEW;category=android.intent.category.BROWSABLE;S.browser_fallback_url=${fallback};end`;
    return true;
  }

  return false;
}

export async function copyCurrentUrl() {
  const url = window.location.href;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(url);
      return true;
    }
  } catch {
    // Passe au fallback textarea juste en dessous
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = url;
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}