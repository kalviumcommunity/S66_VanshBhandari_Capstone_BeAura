import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

const tabs = { '/': 0, '/products': 1, '/user-dashboard': 2, '/women-dashboard': 2 };

export default function StoreMotion() {
  const { pathname } = useLocation();
  const previous = useRef(pathname);

  useLayoutEffect(() => {
    const from = tabs[previous.current];
    const to = tabs[pathname];
    if (from !== undefined && to !== undefined && from !== to) {
      document.documentElement.dataset.storeDirection = to > from ? 'forward' : 'backward';
    } else {
      delete document.documentElement.dataset.storeDirection;
    }
    previous.current = pathname;
  }, [pathname]);

  useEffect(() => {
    const root = document.documentElement;
    const motion = window.matchMedia('(pointer: fine) and (prefers-reduced-motion: no-preference)');
    let offset = 0;
    let timer;

    function release() {
      clearTimeout(timer);
      root.style.removeProperty('--store-pull');
      delete root.dataset.storePulling;
      offset = 0;
    }

    function pull(event) {
      const page = document.scrollingElement;
      if (!motion.matches || !page || event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY) ||
          !document.querySelector('.be-store') || document.querySelector('dialog[open]')) return;
      const max = page.scrollHeight - page.clientHeight;
      const atEdge = max > 1 && ((event.deltaY < 0 && page.scrollTop <= 1) ||
        (event.deltaY > 0 && page.scrollTop >= max - 1));
      if (!atEdge) { if (offset) release(); return; }
      if (event.composedPath().some(node => node instanceof HTMLElement && node !== page &&
          node.scrollHeight > node.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(node).overflowY))) return;
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? page.clientHeight : 1);
      offset = Math.max(-28, Math.min(28, offset - delta * .13 / (1 + Math.abs(offset) / 14)));
      root.dataset.storePulling = 'true';
      root.style.setProperty('--store-pull', `0 ${offset}px`);
      clearTimeout(timer);
      timer = setTimeout(release, 90);
    }

    window.addEventListener('wheel', pull, { passive: true });
    motion.addEventListener('change', release);
    return () => {
      window.removeEventListener('wheel', pull);
      motion.removeEventListener('change', release);
      release();
    };
  }, [pathname]);

  return null;
}
