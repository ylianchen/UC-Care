import { useEffect, useRef, type RefObject } from 'react';

/**
 * Safely subscribes to custom DOM events emitted by MDUI Web Components.
 */
export function useMduiEvent<T extends EventTarget, E extends Event = Event>(
  ref: RefObject<T | null>,
  eventName: string,
  handler: (event: E) => void,
): void {
  const latestHandler = useRef(handler);

  useEffect(() => {
    latestHandler.current = handler;
  }, [handler]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const listener = (event: Event) => {
      latestHandler.current(event as E);
    };

    el.addEventListener(eventName, listener);
    return () => {
      el.removeEventListener(eventName, listener);
    };
  }, [ref, eventName]);
}
