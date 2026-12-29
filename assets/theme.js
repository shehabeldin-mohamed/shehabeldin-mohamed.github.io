// Loaded in the head without defer, so a remembered theme is set before anything is drawn.
// Dark is the default. Only the visitor's own choice changes it, never the device setting.
{
  const STORAGE_KEY = 'theme';
  const root = document.documentElement;
  const isLight = () => root.dataset.theme === 'light';

  // Browsers throw when storage is blocked. The theme then lasts for the current visit.
  try {
    if (localStorage.getItem(STORAGE_KEY) === 'light') root.dataset.theme = 'light';
  } catch {}

  document.addEventListener('DOMContentLoaded', () => {
    const button = document.querySelector('.theme-button');
    const update = () => button.setAttribute('aria-pressed', String(isLight()));

    button.addEventListener('click', () => {
      root.dataset.theme = isLight() ? 'dark' : 'light';
      update();
      try {
        localStorage.setItem(STORAGE_KEY, root.dataset.theme);
      } catch {}
    });
    update();
  });
}
