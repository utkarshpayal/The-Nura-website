import { useEffect, useRef } from 'react';

/**
 * Writes how far an element has moved through the screen to its `--p` CSS
 * variable, 0 to 1: `leave` counts from its top reaching the top of the screen
 * until it's gone, otherwise from entering near the bottom to the middle.
 * Without JavaScript or with reduced motion `--p` stays unset, so the CSS
 * fallback decides the resting look.
 */
export default function useScrollProgress({ leave = false } = {}) {
  const ref = useRef(null);
  useEffect(() => {
    const node = ref.current;
    if (!node || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let frame = 0;
    const update = () => {
      frame = 0;
      const { top, bottom, height } = node.getBoundingClientRect();
      const vh = window.innerHeight;
      const p = leave ? -top / height : (vh * 0.85 - top) / (vh * 0.85 - vh * 0.5 + height / 2);
      if (bottom > -vh && top < vh * 2) node.style.setProperty('--p', Math.min(1, Math.max(0, p)).toFixed(3));
    };
    const queue = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
    };
  }, [leave]);
  return ref;
}
