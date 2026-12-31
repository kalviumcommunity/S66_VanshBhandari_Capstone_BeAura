function moveMagneticButton(event) {
  if (event.pointerType !== 'mouse' || !window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)').matches) return;
  const button = event.currentTarget;
  const { left, top, width, height } = button.getBoundingClientRect();
  const offset = value => Math.max(-5, Math.min(5, value * 0.12));
  button.style.setProperty('--magnetic-x', `${offset(event.clientX - left - width / 2)}px`);
  button.style.setProperty('--magnetic-y', `${offset(event.clientY - top - height / 2)}px`);
}

function resetMagneticButton(event) {
  event.currentTarget.style.removeProperty('--magnetic-x');
  event.currentTarget.style.removeProperty('--magnetic-y');
}

export const magneticButton = {
  onPointerMove: moveMagneticButton,
  onPointerLeave: resetMagneticButton,
  onPointerCancel: resetMagneticButton
};
