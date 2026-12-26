import { Copy, Download, Search, Share2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useMinute } from '../browser-state';
import { useFiles } from '../files';
import { nowruzAt } from '../nowruz/model';
import type { ImageFile } from '../platform/types';
import { useScience } from '../science/use-science';
import {
  CARD_LINES,
  drawCard,
  drawStory,
  fontsFor,
  FORMATS,
  type CardDesign,
  type CardText,
  type Format,
} from './card';
import './cards.css';
import { HEIGHT, WIDTH } from './draw';
import { FONT_IDS, isLoaded, loadFont } from './fonts';
import { forgetStart, readStart } from './handover';
import { OCCASION_GROUPS, STYLES, type Occasion, type OccasionGroup, type Style } from './motif';
import { MOTIFS, motifsFor, type MotifId } from './motifs';
import { findTemplates } from './search';
import { IDEAS, TEXTS } from './texts';

const SMALL = 216;
/** So many pictures are enough to begin with. */
const FEW = 12;
const GROUPS = Object.keys(OCCASION_GROUPS) as OccasionGroup[];
const FORMAT_IDS = Object.keys(FORMATS) as Format[];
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
  const now = useMinute();
  const { year } = nowruzAt(now);

  const detailOf = (occasion: Occasion): string => {
    if (occasion === 'nowruz') return l10n.number(year);
    // From summer on, the next year is meant.
    if (occasion === 'newyear') {
      const date = new Date(now);
      return l10n.number(date.getFullYear() + (date.getMonth() > 5 ? 1 : 0));
    }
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

  const [format, setFormat] = useState<Format>('card');
  const [query, setQuery] = useState('');
  const [style, setStyle] = useState<Style | 'all'>('all');
  const [all, setAll] = useState(false);
  const searching = query.trim() !== '';
  const templates = useMemo(
    () => (query.trim() === '' ? [] : findTemplates(query, occasion)),
    [query, occasion],
  );
  const ofStyle = (id: MotifId) => style === 'all' || MOTIFS[id].styles.includes(style);
  const suitable = motifsFor(occasion).filter(ofStyle);
  const shown = all ? suitable : suitable.slice(0, FEW);
  // The chosen picture stays in sight.
  if (!shown.includes(design.motif) && suitable.includes(design.motif)) shown.push(design.motif);

  const chooseOccasion = (next: Occasion, motif: MotifId = motifsFor(next).find(ofStyle)!) => {
    const before = textsOf(occasion);
    const after = textsOf(next);
    const ideas = IDEAS[locale][occasion];
    setOccasion(next);
    setDesign({ ...design, motif, palette: 0 });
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
      if (!current || !ctx) return;
      (format === 'story' ? drawStory : drawCard)(ctx, design, card);
    };
    // Until a font has arrived, the one of the app takes its place.
    if (!fontsFor(design.font).every(isLoaded)) draw();
    void Promise.all(fontsFor(design.font).map(loadFont)).then((loaded) => {
      if (current) setMissing(loaded.includes(false));
      draw();
    });
    return () => void (current = false);
  }, [design, card, format]);

  const files = useFiles();
  const [failed, setFailed] = useState(false);
  const [done, setDone] = useState<'copied' | 'saved'>();
  const picture = () =>
    new Promise<Blob>((resolve, reject) =>
      canvas.current!.toBlob(
        (data) => (data ? resolve(data) : reject(new Error('No picture'))),
        'image/png',
      ),
    );
  const hand = (action: (file: ImageFile) => void) => {
    setFailed(false);
    setDone(undefined);
    picture().then(
      (data) => action({ name: `rojan-${occasion}.png`, type: 'image/png', data }),
      () => setFailed(true),
    );
  };
  const copy = async () => {
    setFailed(false);
    setDone(undefined);
    if (await files.copyImage!(picture())) setDone('copied');
  };
  const share = () => {
    if (files.shareImage) hand(files.shareImage);
    else if (files.copyImage) void copy();
    else {
      hand((file) => {
        files.save(file);
        setDone('saved');
      });
    }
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
            width={FORMATS[format].width}
            height={FORMATS[format].height}
            role="img"
            aria-label={`${text(`motif.${design.motif}`)}: ${written.join(' · ')}`}
          />
          <div className="card-actions">
            <button type="button" className="primary card-share" onClick={share}>
              <Share2 size={20} aria-hidden="true" />
              {text('share')}
            </button>
            {files.copyImage && (
              <button type="button" onClick={() => void copy()}>
                <Copy size={18} aria-hidden="true" />
                <span>{text('copy')}</span>
              </button>
            )}
            <button type="button" onClick={() => hand(files.save)}>
              <Download size={18} aria-hidden="true" />
              <span>{text('save')}</span>
            </button>
          </div>
          <p role="status">{done && text(done)}</p>
          <p role="alert" className="error">
            {failed ? text('failed') : files.problem}
          </p>
        </section>
        <div className="panel card-form">
          <div className="card-search">
            <label>
              <span className="card-label">
                <Search size={16} aria-hidden="true" />
                {text('search')}
              </span>
              <input
                type="search"
                dir="auto"
                autoComplete="off"
                enterKeyHint="search"
                placeholder={text('searchExample')}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <p role="status" className="hint">
              {searching &&
                (templates.length > 0
                  ? text('found', { count: templates.length })
                  : text('foundNone'))}
            </p>
          </div>
          {searching ? (
            templates.length > 0 && (
              <Group label={text('motif')} className="card-motifs">
                {templates.map(({ occasion: item, motif }) => (
                  <MotifButton
                    key={`${item}-${motif}`}
                    motif={motif}
                    name={text(`motif.${motif}`)}
                    note={text(`occasion.${item}`)}
                    pressed={motif === design.motif && item === occasion}
                    onClick={() => chooseOccasion(item, motif)}
                  />
                ))}
              </Group>
            )
          ) : (
            <>
              <label className="card-occasion">
                <span className="card-label">{text('occasion')}</span>
                <select
                  value={occasion}
                  onChange={(e) => chooseOccasion(e.target.value as Occasion)}
                >
                  {GROUPS.map((group) => (
                    <optgroup key={group} label={text(`group.${group}`)}>
                      {OCCASION_GROUPS[group].map((item) => (
                        <option key={item} value={item}>
                          {text(`occasion.${item}`)}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </label>
              <Group label={text('style')}>
                {(['all', ...STYLES] as const).map((item) => (
                  <button
                    key={item}
                    type="button"
                    className="chip"
                    aria-pressed={item === style}
                    onClick={() => setStyle(item)}
                  >
                    {text(`style.${item}`)}
                  </button>
                ))}
              </Group>
              <Group label={text('motif')} className="card-motifs">
                {shown.map((motif) => (
                  <MotifButton
                    key={motif}
                    motif={motif}
                    name={text(`motif.${motif}`)}
                    pressed={motif === design.motif}
                    onClick={() => setDesign({ ...design, motif, palette: 0 })}
                  />
                ))}
              </Group>
              {shown.length < suitable.length && (
                <button type="button" className="card-more" onClick={() => setAll(true)}>
                  {text('more', { count: suitable.length })}
                </button>
              )}
            </>
          )}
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
          <Group label={text('format')}>
            {FORMAT_IDS.map((item) => (
              <button
                key={item}
                type="button"
                aria-pressed={item === format}
                onClick={() => setFormat(item)}
              >
                {text(`format.${item}`)}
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

function MotifButton(props: {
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
