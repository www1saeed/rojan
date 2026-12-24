import { useEffect, useRef } from 'react';

const GAP = 8;

/**
 * One tooltip for everything with a data-tip attribute. It lies in the top layer, so that neither
 * dialogs nor scrolling areas cut it off. Screen readers get the same text from the control itself.
 */
export function Tooltip() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const tip = ref.current;
    if (!tip?.showPopover) return;
    let target: Element | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const hide = () => {
      clearTimeout(timer);
      target = null;
      if (tip.matches(':popover-open')) tip.hidePopover();
    };
    const show = (next: Element) => {
      const text = next.getAttribute('data-tip');
      // A label that is already visible needs no tooltip.
      const visible = next.querySelector<HTMLElement>(':scope > .label');
      if (!text || !next.isConnected || (visible && visible.offsetWidth > 1)) return;
      tip.textContent = text;
      if (tip.matches(':popover-open')) tip.hidePopover();
      tip.showPopover();
      const box = next.getBoundingClientRect();
      const { width, height } = tip.getBoundingClientRect();
      const wide = document.documentElement.clientWidth;
      const left = Math.max(GAP, Math.min(box.left + (box.width - width) / 2, wide - width - GAP));
      const above = box.top - height - GAP;
      tip.style.left = `${left}px`;
      tip.style.top = `${above >= GAP ? above : box.bottom + GAP}px`;
    };
    const find = (event: Event) => (event.target as Element | null)?.closest?.('[data-tip]');
    const onOver = (event: PointerEvent) => {
      const found = find(event) ?? null;
      if (event.pointerType === 'touch' || found === target) return;
      hide();
      if (!found) return;
      target = found;
      timer = setTimeout(() => show(found), 350);
    };
    const onFocus = (event: FocusEvent) => {
      const found = find(event);
      if (!found?.matches(':focus-visible')) return;
      hide();
      target = found;
      show(found);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') hide();
    };
    document.addEventListener('pointerover', onOver);
    document.addEventListener('focusin', onFocus);
    document.addEventListener('focusout', hide);
    document.addEventListener('pointerdown', hide);
    document.addEventListener('scroll', hide, true);
    document.addEventListener('keydown', onKey);
    return () => {
      hide();
      document.removeEventListener('pointerover', onOver);
      document.removeEventListener('focusin', onFocus);
      document.removeEventListener('focusout', hide);
      document.removeEventListener('pointerdown', hide);
      document.removeEventListener('scroll', hide, true);
      document.removeEventListener('keydown', onKey);
    };
  }, []);
  return <div ref={ref} className="tooltip" popover="manual" aria-hidden="true" />;
}
