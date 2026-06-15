const ENDPOINT = "https://rankorg.com/api/domain-rating";
const drCache = new Map(); // domain -> { score: number, ts: number }
const CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

function normalizeDomain(rawValue) {
  const trimmed = String(rawValue || "").trim();
  if (!trimmed || /\s/.test(trimmed)) return "";
  try {
    const url = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    const hostname = url.hostname.replace(/^www\./i, "").toLowerCase();
    return hostname.includes(".") && hostname.length <= 253 ? hostname : "";
  } catch {
    return "";
  }
}

function getScoreColor(score) {
  if (score >= 80) return "#168b5a";
  if (score >= 60) return "#23835f";
  if (score >= 40) return "#d98b12";
  if (score >= 20) return "#e46e2e";
  return "#d74747";
}

function clearBadge(tabId) {
  try {
    chrome.action.setBadgeText({ text: "", tabId: tabId || undefined });
  } catch {}
}

function setBadge(tabId, score) {
  try {
    const text = String(score);
    chrome.action.setBadgeText({ text, tabId });
    chrome.action.setBadgeBackgroundColor({ color: getScoreColor(score), tabId });
  } catch {}
}

async function updateBadgeForTab(tabId) {
  if (typeof tabId !== "number") {
    clearBadge();
    return;
  }

  let tab;
  try {
    tab = await chrome.tabs.get(tabId);
  } catch {
    clearBadge(tabId);
    return;
  }

  if (!tab || !tab.url) {
    clearBadge(tabId);
    return;
  }

  let domain;
  try {
    const url = new URL(tab.url);
    const isWeb = url.protocol === "http:" || url.protocol === "https:";
    domain = isWeb ? normalizeDomain(url.hostname) : "";
  } catch {
    domain = "";
  }

  if (!domain) {
    clearBadge(tabId);
    return;
  }

  // Serve from cache if fresh
  const now = Date.now();
  const cached = drCache.get(domain);
  if (cached && now - cached.ts < CACHE_TTL_MS) {
    setBadge(tabId, cached.score);
    return;
  }

  try {
    const resp = await fetch(`${ENDPOINT}?target=${encodeURIComponent(domain)}`);
    const payload = await resp.json().catch(() => ({}));
    if (!resp.ok || !payload.ok || typeof payload.data?.domainRating !== "number") {
      clearBadge(tabId);
      return;
    }
    const score = Math.max(0, Math.min(100, Math.round(payload.data.domainRating)));
    drCache.set(domain, { score, ts: now });
    setBadge(tabId, score);
  } catch {
    // Transient error: leave previous badge or clear
    clearBadge(tabId);
  }
}

function initCurrentTabBadge() {
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs && tabs[0];
    if (tab && typeof tab.id === "number") {
      updateBadgeForTab(tab.id);
    }
  });
}

// Listeners for tab lifecycle
chrome.tabs.onActivated.addListener(({ tabId }) => {
  updateBadgeForTab(tabId);
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.status === "complete" || changeInfo.url) {
    updateBadgeForTab(tabId);
  }
});

chrome.windows.onFocusChanged.addListener((windowId) => {
  if (windowId === chrome.windows.WINDOW_ID_NONE) return;
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const tab = tabs && tabs[0];
    if (tab && typeof tab.id === "number") {
      updateBadgeForTab(tab.id);
    }
  });
});

// Startup / install
chrome.runtime.onInstalled.addListener(() => {
  clearBadge();
  initCurrentTabBadge();
});

// Best-effort initial set when the worker wakes
initCurrentTabBadge();
