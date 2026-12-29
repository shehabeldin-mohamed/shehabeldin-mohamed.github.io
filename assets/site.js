const menu = document.querySelector('.menu');
const menuButton = document.querySelector('.menu-button');

function isMenuOpen() {
  return menuButton.getAttribute('aria-expanded') === 'true';
}

function setMenuOpen(open) {
  menuButton.setAttribute('aria-expanded', String(open));
}

function highlightCurrentSection() {
  // Read from the URL: on load, :target may not match until after this script runs.
  const section = document.getElementById(location.hash.slice(1));
  const current = section?.matches('.inner-section') ? section.id : 'home';
  for (const link of menu.querySelectorAll('a')) {
    if (link.hash === `#${current}`) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
}

menuButton.addEventListener('click', () => {
  setMenuOpen(!isMenuOpen());
});

menu.addEventListener('click', (event) => {
  if (event.target.closest('a')) setMenuOpen(false);
});

document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape' || !isMenuOpen()) return;
  setMenuOpen(false);
  menuButton.focus();
});

window.addEventListener('hashchange', () => {
  setMenuOpen(false);
  highlightCurrentSection();
});

highlightCurrentSection();

const TYPE_MS = 70;
const DELETE_MS = 35;
const HOLD_MS = 1700;

const animatedLine = document.querySelector('.animated-line');
const highlight = animatedLine.querySelector('.highlight');
// Only the words after "I'm" are typed and deleted, so "I'm" stays in the HTML.
const endings = [...document.querySelectorAll('.phrase')]
  .map((phrase) => phrase.textContent.replace("I'm ", ''));
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let timer;

function show(ending, length = ending.length) {
  highlight.textContent = ending.slice(0, length);
  animatedLine.classList.toggle('is-complete', length === ending.length);
}

/** Starts from the first phrase, already typed, which is also what the HTML shows. */
function restartAnimatedLine() {
  clearTimeout(timer);
  let index = 0;
  let length = endings[0].length;
  let deleting = true;
  show(endings[0]);
  if (reducedMotion.matches) return;

  function step() {
    length += deleting ? -1 : 1;
    show(endings[index], length);
    let delay = deleting ? DELETE_MS : TYPE_MS;
    if (length === 0) {
      deleting = false;
      index = (index + 1) % endings.length;
    } else if (length === endings[index].length) {
      deleting = true;
      delay = HOLD_MS;
    }
    timer = setTimeout(step, delay);
  }
  timer = setTimeout(step, HOLD_MS);
}

reducedMotion.addEventListener('change', restartAnimatedLine);
restartAnimatedLine();
