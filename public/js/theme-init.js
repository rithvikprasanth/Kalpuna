// Runs before the page paints (kept as a file, not inline, so the CSP can forbid inline scripts).
try { if (localStorage.getItem('lp-theme') === 'dark') document.documentElement.dataset.theme = 'dark'; } catch (e) { /* storage blocked */ }
