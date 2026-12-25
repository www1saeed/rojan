import { useEffect, useEffectEvent, useState } from 'react';

/** Moves a drawing on, after the reader has asked for it. `advance` gets the milliseconds passed. */
export function usePlayback(advance: (elapsed: number) => void) {
  const [playing, setPlaying] = useState(false);
  const step = useEffectEvent(advance);
  useEffect(() => {
    if (!playing) return;
    let last: number | undefined;
    let frame = requestAnimationFrame(function draw(now) {
      step(now - (last ?? now));
      last = now;
      frame = requestAnimationFrame(draw);
    });
    return () => cancelAnimationFrame(frame);
  }, [playing]);
  return [playing, setPlaying] as const;
}
