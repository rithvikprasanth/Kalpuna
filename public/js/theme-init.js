// Runs before the page paints (kept as a file, not inline, so the CSP can forbid inline scripts).
//
// Theme schedule: light during the day, dark at night (8:30 pm to 6:00 am).
// The student can switch either way at any time; that choice lasts until the next
// scheduled change (so a "light" choice at 10 pm lasts until 6 am, then the day is light anyway,
// and a "dark" choice at 3 pm lasts until 8:30 pm, when night turns dark anyway).
// Saved in localStorage: 'lp-theme' (the chosen theme) and 'lp-theme-until' (when the choice ends).
(function () {
  var NIGHT_START = 20 * 60 + 30; // 8:30 pm, in minutes after midnight
  var DAY_START = 6 * 60;         // 6:00 am

  // Which theme the clock asks for right now.
  function scheduledTheme(now) {
    var d = now || new Date();
    var min = d.getHours() * 60 + d.getMinutes();
    return min >= NIGHT_START || min < DAY_START ? 'dark' : 'light';
  }

  // The next moment the schedule changes (6:00 am or 8:30 pm), as a timestamp.
  function nextSwitch(now) {
    var d = now || new Date();
    var candidates = [];
    for (var day = 0; day <= 1; day++) {
      [DAY_START, NIGHT_START].forEach(function (m) {
        var t = new Date(d.getFullYear(), d.getMonth(), d.getDate() + day, Math.floor(m / 60), m % 60, 0, 0);
        if (t > d) candidates.push(t.getTime());
      });
    }
    return Math.min.apply(null, candidates);
  }

  // The theme to show now: the student's choice while it lasts, otherwise the schedule.
  function currentTheme() {
    try {
      var chosen = localStorage.getItem('lp-theme');
      var until = Number(localStorage.getItem('lp-theme-until'));
      if ((chosen === 'dark' || chosen === 'light') && until > Date.now()) return chosen;
    } catch (e) { /* storage blocked: follow the schedule */ }
    return scheduledTheme();
  }

  window.LPTheme = { scheduledTheme: scheduledTheme, nextSwitch: nextSwitch, currentTheme: currentTheme };
  if (currentTheme() === 'dark') document.documentElement.dataset.theme = 'dark';
})();
