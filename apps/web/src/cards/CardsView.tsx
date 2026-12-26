import { Download, Share2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useMinute } from '../browser-state';
import { useFiles } from '../files';
import { nowruzAt } from '../nowruz/model';
import type { ImageFile } from '../platform/types';
import { useScience } from '../science/use-science';
import { CARD_LINES, drawCard, fontsFor, type CardDesign, type CardText } from './card';
import './cards.css';
import { HEIGHT, WIDTH } from './draw';
import { FONT_IDS, isLoaded, loadFont } from './fonts';
import { forgetStart, readStart } from './handover';
import { MOTIFS, motifsFor, OCCASIONS, type MotifId, type Occasion } from './motifs';
import { IDEAS, TEXTS } from './texts';

const SMALL = 216;
/** Longer texts would be too small to read. */
const LONGEST: Record<keyof CardText, number> = {
  greeting: 60,
  name: 60,
  detail: 40,
  message: 240,
  from: 60,
};

/** Greeting cards that are drawn on the device and shared as a picture. */
export default function CardsView() {
  const { l10n, text } = useScience(TEXTS);
  const { locale } = l10n;
  const [start] = useState(readStart);
  useEffect(forgetStart, []);
  const { year } = nowruzAt(useMinute());

  const detailOf = (occasion: Occasion): string => {
    if (occasion === 'nowruz') return l10n.number(year);
    return start?.occasion === occasion && start.years ? text('years', { count: start.years }) : '';
  };
  const textsOf = (occasion: Occasion) => ({
    greeting: IDEAS[locale][occasion].greeting[0]!,
    detail: detailOf(occasion),
    message: IDEAS[locale][occasion].message[0]!,
  });
  const [occasion, setOccasion] = useState<Occasion>(start?.occasion ?? 'birthday');
  const [design, setDesign] = useState<CardDesign>({
    motif: motifsFor(occasion)[0]!,
    palette: 0,
    font: locale === 'fa' ? 'calligraphy' : 'classic',
  });
  const [card, setCard] = useState<CardText>({
    ...textsOf(occasion),
    name: start?.name ?? '',
    from: '',
  });

  const chooseOccasion = (next: Occasion) => {
    const before = textsOf(occasion);
    const after = textsOf(next);
    const ideas = IDEAS[locale][occasion];
    setOccasion(next);
    setDesign({ ...design, motif: motifsFor(next)[0]!, palette: 0 });
    // What somebody has written stays.
    setCard({
      ...card,
      greeting: ideas.greeting.includes(card.greeting) ? after.greeting : card.greeting,
      message: ideas.message.includes(card.message) ? after.message : card.message,
      detail: card.detail === before.detail ? after.detail : card.detail,
    });
  };

  const canvas = useRef<HTMLCanvasElement>(null);
  const [missing, setMissing] = useState(false);
  useEffect(() => {
    let current = true;
    const draw = () => {
      const ctx = canvas.current?.getContext('2d');
      if (current && ctx) drawCard(ctx, design, card);
    };
    // Until a font has arrived, the one of the app takes its place.
    if (!fontsFor(design.font).every(isLoaded)) draw();
    void Promise.all(fontsFor(design.font).map(loadFont)).then((loaded) => {
      if (current) setMissing(loaded.includes(false));
      draw();
    });
    return () => void (current = false);
  }, [design, card]);

  const files = useFiles();
  const [failed, setFailed] = useState(false);
  const hand = (action: (file: ImageFile) => void) => {
    setFailed(false);
    canvas.current?.toBlob((data) => {
      if (data) action({ name: `rojan-${occasion}.png`, type: 'image/png', data });
      else setFailed(true);
    }, 'image/png');
  };
  const written = CARD_LINES.map((line) => card[line].trim()).filter(Boolean);

  return (
    <div className="cards">
      <header>
        <h1 className="page-title">{text('title')}</h1>
        <p>{text('lead')}</p>
      </header>
      <div className="cards-layout">
        <section className="card-preview" aria-label={text('preview')}>
          <canvas
            ref={canvas}
            width={WIDTH}
            height={HEIGHT}
            role="img"
            aria-label={`${text(`motif.${design.motif}`)}: ${written.join(' · ')}`}
          />
          <div className="card-actions">
            {files.shareImage && (
              <button type="button" className="primary" onClick={() => hand(files.shareImage!)}>
                <Share2 size={18} aria-hidden="true" />
                {text('share')}
              </button>
            )}
            <button
              type="button"
              className={files.shareImage ? '' : 'primary'}
              onClick={() => hand(files.save)}
            >
              <Download size={18} aria-hidden="true" />
              {text('save')}
            </button>
          </div>
          <p role="alert" className="error">
            {failed ? text('failed') : files.problem}
          </p>
        </section>
        <div className="panel card-form">
          <Group label={text('occasion')}>
            {OCCASIONS.map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={item === occasion}
                onClick={() => chooseOccasion(item)}
              >
                {text(`occasion.${item}`)}
              </button>
            ))}
          </Group>
          <Group label={text('motif')} className="card-motifs">
            {motifsFor(occasion).map((motif) => (
              <button
                key={motif}
                type="button"
                aria-pressed={motif === design.motif}
                onClick={() => setDesign({ ...design, motif, palette: 0 })}
              >
                <Thumbnail motif={motif} />
                {text(`motif.${motif}`)}
              </button>
            ))}
          </Group>
          <Group label={text('color')} className="card-colors">
            {MOTIFS[design.motif].palettes.map(({ paper, parts, accent }, palette) => (
              <button
                key={palette}
                type="button"
                aria-label={text('colorNumber', { number: palette + 1 })}
                aria-pressed={palette === design.palette}
                onClick={() => setDesign({ ...design, palette })}
              >
                <Swatch colors={[paper[0]!, paper.at(-1)!, parts[0]!, accent]} />
              </button>
            ))}
          </Group>
          <Group label={text('font')}>
            {FONT_IDS.map((font) => (
              <button
                key={font}
                type="button"
                aria-pressed={font === design.font}
                onClick={() => setDesign({ ...design, font })}
              >
                {text(`font.${font}`)}
              </button>
            ))}
          </Group>
          <p role="status" className="hint">
            {missing && text('fontMissing')}
          </p>
          {CARD_LINES.map((line) => {
            const props = {
              dir: 'auto',
              maxLength: LONGEST[line],
              value: card[line],
            } as const;
            const set = (value: string) => setCard({ ...card, [line]: value });
            return (
              <div key={line} className="card-line">
                <label>
                  {text(line)}
                  {line === 'message' ? (
                    <textarea rows={3} {...props} onChange={(e) => set(e.target.value)} />
                  ) : (
                    <input autoComplete="off" {...props} onChange={(e) => set(e.target.value)} />
                  )}
                </label>
                {(line === 'greeting' || line === 'message') && (
                  <div role="group" aria-label={`${text('ideas')}: ${text(line)}`}>
                    {IDEAS[locale][occasion][line].map((idea) => (
                      <button
                        key={idea}
                        type="button"
                        className="chip"
                        aria-pressed={idea === card[line]}
                        onClick={() => set(idea)}
                      >
                        {idea}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Group(props: { label: string; className?: string; children: ReactNode }) {
  const { label, className = '', children } = props;
  return (
    <fieldset className={`card-choice ${className}`}>
      <legend>{label}</legend>
      <div>{children}</div>
    </fieldset>
  );
}

/** A small picture of the motif, without text. */
function Thumbnail({ motif }: { motif: MotifId }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current!.getContext('2d')!;
    ctx.setTransform(SMALL / WIDTH, 0, 0, SMALL / WIDTH, 0, 0);
    MOTIFS[motif].paint(ctx, MOTIFS[motif].palettes[0]);
  }, [motif]);
  return <canvas ref={ref} width={SMALL} height={(SMALL * HEIGHT) / WIDTH} aria-hidden="true" />;
}

const Swatch = ({ colors }: { colors: readonly string[] }) =>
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
