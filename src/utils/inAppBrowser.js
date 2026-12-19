export function isInAppBrowser() {
  const ua = navigator.userAgent || "";
  return /Twitter|X\s|FBAN|FBAV|Instagram|Line|TikTok|Snapchat/i.test(ua);
}

export function isAndroid() {
  return /Android/i.test(navigator.userAgent || "");
}

export function openInExternalBrowser() {
  const { host, pathname, search, hash } = window.location;
  const fullPath = `${host}${pathname}${search}${hash}`;

  if (isAndroid()) {
    // Force l'ouverture dans Chrome sur Android
    window.location.href = `intent://${fullPath}#Intent;scheme=https;package=com.android.chrome;end`;
    return true;
  }

  return false; // iOS bloque l'ouverture forcée vers Safari
}
