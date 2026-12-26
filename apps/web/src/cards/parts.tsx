import { Download } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useFiles } from '../files';
import { useScience } from '../science/use-science';
import { ShareButton } from '../share/ShareButton';
import { HEIGHT, WIDTH } from './draw';
import { MOTIFS, type MotifId } from './motifs';
import { TEXTS } from './texts';

const SMALL = 216;

/** A finished card: sharing it, saving it, and what has become of that. */
export function useCardFiles(name: string, picture: () => Promise<Blob>) {
  const { save, problem } = useFiles();
  const [failed, setFailed] = useState(false);
  return {
    name,
    picture,
    save: () => {
      setFailed(false);
      picture().then(
        (data) => save({ name, type: 'image/png', data }),
        () => setFailed(true),
      );
    },
    failed,
    problem,
  };
}
type CardFiles = ReturnType<typeof useCardFiles>;

export function SaveCard({ files }: { files: CardFiles }) {
  const { text } = useScience(TEXTS);
  return (
    <button type="button" onClick={files.save}>
      <Download size={18} aria-hidden="true" />
      <span>{text('save')}</span>
    </button>
  );
}

export function ShareCard({ files: { name, picture } }: { files: CardFiles }) {
  const { text } = useScience(TEXTS);
  return (
    <ShareButton
      title={text('shareTitle')}
      className="primary card-share"
      content={() => ({ name, picture })}
    />
  );
}

export function CardStatus({ files: { failed, problem } }: { files: CardFiles }) {
  const { text } = useScience(TEXTS);
  return (
    <p role="alert" className="error">
      {failed ? text('failed') : problem}
    </p>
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
