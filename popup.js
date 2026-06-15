const ENDPOINT = "https://rankorg.com/api/domain-rating";
const DEFAULT_DOMAIN = "rankorg.com";

const $ = (selector) => document.querySelector(selector);

function normalizeDomain(rawValue) {
  const trimmed = String(rawValue || "").trim();

  if (!trimmed || /\s/.test(trimmed)) {
    return "";
  }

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

function getTierLabel(score) {
  if (score >= 80) return "Very strong";
  if (score >= 60) return "Strong";
  if (score >= 40) return "Good";
  if (score >= 20) return "Growing";
  return "New";
}

function setState(activeState) {
  ["loading-state", "result-state", "error-state"].forEach((id) => {
    const element = $(`#${id}`);
    if (element) {
      element.classList.toggle("is-hidden", id !== activeState);
    }
  });
}

function renderResult(result) {
  const { target, domainRating } = result;
  const score = Math.max(0, Math.min(100, Math.round(domainRating)));
  const color = getScoreColor(score);
  const circumference = 314.16;

  const domainEl = $("#current-domain");
  if (domainEl) domainEl.textContent = target;
  $("#result-tier").textContent = getTierLabel(score);
  $("#result-tier").style.color = color;
  $("#score-value").textContent = String(score);
  $("#score-value").style.color = color;
  $("#score-progress").style.stroke = color;
  $("#score-progress").style.strokeDashoffset = String(circumference * (1 - score / 100));

  setState("result-state");
}

function showError(message) {
  $("#result-tier").textContent = "Unavailable";
  $("#result-tier").style.color = "#d74747";
  $("#error-text").textContent = message;
  setState("error-state");
}

async function checkDomain(rawTarget) {
  const target = normalizeDomain(rawTarget) || DEFAULT_DOMAIN;

  const domainEl = $("#current-domain");
  if (domainEl) domainEl.textContent = target;
  $("#result-tier").textContent = "Checking";
  $("#result-tier").style.color = "";
  setState("loading-state");

  try {
    const response = await fetch(`${ENDPOINT}?target=${encodeURIComponent(target)}`);
    const payload = await response.json().catch(() => ({}));

    if (!response.ok || !payload.ok) {
      showError(payload.error || "Could not check this domain.");
      return;
    }

    renderResult({
      target: payload.data.target,
      domainRating: payload.data.domainRating,
    });
  } catch {
    showError("Network error. Try again in a moment.");
  }
}

function getCurrentTabDomain() {
  return new Promise((resolve) => {
    try {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const tab = tabs && tabs[0];

        if (!tab || !tab.url) {
          resolve("");
          return;
        }

        try {
          const url = new URL(tab.url);
          const isWebsite = url.protocol === "http:" || url.protocol === "https:";
          resolve(isWebsite ? url.hostname.replace(/^www\./i, "").toLowerCase() : "");
        } catch {
          resolve("");
        }
      });
    } catch {
      resolve("");
    }
  });
}

async function initPopup() {
  const detectedDomain = await getCurrentTabDomain();
  checkDomain(detectedDomain || DEFAULT_DOMAIN);
}

document.addEventListener("DOMContentLoaded", initPopup);
