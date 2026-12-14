import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { initSmoothAnchors } from './scroll';

gsap.registerPlugin(ScrollTrigger);

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
const splitHero = window.matchMedia('(min-width: 1024px)');

/* ------------------------------------------------------------------ *
 * Smooth scrolling
 * ------------------------------------------------------------------ */

let lenis: Lenis | null = null;

if (!reduced.matches) {
  lenis = new Lenis({
    duration: 1.05,
    smoothWheel: finePointer.matches,
    easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
  });

  window.__lenis = lenis;
  lenis.on('scroll', ScrollTrigger.update);

  gsap.ticker.add((time) => {
    lenis?.raf(time * 1000);
  });
  gsap.ticker.lagSmoothing(0);
}

initSmoothAnchors();

/* Animations that reveal content. They are completed as soon as an anchor
   scroll starts so crossed sections never show half-finished states. */
const revealAnimations: Array<gsap.core.Tween | gsap.core.Timeline> = [];

document.addEventListener('anchor:scroll-start', (event) => {
  const destination = (event as CustomEvent<{ top?: number }>).detail?.top;
  const reached = Math.max(window.scrollY, typeof destination === 'number' ? destination : 0);

  revealAnimations.forEach((animation) => {
    const trigger = (animation as gsap.core.Tween & { scrollTrigger?: ScrollTrigger }).scrollTrigger;
    if (!trigger || trigger.start <= reached) animation.progress(1);
  });
});

/* ------------------------------------------------------------------ *
 * Hero intro
 * ------------------------------------------------------------------ */

const hero = document.querySelector<HTMLElement>('#home');

const finishHero = () => {
  if (!hero) return;
  gsap.set(hero.querySelectorAll('[data-hero-intro]'), { opacity: 1, clearProps: 'transform' });
  gsap.set(hero.querySelectorAll('[data-hero-name-inner]'), { y: 0 });
  gsap.set(hero.querySelectorAll('[data-hero-rule]'), { scaleX: 1 });
  gsap.set(hero.querySelectorAll('[data-hero-panel]'), { clipPath: 'none' });
  document.dispatchEvent(new Event('hero:terminal-start'));
};

if (hero) {
  if (reduced.matches) {
    finishHero();
  } else {
    const intro = gsap.timeline({
      defaults: { ease: 'power3.out' },
      onComplete: () => document.dispatchEvent(new Event('hero:terminal-start')),
    });

    revealAnimations.push(intro);

    if (splitHero.matches) {
      intro.to(
        hero.querySelectorAll('[data-hero-panel]'),
        { clipPath: 'inset(0 0 0 0%)', duration: 1.25, ease: 'power4.inOut' },
        0,
      );
    }

    intro
      .to(
        hero.querySelectorAll('[data-hero-name-inner]'),
        { y: 0, duration: 1.05, stagger: 0.09, ease: 'power4.out' },
        0.12,
      )
      .to(hero.querySelectorAll('[data-hero-rule]'), { scaleX: 1, duration: 0.9 }, 0.62)
      .to(
        hero.querySelectorAll('[data-hero-intro]'),
        { opacity: 1, duration: 0.8, stagger: 0.05 },
        0.3,
      );
  }
}

/* ------------------------------------------------------------------ *
 * Section headers
 * ------------------------------------------------------------------ */

const headers = gsap.utils.toArray<HTMLElement>('[data-section-header]');

headers.forEach((header) => {
  const eyebrow = header.querySelector<HTMLElement>('[data-eyebrow]');
  const line = header.querySelector<HTMLElement>('[data-eyebrow-line]');
  const titles = header.querySelectorAll<HTMLElement>('[data-title-line]');
  const description = header.querySelector<HTMLElement>('[data-reveal]');

  if (reduced.matches) return;

  if (eyebrow) gsap.set(eyebrow, { opacity: 0, y: 10 });
  if (line) gsap.set(line, { scaleX: 0 });
  if (titles.length) gsap.set(titles, { yPercent: 110 });
  if (description) gsap.set(description, { opacity: 0, y: 16 });

  const tl = gsap.timeline({
    defaults: { ease: 'power3.out' },
    scrollTrigger: { trigger: header, start: 'top 86%', once: true },
  });

  revealAnimations.push(tl);

  if (eyebrow) tl.to(eyebrow, { opacity: 1, y: 0, duration: 0.6 }, 0);
  if (line) tl.to(line, { scaleX: 1, duration: 0.8, ease: 'power2.inOut' }, 0.12);
  if (titles.length) tl.to(titles, { yPercent: 0, duration: 1.05, stagger: 0.1 }, 0.16);
  if (description) tl.to(description, { opacity: 1, y: 0, duration: 0.8 }, 0.45);
});

/* ------------------------------------------------------------------ *
 * Generic reveals
 * ------------------------------------------------------------------ */

const revealGroups = new Map<HTMLElement, HTMLElement[]>();

document.querySelectorAll<HTMLElement>('[data-reveal]').forEach((element) => {
  if (element.closest('[data-section-header]')) return;
  const parent = element.parentElement ?? document.body;
  const group = revealGroups.get(parent) ?? [];
  group.push(element);
  revealGroups.set(parent, group);
});

if (!reduced.matches) {
  revealGroups.forEach((elements, parent) => {
    gsap.set(elements, { opacity: 0, y: 18 });
    const tween = gsap.to(elements, {
      opacity: 1,
      y: 0,
      duration: 0.9,
      stagger: 0.1,
      ease: 'power3.out',
      scrollTrigger: { trigger: parent, start: 'top 88%', once: true },
    });
    revealAnimations.push(tween);
  });

  /* Media */
  const media = document.querySelector<HTMLElement>('[data-reveal-media]');
  const mediaImage = document.querySelector<HTMLElement>('[data-about-image]');

  if (media) {
    const mediaTween = gsap.fromTo(
      media,
      { opacity: 0, y: 26 },
      {
        opacity: 1,
        y: 0,
        duration: 1.1,
        ease: 'power3.out',
        scrollTrigger: { trigger: media, start: 'top 88%', once: true },
      },
    );
    revealAnimations.push(mediaTween);
  }

  if (media && mediaImage) {
    gsap.fromTo(
      mediaImage,
      { scale: 1.16 },
      {
        scale: 1,
        ease: 'none',
        scrollTrigger: {
          trigger: media,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 0.6,
        },
      },
    );
  }

  /* Chips */
  const chips = gsap.utils.toArray<HTMLElement>('[data-reveal-chip]');
  if (chips.length) {
    gsap.set(chips, { opacity: 0, y: 10 });
    const chipTween = gsap.to(chips, {
      opacity: 1,
      y: 0,
      duration: 0.55,
      stagger: 0.05,
      ease: 'power2.out',
      scrollTrigger: { trigger: chips[0].parentElement ?? chips[0], start: 'top 90%', once: true },
    });
    revealAnimations.push(chipTween);
  }

  /* Credential cards */
  const cards = gsap.utils.toArray<HTMLElement>('[data-credential-card]');
  if (cards.length) {
    gsap.set(cards, { opacity: 0, y: 24 });
    const cardTween = gsap.to(cards, {
      opacity: 1,
      y: 0,
      duration: 0.9,
      stagger: 0.12,
      ease: 'power3.out',
      scrollTrigger: { trigger: cards[0], start: 'top 85%', once: true },
    });
    revealAnimations.push(cardTween);
  }
}

/* ------------------------------------------------------------------ *
 * Experience timeline
 * ------------------------------------------------------------------ */

const timeline = document.querySelector<HTMLElement>('[data-timeline]');
const progress = document.querySelector<HTMLElement>('[data-timeline-progress]');

if (timeline && progress && !reduced.matches) {
  gsap.to(progress, {
    scaleY: 1,
    ease: 'none',
    scrollTrigger: {
      trigger: timeline,
      start: 'top 65%',
      end: 'bottom 70%',
      scrub: 0.4,
    },
  });
}

if (!reduced.matches) {
  gsap.utils.toArray<HTMLElement>('[data-timeline-item]').forEach((item) => {
    ScrollTrigger.create({
      trigger: item,
      start: 'top 62%',
      end: 'bottom 58%',
      onToggle: (self) => item.classList.toggle('is-active', self.isActive),
    });
  });
} else {
  document
    .querySelectorAll<HTMLElement>('[data-timeline-item]')
    .forEach((item) => item.classList.add('is-active'));
}

/* ------------------------------------------------------------------ *
 * Scroll progress bar
 * ------------------------------------------------------------------ */

const scrollBar = document.querySelector<HTMLElement>('[data-scroll-progress]');

if (scrollBar) {
  if (reduced.matches) {
    gsap.set(scrollBar, { scaleY: 0 });
  } else {
    ScrollTrigger.create({
      start: 0,
      end: 'max',
      onUpdate: (self) => gsap.set(scrollBar, { scaleY: self.progress }),
    });
  }
}

/* ------------------------------------------------------------------ *
 * Housekeeping
 * ------------------------------------------------------------------ */

let refreshTimer = 0;

const scheduleRefresh = () => {
  window.clearTimeout(refreshTimer);
  refreshTimer = window.setTimeout(() => ScrollTrigger.refresh(), 160);
};

window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
window.addEventListener('resize', scheduleRefresh);

document.fonts?.ready.then(() => ScrollTrigger.refresh());

document.querySelectorAll<HTMLImageElement>('img').forEach((image) => {
  if (!image.complete) image.addEventListener('load', scheduleRefresh, { once: true });
});

reduced.addEventListener('change', (event) => {
  if (event.matches) {
    lenis?.destroy();
    lenis = null;
    window.__lenis = undefined;
    finishHero();
    gsap.set(
      document.querySelectorAll(
        '[data-reveal], [data-reveal-media], [data-reveal-chip], [data-credential-card], [data-title-line]',
      ),
      { opacity: 1, y: 0, yPercent: 0 },
    );
    gsap.set(document.querySelectorAll('[data-timeline-progress]'), { scaleY: 1 });
    gsap.set(document.querySelectorAll('[data-eyebrow-line]'), { scaleX: 1 });
    ScrollTrigger.refresh();
  }
});
