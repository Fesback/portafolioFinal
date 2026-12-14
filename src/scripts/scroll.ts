const HEADER_OFFSET_EXTRA = 48;

const getNavHeight = () => {
  const nav = document.querySelector<HTMLElement>('[data-nav]');
  return nav?.getBoundingClientRect().height || 56;
};

const getSectionTop = (hash: string) => {
  const id = hash.replace(/^#/, '');
  if (!id || id === 'home') return 0;

  const section = document.getElementById(id);
  if (!section) return null;

  const header = section.querySelector<HTMLElement>('[data-section-header]');
  const target = header ?? section;

  return target.getBoundingClientRect().top + window.scrollY - (getNavHeight() + HEADER_OFFSET_EXTRA);
};

export const scrollToHash = (hash: string) => {
  const top = getSectionTop(hash);
  if (top === null) return false;

  document.dispatchEvent(new CustomEvent('anchor:scroll-start', { detail: { hash, top } }));

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const lenis = window.__lenis;

  if (lenis && !reduced) {
    const distance = Math.abs(top - window.scrollY);
    const duration = Math.min(1.8, Math.max(0.9, 0.6 + distance / 2500));

    lenis.scrollTo(top, {
      duration,
      force: true,
      easing: (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    });
  } else {
    window.scrollTo({ top: Math.max(0, top), behavior: 'auto' });
  }

  history.replaceState(history.state, '', hash);
  return true;
};

export const initSmoothAnchors = () => {
  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const target = event.target;
    if (!(target instanceof Element)) return;

    const anchor = target.closest<HTMLAnchorElement>('a[href^="#"]');
    if (!anchor || anchor.classList.contains('skip-link')) return;

    const hash = anchor.getAttribute('href');
    if (!hash || hash === '#' || hash === '#main') return;

    const id = hash.slice(1);
    if (!document.getElementById(id)) return;

    event.preventDefault();
    document.dispatchEvent(new CustomEvent('menu:close'));
    scrollToHash(hash);
  });
};
