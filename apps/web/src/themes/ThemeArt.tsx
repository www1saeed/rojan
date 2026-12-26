import { useEffect, useRef } from 'react';
import { HEIGHT, WIDTH } from '../cards/draw';
import { themeOf, type ThemeId } from './themes';

const SCALE = 0.7;
const PART = HEIGHT - 590;

/** Part of a motif of the greeting cards. These are large, so they are loaded only on such days. */
export function ThemeArt({ id }: { id: ThemeId }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const { art } = themeOf(id);
    let wanted = true;
    const begin = (top: number, paint: (ctx: CanvasRenderingContext2D) => void) => {
      const canvas = ref.current;
      const ctx = canvas?.getContext('2d');
      if (!wanted || !canvas || !ctx) return;
      ctx.setTransform(SCALE, 0, 0, SCALE, 0, -top * SCALE);
      paint(ctx);
      canvas.dataset['drawn'] = '';
    };
    const load = async () => {
      if (art === 'bonfire') {
        const { paintBonfire } = await import('./bonfire');
        begin(590, paintBonfire);
        return;
      }
      const [motif, palette, top] = art;
      const { MOTIFS } = await import('../cards/motifs');
      begin(top, (ctx) => MOTIFS[motif].paint(ctx, MOTIFS[motif].palettes[palette]!));
    };
    // Without the picture, the colors and the text are still there.
    load().catch(() => undefined);
    return () => {
      wanted = false;
    };
  }, [id]);
  return (
    <canvas
      key={id}
      ref={ref}
      width={Math.round(WIDTH * SCALE)}
      height={Math.round(PART * SCALE)}
      aria-hidden="true"
    />
  );
}
