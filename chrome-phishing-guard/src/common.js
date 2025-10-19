(function () {
  const POPULAR_DOMAINS = [
    "chatgpt.com",
    "openai.com",
    "google.com",
    "gmail.com",
    "youtube.com",
    "facebook.com",
    "x.com",
    "twitter.com",
    "apple.com",
    "microsoft.com",
    "amazon.com",
    "github.com",
    "linkedin.com",
    "paypal.com",
    "roblox.com"
  ];

  const DIGIT_MAP = { "0": "o", "1": "l", "2": "z", "3": "e", "4": "a", "5": "s", "6": "g", "7": "t", "8": "b", "9": "g" };

  const SLD_HINTS = new Set(["co", "com", "org", "net", "gov", "edu"]); // crude handling for eTLD+1

  function getApex(host) {
    const parts = (host || "").split(".").filter(Boolean);
    if (parts.length <= 2) return parts.join(".");
    const tld = parts[parts.length - 1];
    const sld = parts[parts.length - 2];
    if (tld.length === 2 && SLD_HINTS.has(sld) && parts.length >= 3) {
      return parts.slice(-3).join(".");
    }
    return parts.slice(-2).join(".");
  }

  function normalizePart(s) {
    let x = (s || "").toLowerCase();
    x = x.replace(/[-_]/g, "");
    x = x.replace(/[0-9]/g, (d) => DIGIT_MAP[d] || "");
    x = x.replace(/(login|secure|signin|account|verify|support|update|pay|auth)/g, "");
    return x;
  }

  function levenshtein(a, b) {
    a = a || ""; b = b || "";
    const m = a.length, n = b.length;
    if (m === 0) return n; if (n === 0) return m;
    const dp = new Array(n + 1);
    for (let j = 0; j <= n; j++) dp[j] = j;
    for (let i = 1; i <= m; i++) {
      let prev = i - 1;
      dp[0] = i;
      for (let j = 1; j <= n; j++) {
        const tmp = dp[j];
        const cost = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
        dp[j] = Math.min(
          dp[j] + 1,      // deletion
          dp[j - 1] + 1,  // insertion
          prev + cost     // substitution
        );
        prev = tmp;
      }
    }
    return dp[n];
  }

  function similarity(a, b) {
    const dist = levenshtein(a, b);
    const maxLen = Math.max(a.length, b.length) || 1;
    return 1 - dist / maxLen;
  }

  function assessHost(hostname) {
    const host = (hostname || location.hostname || "").toLowerCase();
    const reasons = [];
    const apex = getApex(host);

    if (host.includes("xn--")) reasons.push("IDN punycode detected (xn--)");
    if (/[^a-z0-9.\-]/.test(host)) reasons.push("Non-ASCII or special characters in hostname");

    const apexRoot = (apex || "").split(".").slice(0, -1).join(".") || apex;
    const normalized = normalizePart(apexRoot);

    let bestBrand = null;
    let bestScore = 0;

    for (const brand of POPULAR_DOMAINS) {
      const brandRoot = brand.split(".")[0];
      const brandNorm = normalizePart(brandRoot);
      let score = similarity(normalized, brandNorm);
      if (normalized.includes(brandNorm) && normalized !== brandNorm) {
        score = Math.max(score, 0.85);
        if (!reasons.some(r => r.includes("Contains brand keyword"))) {
          reasons.push(`Contains brand keyword with additions: ${brandRoot}`);
        }
      }
      if (score > bestScore) {
        bestScore = score;
        bestBrand = brand;
      }
    }

    const likely = bestScore >= 0.85 && normalized !== normalizePart((bestBrand || "").split(".")[0]);
    const suspiciousSimilar = bestScore >= 0.7 && bestScore < 0.85;
    if (likely) reasons.push(`Very similar to ${bestBrand} (${(bestScore * 100).toFixed(0)}% match)`);
    else if (suspiciousSimilar) reasons.push(`Similar to ${bestBrand} (${(bestScore * 100).toFixed(0)}% match)`);

    if (/[0-9]/.test(apexRoot)) reasons.push("Digits in domain that may substitute letters");

    return {
      host,
      apex,
      bestBrand,
      score: bestScore,
      reasons,
      isLikelyPhish: reasons.length > 0 && (likely || reasons.length >= 2)
    };
  }

  window.PhishGuard = { assessHost, POPULAR_DOMAINS };
})();
