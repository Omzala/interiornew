import { useEffect } from 'react';

/**
 * Adds `is-in` to every [data-rv] inside `ref` as it scrolls into view. The hidden state lives in CSS
 * behind `html.js`, so without JavaScript (or for a crawler) everything is simply visible.
 */
export default function useReveal(ref, deps = []) {
  useEffect(() => {
    const nodes = ref.current?.querySelectorAll('[data-rv]:not(.is-in)');
    if (!nodes?.length) return undefined;
    const io = new IntersectionObserver(
      (entries) =>
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('is-in');
            io.unobserve(e.target);
          }
        }),
      { rootMargin: '0px 0px -12% 0px', threshold: 0.05 },
    );
    nodes.forEach((n) => io.observe(n));
    return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- callers list what changes the markup
  }, deps);
}
