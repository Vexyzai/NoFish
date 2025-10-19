// Popup logic: query active tab, request status from content script, render a clean UI
(function () {
  const stateIcon = document.getElementById('stateIcon');
  const levelChip = document.getElementById('levelChip');
  const headline = document.getElementById('headline');
  const urlEl = document.getElementById('url');
  const details = document.getElementById('details');
  const reasonsEl = document.getElementById('reasons');

  function cls(el, add, removeList) {
    removeList.forEach(c => el.classList.remove(c));
    el.classList.add(add);
  }

  function render(model, fallbackText) {
    const level = model?.level || 'neutral';
    const explanation = model?.explanation || fallbackText || '';
    const host = model?.host || '';
    const apex = model?.apex || '';
    const bestBrand = model?.bestBrand || '';
    const score = typeof model?.score === 'number' ? Math.round(model.score * 100) : null;
    const reasons = Array.isArray(model?.reasons) ? model.reasons : [];

    // State icon
    cls(stateIcon, `state-${level}`, ['state-neutral','state-safe','state-unsure','state-phish']);

    // Chip
    cls(levelChip, `chip-${level}`, ['chip-neutral','chip-safe','chip-unsure','chip-phish']);
    levelChip.textContent = level === 'safe' ? 'Safe' : level === 'unsure' ? 'Unsure' : level === 'phish' ? 'Phishing' : 'Checking…';

    // Headline + URL
    if (level === 'safe') headline.textContent = 'This site appears safe';
    else if (level === 'unsure') headline.textContent = 'Not sure about this site';
    else if (level === 'phish') headline.textContent = 'Potential phishing site';
    else headline.textContent = 'Checking this site…';

    const urlText = apex || host;
    urlEl.textContent = urlText ? urlText : '';

    // Details
    const extra = bestBrand ? (score != null ? `Match vs ${bestBrand}: ${score}%` : `Similar to ${bestBrand}`) : '';
    details.textContent = [explanation, extra].filter(Boolean).join(' • ');

    // Reasons list
    reasonsEl.innerHTML = '';
    if (level === 'safe') return; // no reasons when safe
    const shown = reasons.slice(0, 4);
    shown.forEach(r => {
      const li = document.createElement('li');
      li.textContent = r;
      reasonsEl.appendChild(li);
    });
  }

  function requestStatus(activeTabId) {
    chrome.tabs.sendMessage(activeTabId, { type: 'PG_GET_STATUS' }, (res) => {
      if (chrome.runtime.lastError || !res) {
        render(null, 'Open this on a standard webpage (not a Chrome internal page).');
        return;
      }
      if (res.error) {
        render(null, res.error);
        return;
      }
      render(res);
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    try {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const tab = (tabs && tabs[0]) || null;
        if (!tab || !tab.id) {
          render(null, 'No active tab found.');
          return;
        }
        requestStatus(tab.id);
      });
    } catch (e) {
      render(null, String(e));
    }
  });
})();
