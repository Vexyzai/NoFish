// Popup logic: query active tab, request status from content script, render indicator
(function () {
  const indicator = document.getElementById('indicator');
  const headline = document.getElementById('headline');
  const details = document.getElementById('details');

  function setLevel(level, text) {
    indicator.classList.remove('indicator-neutral','indicator-green','indicator-yellow','indicator-red');
    if (level === 'safe') {
      indicator.classList.add('indicator-green');
      headline.textContent = 'This site appears safe';
    } else if (level === 'unsure') {
      indicator.classList.add('indicator-yellow');
      headline.textContent = 'Not sure about this site';
    } else if (level === 'phish') {
      indicator.classList.add('indicator-red');
      headline.textContent = 'Potential phishing site';
    } else {
      indicator.classList.add('indicator-neutral');
      headline.textContent = 'Not available on this page';
    }
    details.textContent = text || '';
  }

  function requestStatus(activeTabId) {
    chrome.tabs.sendMessage(activeTabId, { type: 'PG_GET_STATUS' }, (res) => {
      if (chrome.runtime.lastError || !res) {
        setLevel('neutral', 'Open on a regular webpage (not Chrome Web Store or internal page).');
        return;
      }
      if (res.error) {
        setLevel('neutral', res.error);
        return;
      }
      setLevel(res.level, res.explanation);
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    try {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        const tab = (tabs && tabs[0]) || null;
        if (!tab || !tab.id) {
          setLevel('neutral', 'No active tab found.');
          return;
        }
        requestStatus(tab.id);
      });
    } catch (e) {
      setLevel('neutral', String(e));
    }
  });
})();
