let systemQuery;
let systemListener;

export function applyTheme(theme = 'system', { persist = true } = {}) {
  const selectedTheme = ['light', 'dark', 'system'].includes(theme) ? theme : 'system';
  if (systemQuery && systemListener) {
    systemQuery.removeEventListener?.('change', systemListener);
    systemQuery.removeListener?.(systemListener);
  }

  systemQuery = window.matchMedia('(prefers-color-scheme: dark)');
  const syncTheme = () => {
    const dark = selectedTheme === 'dark' ||
      (selectedTheme === 'system' && systemQuery.matches);
    document.documentElement.classList.toggle('dark', dark);
    document.documentElement.style.colorScheme = dark ? 'dark' : 'light';
  };
  systemListener = selectedTheme === 'system' ? syncTheme : null;
  if (systemListener) {
    if (systemQuery.addEventListener) systemQuery.addEventListener('change', systemListener);
    else systemQuery.addListener(systemListener);
  }
  syncTheme();
  if (persist) localStorage.setItem('nexora_theme', selectedTheme);
}
