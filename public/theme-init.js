(() => {
  try {
    const theme = localStorage.getItem('forest-plan.theme');
    if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
  } catch {
    // The CSS follows the system preference when browser storage is unavailable.
  }
})();
