import { useEffect, useLayoutEffect, useRef, useState } from 'react';

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const easeOut = (t) => 1 - (1 - t) ** 4;

/**
 * Animates a number from its previous value (0 on first render) to `value`.
 * Used for headline figures only: it tells the eye "this changed" after an add or a sale.
 * Users who ask for reduced motion get the final value immediately.
 */
export function useCountUp(value, duration = 700) {
  const target = Number(value) || 0;
  const [shown, setShown] = useState(() => (reducedMotion() ? target : 0));
  const from = useRef(shown);

  useEffect(() => {
    if (reducedMotion() || from.current === target) {
      from.current = target;
      setShown(target);
      return undefined;
    }
    const start = performance.now();
    const origin = from.current;
    const decimals = Number.isInteger(target) && Number.isInteger(origin) ? 0 : 2;
    let frame;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const v = origin + (target - origin) * easeOut(t);
      setShown(t === 1 ? target : Number(v.toFixed(decimals)));
      if (t < 1) frame = requestAnimationFrame(tick);
      else from.current = target;
    };
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      from.current = target;
    };
  }, [target, duration]);

  return shown;
}

/**
 * Keeps children mounted for `exitMs` after `open` turns false, so exit animations can play.
 */
export function usePresence(open, exitMs) {
  const [mounted, setMounted] = useState(open);
  if (open && !mounted) setMounted(true);
  useEffect(() => {
    if (open) return undefined;
    const id = setTimeout(() => setMounted(false), exitMs);
    return () => clearTimeout(id);
  }, [open, exitMs]);
  return open || mounted;
}

/**
 * Positions a sliding indicator under the active item of a list.
 * Returns a ref for the list and the indicator's style.
 */
export function useActiveIndicator(deps) {
  const listRef = useRef(null);
  const [style, setStyle] = useState({ opacity: 0 });

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return undefined;
    const measure = () => {
      const active = list.querySelector('[aria-current="page"]');
      if (!active || active.offsetWidth === 0) {
        setStyle((s) => ({ ...s, opacity: 0 }));
        return;
      }
      // The very first placement snaps into position; later ones slide.
      setStyle((s) => ({
        opacity: 1,
        width: active.offsetWidth,
        transform: `translateX(${active.offsetLeft}px)`,
        transition: s.opacity === 0 ? 'none' : undefined,
      }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(list);
    document.fonts?.ready.then(measure);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return [listRef, style];
}

/**
 * Returns `value`, or its last non-null value for `exitMs` after it becomes null.
 * Lets a parent that unmounts a dialog on close keep it around for the exit animation:
 *   const shown = useLingering(editing, 220);
 *   {shown ? <Form open={Boolean(editing)} data={shown} /> : null}
 */
export function useLingering(value, exitMs) {
  const [last, setLast] = useState(value);
  if (value != null && value !== last) setLast(value);
  useEffect(() => {
    if (value != null) return undefined;
    const id = setTimeout(() => setLast(null), exitMs);
    return () => clearTimeout(id);
  }, [value, exitMs]);
  return value ?? last;
}
