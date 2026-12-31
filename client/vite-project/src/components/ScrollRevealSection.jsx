import { useEffect, useRef } from 'react';

export default function ScrollRevealSection({ children, ...props }) {
  const section = useRef(null);

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const element = section.current;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      if (!reducedMotion.matches && !element.contains(document.activeElement)) {
        element.dataset.revealed = 'true';
      }
    }, { rootMargin: '0px 0px -24px 0px' });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return <section ref={section} {...props}>{children}</section>;
}
