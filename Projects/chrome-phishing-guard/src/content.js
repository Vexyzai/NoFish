(function () {
  if (!window.PhishGuard || typeof window.PhishGuard.assessHost !== "function") return;
  const result = window.PhishGuard.assessHost(location.hostname);
  if (result && result.isLikelyPhish) {
    insertBanner(result);
  }

  function insertBanner(r) {
    if (document.getElementById("phishguard-banner")) return;
    const bar = document.createElement("div");
    bar.id = "phishguard-banner";
    bar.className = "phishguard-banner";

    const reasonsText = (r.reasons || []).join("; ");
    bar.innerHTML = `
      <div class="phishguard-msg">
        <strong>Warning:</strong>
        This site may be phishing. ${r.bestBrand ? `Looks like ${r.bestBrand}.` : ""}
        <span class="phishguard-reasons">${reasonsText ? `Reasons: ${reasonsText}` : ""}</span>
      </div>
      <button id="phishguard-dismiss" type="button">Dismiss</button>
    `;

    const doInsert = () => {
      const parent = document.body || document.documentElement;
      if (!parent) return;
      parent.prepend(bar);
      if (document.body) {
        const existing = parseFloat(getComputedStyle(document.body).marginTop) || 0;
        document.body.style.marginTop = (existing + 48) + "px";
      }
      const btn = document.getElementById("phishguard-dismiss");
      if (btn) btn.addEventListener("click", () => {
        bar.remove();
        if (document.body) document.body.style.marginTop = null;
      }, { once: true });
    };

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", doInsert, { once: true });
    } else {
      doInsert();
    }
  }

  // Respond to popup requests with a simple safety status for the current page
  if (chrome && chrome.runtime && chrome.runtime.onMessage) {
    chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
      if (msg && msg.type === "PG_GET_STATUS") {
        try {
          const r = window.PhishGuard.assessHost(location.hostname);
          const level = r.isLikelyPhish ? "phish" : ((r.reasons || []).length > 0 ? "unsure" : "safe");
          const explanation = level === "safe" ? "No suspicious signals detected." : (r.reasons || []).join("; ");
          sendResponse({
            level,
            explanation,
            bestBrand: r.bestBrand,
            score: r.score,
            apex: r.apex,
            host: r.host
          });
        } catch (e) {
          sendResponse({ error: String(e) });
        }
        return true;
      }
    });
  }
})();
