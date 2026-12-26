import { Copy, Download, Share2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useFiles } from '../files';
import type { ImageFile } from '../platform/types';
import { useScience } from '../science/use-science';
import { HEIGHT, WIDTH } from './draw';
import { MOTIFS, type MotifId } from './motifs';
import { TEXTS } from './texts';

const SMALL = 216;

/** What can be done with a finished card, and what has become of it. */
export function useCardFiles(name: string, picture: () => Promise<Blob>) {
  const files = useFiles();
  const [failed, setFailed] = useState(false);
  const [done, setDone] = useState<'copied' | 'saved'>();
  const hand = (action: (file: ImageFile) => void) => {
    setFailed(false);
    setDone(undefined);
    picture().then(
      (data) => action({ name, type: 'image/png', data }),
      () => setFailed(true),
    );
  };
  const { copyImage, shareImage } = files;
  const copy =
    copyImage &&
    (async () => {
      setFailed(false);
      setDone(undefined);
      if (await copyImage(picture())) setDone('copied');
    });
  const save = () => hand(files.save);
  const share = () => {
    if (shareImage) hand(shareImage);
    else if (copy) void copy();
    else {
      hand((file) => {
        files.save(file);
        setDone('saved');
      });
    }
  };
  return { share, copy, save, done, failed, problem: files.problem };
}
type CardFiles = ReturnType<typeof useCardFiles>;

export function CopyAndSave({ files: { copy, save } }: { files: CardFiles }) {
  const { text } = useScience(TEXTS);
  return (
    <>
      {copy && (
        <button type="button" onClick={() => void copy()}>
          <Copy size={18} aria-hidden="true" />
          <span>{text('copy')}</span>
        </button>
      )}
      <button type="button" onClick={save}>
        <Download size={18} aria-hidden="true" />
        <span>{text('save')}</span>
      </button>
    </>
  );
}

export function ShareButton({ files }: { files: CardFiles }) {
  const { text } = useScience(TEXTS);
  return (
    <button type="button" className="primary card-share" onClick={files.share}>
      <Share2 size={20} aria-hidden="true" />
      <span>{text('share')}</span>
    </button>
  );
}

export function CardStatus({ files: { done, failed, problem } }: { files: CardFiles }) {
  const { text } = useScience(TEXTS);
  return (
    <>
      <p role="status">{done && text(done)}</p>
      <p role="alert" className="error">
        {failed ? text('failed') : problem}
      </p>
    </>
  );
}

export function Group(props: { label: string; className?: string; children: ReactNode }) {
  const { label, className = '', children } = props;
  return (
    <fieldset className={`card-choice ${className}`}>
      <legend>{label}</legend>
      <div>{children}</div>
    </fieldset>
  );
}

export function MotifButton(props: {
  motif: MotifId;
  name: string;
  note?: string;
  pressed: boolean;
  onClick: () => void;
}) {
  const { motif, name, note, pressed, onClick } = props;
  return (
    <button type="button" aria-pressed={pressed} onClick={onClick}>
      <Thumbnail motif={motif} />
      <span>
        {name}
        {note && <small>{note}</small>}
      </span>
    </button>
  );
}

/** A small picture of the motif, without text. It is drawn when it comes into sight. */
function Thumbnail({ motif }: { motif: MotifId }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some(({ isIntersecting }) => isIntersecting)) return;
        observer.disconnect();
        const ctx = canvas.getContext('2d')!;
        ctx.setTransform(SMALL / WIDTH, 0, 0, SMALL / WIDTH, 0, 0);
        MOTIFS[motif].paint(ctx, MOTIFS[motif].palettes[0]);
      },
      { rootMargin: '200px' },
    );
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [motif]);
  return <canvas ref={ref} width={SMALL} height={(SMALL * HEIGHT) / WIDTH} aria-hidden="true" />;
}

export const Swatch = ({ colors }: { colors: readonly string[] }) =>
  useMemo(
    () => (
      <svg viewBox="0 0 40 40" width="36" height="36" aria-hidden="true">
        {colors.map((color, i) => (
          <rect key={i} x={i * 10} width="10.5" height="40" fill={color} />
        ))}
      </svg>
    ),
    [colors],
  );
