import { useEffect, useRef, useState } from 'react';

export default function useDrawerDismiss(close) {
  const timer = useRef(null);
  const outsidePress = useRef(false);
  const [closing, setClosing] = useState(false);

  useEffect(() => () => clearTimeout(timer.current), []);

  function dismiss() {
    if (timer.current !== null) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      close();
      return;
    }
    setClosing(true);
    timer.current = setTimeout(close, 200);
  }

  function outside(event) {
    const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
    return event.clientX < left || event.clientX >= right || event.clientY < top || event.clientY >= bottom;
  }

  return {
    dismiss,
    backdropProps: {
      'data-closing': closing || undefined,
      onCancel: event => { event.preventDefault(); dismiss(); },
      onPointerDown: event => { outsidePress.current = event.button === 0 && outside(event); },
      onPointerCancel: () => { outsidePress.current = false; },
      onClick: event => {
        if (outsidePress.current && event.target === event.currentTarget && outside(event)) dismiss();
        outsidePress.current = false;
      }
    }
  };
}
