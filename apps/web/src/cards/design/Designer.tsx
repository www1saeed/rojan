import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  BringToFront,
  Check,
  CopyPlus,
  Crosshair,
  FlipHorizontal,
  Image,
  ImagePlus,
  Sticker,
  RotateCwSquare,
  Palette,
  Redo2,
  SendToBack,
  Trash2,
  Type,
  Undo2,
} from 'lucide-react';
import { useCallback, useEffect, useReducer, useRef, useState, type ReactNode } from 'react';
import { useScience } from '../../science/use-science';
import { FORMATS, type Format } from '../card';
import { HEIGHT, WIDTH } from '../draw';
import { FONT_IDS, loadFont } from '../fonts';
import type { Occasion } from '../motif';
import { MOTIFS, motifsFor } from '../motifs';
import {
  CardStatus,
  CopyAndSave,
  Group,
  MotifButton,
  ShareButton,
  Swatch,
  useCardFiles,
} from '../parts';
import { STICKER_IDS, stickerOf, type StickerId } from '../stickers';
import { TEXTS } from '../texts';
import { ManyCards } from '../ManyCards';
import { detailFor, forRecipient, hasName, type Recipient } from '../many';
import { follow, type History, type Step } from './history';
import {
  inkOf,
  moved,
  newId,
  resized,
  shifted,
  SIZES,
  turned,
  type Design,
  type DesignPart,
  type Ink,
  type PhotoPart,
  type TextPart,
  withGround,
} from './model';
import { FRAME_IDS } from './frames';
import { drawPart, fontsOf, pictureOf } from './paint';
import { aspectOf, takePhoto, WHOLE, type Crop } from './photos';
import './designer.css';
import { Stage } from './Stage';
import { DESIGN_TEXTS } from './texts';

const FORMAT_IDS = Object.keys(FORMATS) as Format[];
const DEGREE = Math.PI / 180;
/** Colors that go with every motif. */
const INKS = ['#ffffff', '#1d1d1d', '#c2263f', '#e2a93b', '#1f7a5c', '#1d4f8f'] as const;

type Panel = 'parts' | 'stickers' | 'ground';

/** Moves, turns and changes every part of a card. */
export function Designer(props: {
  start: Design;
  /** The part to begin with. */
  selected?: string | undefined;
  /** Whether the last change is stored on the device. */
  kept: 'saved' | 'failed' | undefined;
  occasion: Occasion;
  format: Format;
  onFormat: (format: Format) => void;
  onChange: (design: Design) => void;
  onClose: () => void;
}) {
  const { start, kept, occasion, format, onFormat, onChange, onClose } = props;
  const { text: cardText } = useScience(TEXTS);
  const { l10n, text } = useScience(DESIGN_TEXTS);
  const [history, step] = useReducer(follow<Design>, {
    past: [],
    now: start,
    future: [],
  } satisfies History<Design>);
  const design = history.now;
  const designFor = useCallback(
    (recipient: Recipient) =>
      forRecipient(design, recipient.name, (detail) =>
        detailFor(detail, occasion, recipient, (count) =>
          l10n.number(TEXTS[l10n.locale].years).replace('{count}', l10n.number(count)),
        ),
      ),
    [design, occasion, l10n],
  );
  const [selected, setSelected] = useState(props.selected);
  const [panel, setPanel] = useState<Panel>('parts');
  const [fonts, setFonts] = useState(0);
  const [missing, setMissing] = useState(false);
  const words = useRef<HTMLTextAreaElement>(null);
  const focusWords = useRef(props.selected !== undefined);

  const told = useRef(start);
  useEffect(() => {
    if (design === told.current) return;
    told.current = design;
    onChange(design);
  }, [design, onChange]);
  const needed = fontsOf(design).join();
  useEffect(() => {
    let current = true;
    void Promise.all((needed ? needed.split(',') : []).map((font) => loadFont(font as never))).then(
      (loaded) => {
        if (!current) return;
        setMissing(loaded.includes(false));
        setFonts((count) => count + 1);
      },
    );
    return () => void (current = false);
  }, [needed]);
  useEffect(() => {
    if (!focusWords.current) return;
    focusWords.current = false;
    words.current?.focus();
    words.current?.select();
  }, [selected]);

  const change = (to: (now: Design) => Design, tag?: string) =>
    step({ type: 'change', to, ...(tag ? { tag } : {}) } satisfies Step<Design>);
  const rest = () => step({ type: 'rest' });
  const set = (part: DesignPart, tag?: string) =>
    change(
      (now) => ({ ...now, parts: now.parts.map((other) => (other.id === part.id ? part : other)) }),
      tag,
    );
  const add = (part: DesignPart) => {
    change((now) => ({ ...now, parts: [...now.parts, part] }));
    select(part.id);
  };
  const select = (id: string | undefined) => {
    // A text without words cannot be seen, so it does not stay.
    if (design.parts.some((part) => part.id !== id && isEmpty(part))) {
      change((now) => ({
        ...now,
        parts: now.parts.filter((part) => part.id === id || !isEmpty(part)),
      }));
    }
    setSelected(id);
    setPanel('parts');
  };
  const remove = (id: string) => {
    change((now) => ({ ...now, parts: now.parts.filter((part) => part.id !== id) }));
    setSelected(undefined);
  };
  const place = { x: WIDTH / 2, y: HEIGHT / 2, angle: 0 };
  const addText = () => {
    focusWords.current = true;
    add({
      ...place,
      id: newId(),
      kind: 'text',
      text: text('newText'),
      font: design.parts.find((part) => part.kind === 'text')?.font ?? 'classic',
      size: 90,
      width: 800,
      align: 'center',
      color: 'ink',
      shadow: false,
    });
  };
  const addSticker = (sticker: StickerId) => {
    const { width, height } = stickerOf(sticker);
    // All of them look equally large.
    const size = 260 * Math.sqrt(width / height);
    add({ ...place, id: newId(), kind: 'sticker', sticker, size, mirrored: false });
  };
  const [unreadable, setUnreadable] = useState(false);
  /** Where the next photo goes. */
  const [target, setTarget] = useState<'part' | 'ground'>('part');
  const picker = useRef<HTMLInputElement>(null);
  const askPhoto = (next: typeof target) => {
    setTarget(next);
    picker.current!.click();
  };
  const addPhoto = async (file: File | undefined) => {
    if (!file) return;
    setUnreadable(false);
    let photo;
    try {
      photo = await takePhoto(file);
    } catch {
      setUnreadable(true);
      return;
    }
    if (target === 'ground') change((now) => withGround(now, photo, WHOLE));
    else {
      const size = 620 * Math.min(1, Math.sqrt(1 / aspectOf(photo, WHOLE)));
      add({ ...place, id: newId(), kind: 'photo', photo, crop: WHOLE, frame: 'plain', size });
    }
  };
  const nameOf = (part: DesignPart) => {
    if (part.kind === 'photo') return text('photo');
    return part.kind === 'text'
      ? part.text.trim().replace(/\s+/g, ' ') || text('words')
      : text(`sticker.${part.sticker}`);
  };

  // On the whole page, because a part that is removed takes the focus with it.
  useEffect(() => {
    const typed = (event: KeyboardEvent) => {
      // The text undoes by itself.
      const field = event.target instanceof HTMLTextAreaElement;
      if (field || !(event.ctrlKey || event.metaKey)) return;
      const key = event.key.toLowerCase();
      if (key !== 'z' && key !== 'y') return;
      event.preventDefault();
      step({ type: key === 'y' || event.shiftKey ? 'redo' : 'undo' });
    };
    window.addEventListener('keydown', typed);
    return () => window.removeEventListener('keydown', typed);
  }, []);

  const files = useCardFiles(`rojan-${occasion}.png`, () => pictureOf(design, format));
  const part = design.parts.find(({ id }) => id === selected);
  return (
    <div className="cards designer">
      <header>
        <button type="button" className="designer-back" onClick={onClose}>
          {l10n.locale === 'fa' ? (
            <ArrowRight size={18} aria-hidden="true" />
          ) : (
            <ArrowLeft size={18} aria-hidden="true" />
          )}
          {text('back')}
        </button>
        <h1 className="page-title">{text('title')}</h1>
        <p>{text('lead')}</p>
      </header>
      <div className="cards-layout">
        <section className="card-preview" aria-label={text('stage')}>
          <Stage
            design={design}
            fonts={fonts}
            selected={selected}
            label={text('stage')}
            keys={text('keys')}
            handle={text('handle')}
            nameOf={nameOf}
            onSelect={select}
            onChange={set}
            onRest={rest}
            onRemove={remove}
          />
          <div className="designer-tools" role="toolbar" aria-label={text('tools')}>
            <Tool
              label={text('undo')}
              disabled={history.past.length === 0}
              onClick={() => step({ type: 'undo' })}
            >
              <Undo2 size={20} aria-hidden="true" />
            </Tool>
            <Tool
              label={text('redo')}
              disabled={history.future.length === 0}
              onClick={() => step({ type: 'redo' })}
            >
              <Redo2 size={20} aria-hidden="true" />
            </Tool>
            <Tool label={text('addText')} named onClick={addText}>
              <Type size={20} aria-hidden="true" />
            </Tool>
            <Tool
              label={text('addSticker')}
              named
              pressed={!part && panel === 'stickers'}
              onClick={() => {
                select(undefined);
                setPanel('stickers');
              }}
            >
              <Sticker size={20} aria-hidden="true" />
            </Tool>
            <Tool label={text('addPhoto')} named onClick={() => askPhoto('part')}>
              <ImagePlus size={20} aria-hidden="true" />
            </Tool>
            <Tool
              label={text('ground')}
              named
              pressed={!part && panel === 'ground'}
              onClick={() => {
                select(undefined);
                setPanel('ground');
              }}
            >
              <Palette size={20} aria-hidden="true" />
            </Tool>
            <ShareButton files={files} />
          </div>
          <input
            ref={picker}
            type="file"
            accept="image/*"
            hidden
            aria-label={text('addPhoto')}
            onChange={(e) => {
              void addPhoto(e.target.files?.[0]);
              // The same photo can be chosen again.
              e.target.value = '';
            }}
          />
          <p role="alert" className="error">
            {unreadable ? text('photoFailed') : kept === 'failed' && text('keepFailed')}
          </p>
          <p role="status" className="hint designer-kept">
            {kept === 'saved' && text('kept')}
          </p>
          <CardStatus files={files} />
        </section>
        <div className="designer-side">
          <section className="panel card-form">
            {part ? (
              <>
                <div className="designer-title">
                  <h2>{text('part', { name: nameOf(part) })}</h2>
                  <button type="button" onClick={() => select(undefined)}>
                    <Check size={18} aria-hidden="true" />
                    {text('done')}
                  </button>
                </div>
                {part.kind === 'text' && (
                  <TextOptions
                    key={part.id}
                    part={part}
                    design={design}
                    words={words}
                    onChange={set}
                    onRest={rest}
                  />
                )}
                {part.kind === 'photo' && (
                  <PhotoOptions
                    part={part}
                    onChange={set}
                    onRest={rest}
                    onGround={() => {
                      change((now) =>
                        withGround(
                          { ...now, parts: now.parts.filter(({ id }) => id !== part.id) },
                          part.photo,
                          { ...part.crop, zoom: 1, x: 0, y: 0 },
                        ),
                      );
                      setSelected(undefined);
                      setPanel('ground');
                    }}
                  />
                )}
                <PlaceOptions part={part} onChange={set} onRest={rest} />
                <div className="card-choice">
                  <div>
                    {part.kind === 'sticker' && (
                      <button
                        type="button"
                        aria-pressed={part.mirrored}
                        onClick={() => set({ ...part, mirrored: !part.mirrored })}
                      >
                        <FlipHorizontal size={18} aria-hidden="true" />
                        {text('mirror')}
                      </button>
                    )}
                    {(
                      [
                        ['front', 1, BringToFront],
                        ['behind', -1, SendToBack],
                      ] as const
                    ).map(([key, by, Icon]) => (
                      <button
                        key={key}
                        type="button"
                        disabled={shifted(design.parts, part.id, by) === design.parts}
                        onClick={() =>
                          change((now) => ({ ...now, parts: shifted(now.parts, part.id, by) }))
                        }
                      >
                        <Icon size={18} aria-hidden="true" />
                        {text(key)}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => add(moved({ ...part, id: newId() }, part.x + 50, part.y + 50))}
                    >
                      <CopyPlus size={18} aria-hidden="true" />
                      {text('copy')}
                    </button>
                    <button type="button" className="danger" onClick={() => remove(part.id)}>
                      <Trash2 size={18} aria-hidden="true" />
                      {text('remove')}
                    </button>
                  </div>
                </div>
              </>
            ) : panel === 'stickers' ? (
              <Group label={text('stickers')} className="card-motifs">
                {STICKER_IDS.map((id) => (
                  <button key={id} type="button" onClick={() => addSticker(id)}>
                    <StickerPicture id={id} />
                    <span>{text(`sticker.${id}`)}</span>
                  </button>
                ))}
              </Group>
            ) : panel === 'ground' ? (
              <GroundOptions
                design={design}
                occasion={occasion}
                onChange={change}
                onRest={rest}
                onPhoto={() => askPhoto('ground')}
              />
            ) : (
              <>
                <Group label={text('parts')}>
                  {design.parts.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className="designer-part"
                      onClick={() => select(item.id)}
                    >
                      {nameOf(item)}
                    </button>
                  ))}
                </Group>
                <p className="hint">{text(design.parts.length > 0 ? 'partsHint' : 'empty')}</p>
                <Group label={cardText('format')}>
                  {FORMAT_IDS.map((item) => (
                    <button
                      key={item}
                      type="button"
                      aria-pressed={item === format}
                      onClick={() => onFormat(item)}
                    >
                      {cardText(`format.${item}`)}
                    </button>
                  ))}
                </Group>
                {format === 'story' && <p className="hint">{text('storyHint')}</p>}
              </>
            )}
            <p role="status" className="hint">
              {missing && cardText('fontMissing')}
            </p>
          </section>
          <div className="card-actions designer-files">
            <CopyAndSave files={files} />
          </div>
          {hasName(design) && (
            <ManyCards occasion={occasion} format={format} designFor={designFor} />
          )}
        </div>
      </div>
    </div>
  );
}

const isEmpty = (part: DesignPart) => part.kind === 'text' && !part.text.trim();

function Tool(props: {
  label: string;
  /** Whether the name is written next to the picture. */
  named?: boolean;
  pressed?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  const { label, named = false, pressed, disabled, onClick, children } = props;
  return (
    <button
      type="button"
      aria-label={named ? undefined : label}
      title={named ? undefined : label}
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
      {named && <span>{label}</span>}
    </button>
  );
}

interface OptionsProps<T> {
  part: T;
  onChange: (part: DesignPart, tag?: string) => void;
  onRest: () => void;
}

function TextOptions({
  part,
  design,
  words,
  onChange,
  onRest,
}: OptionsProps<TextPart> & {
  design: Design;
  words: React.RefObject<HTMLTextAreaElement | null>;
}) {
  const { text: cardText } = useScience(TEXTS);
  const { text } = useScience(DESIGN_TEXTS);
  const inks: readonly (readonly [Ink, string])[] = [
    ['ink', text('ink.ink')],
    ['accent', text('ink.accent')],
    ...INKS.map((color) => [color, color] as const),
  ];
  return (
    <>
      <label className="designer-words">
        <span className="card-label">{text('words')}</span>
        <textarea
          ref={words}
          rows={2}
          dir="auto"
          maxLength={400}
          value={part.text}
          onChange={(e) => onChange({ ...part, text: e.target.value }, `words-${part.id}`)}
          onBlur={onRest}
        />
      </label>
      <Group label={cardText('font')}>
        {FONT_IDS.map((font) => (
          <button
            key={font}
            type="button"
            aria-pressed={font === part.font}
            onClick={() => onChange({ ...part, font })}
          >
            {cardText(`font.${font}`)}
          </button>
        ))}
      </Group>
      <Group label={text('ink')} className="designer-inks">
        {inks.map(([ink, name]) => (
          <button
            key={ink}
            type="button"
            aria-label={name}
            title={name}
            aria-pressed={ink === part.color}
            onClick={() => onChange({ ...part, color: ink })}
          >
            <span style={{ background: inkOf(design, ink) }} />
          </button>
        ))}
        <ColorField
          label={text('ink.own')}
          value={inkOf(design, part.color)}
          onChange={(color) => onChange({ ...part, color }, `ink-${part.id}`)}
          onRest={onRest}
        />
      </Group>
      <Group label={text('align')} className="designer-sides">
        {(
          [
            ['left', AlignLeft],
            ['center', AlignCenter],
            ['right', AlignRight],
          ] as const
        ).map(([align, Icon]) => (
          <button
            key={align}
            type="button"
            aria-label={text(`align.${align}`)}
            title={text(`align.${align}`)}
            aria-pressed={align === part.align}
            onClick={() => onChange({ ...part, align })}
          >
            <Icon size={18} aria-hidden="true" />
          </button>
        ))}
      </Group>
      <label className="designer-check">
        <input
          type="checkbox"
          checked={part.shadow}
          onChange={(e) => onChange({ ...part, shadow: e.target.checked })}
        />
        {text('shadow')}
      </label>
      <Slider
        label={text('width')}
        value={part.width}
        least={120}
        most={1400}
        onChange={(width) => onChange({ ...part, width }, `width-${part.id}`)}
        onRest={onRest}
      />
    </>
  );
}

function PlaceOptions({ part, onChange, onRest }: OptionsProps<DesignPart>) {
  const { text } = useScience(DESIGN_TEXTS);
  const [least, most] = SIZES[part.kind];
  const step = 24;
  return (
    <>
      <Slider
        label={text('size')}
        value={part.size}
        least={least}
        most={most}
        onChange={(size) => onChange(resized(part, size), `size-${part.id}`)}
        onRest={onRest}
      />
      <Slider
        label={text('angle')}
        value={Math.round(part.angle / DEGREE)}
        least={-180}
        most={180}
        unit="°"
        onChange={(angle) => onChange(turned(part, angle * DEGREE), `angle-${part.id}`)}
        onRest={onRest}
      />
      <Group label={text('move')} className="designer-sides">
        {(
          [
            ['left', -step, 0, ArrowLeft],
            ['right', step, 0, ArrowRight],
            ['up', 0, -step, ArrowUp],
            ['down', 0, step, ArrowDown],
          ] as const
        ).map(([key, x, y, Icon]) => (
          <button
            key={key}
            type="button"
            aria-label={text(key)}
            title={text(key)}
            onClick={() => onChange(moved(part, part.x + x, part.y + y), `move-${part.id}`)}
          >
            <Icon size={18} aria-hidden="true" />
          </button>
        ))}
        <button type="button" onClick={() => onChange({ ...part, x: WIDTH / 2 })}>
          <Crosshair size={18} aria-hidden="true" />
          {text('middle')}
        </button>
      </Group>
    </>
  );
}

/** Which part of a photo is seen. */
function CropOptions(props: {
  crop: Crop;
  tag: string;
  onChange: (crop: Crop, tag?: string) => void;
  onRest: () => void;
}) {
  const { crop, tag, onChange, onRest } = props;
  const { text } = useScience(DESIGN_TEXTS);
  return (
    <>
      <Slider
        label={text('zoom')}
        value={crop.zoom * 100}
        least={100}
        most={500}
        unit="%"
        onChange={(zoom) => onChange({ ...crop, zoom: zoom / 100 }, `zoom-${tag}`)}
        onRest={onRest}
      />
      {(['x', 'y'] as const).map((axis) => (
        <Slider
          key={axis}
          label={text(axis === 'x' ? 'cropX' : 'cropY')}
          // To the right, more of the right side is seen.
          value={-crop[axis] * 100}
          least={-100}
          most={100}
          onChange={(value) => onChange({ ...crop, [axis]: -value / 100 }, `crop-${axis}-${tag}`)}
          onRest={onRest}
        />
      ))}
      <button
        type="button"
        className="designer-turn"
        onClick={() =>
          onChange({ ...crop, x: 0, y: 0, quarter: ((crop.quarter + 1) % 4) as Crop['quarter'] })
        }
      >
        <RotateCwSquare size={18} aria-hidden="true" />
        {text('quarter')}
      </button>
    </>
  );
}

function PhotoOptions({
  part,
  onChange,
  onRest,
  onGround,
}: OptionsProps<PhotoPart> & { onGround: () => void }) {
  const { text } = useScience(DESIGN_TEXTS);
  return (
    <>
      <p className="hint">{text('photoHint')}</p>
      <Group label={text('frame')} className="card-motifs">
        {FRAME_IDS.map((frame) => (
          <button
            key={frame}
            type="button"
            aria-pressed={frame === part.frame}
            onClick={() => onChange({ ...part, frame })}
          >
            <FramePicture part={{ ...part, frame }} />
            <span>{text(`frame.${frame}`)}</span>
          </button>
        ))}
      </Group>
      <CropOptions
        crop={part.crop}
        tag={part.id}
        onChange={(crop, tag) => onChange({ ...part, crop }, tag)}
        onRest={onRest}
      />
      <button type="button" className="designer-turn" onClick={onGround}>
        <Image size={18} aria-hidden="true" />
        {text('toGround')}
      </button>
    </>
  );
}

function GroundOptions(props: {
  design: Design;
  occasion: Occasion;
  onChange: (to: (now: Design) => Design, tag?: string) => void;
  onRest: () => void;
  onPhoto: () => void;
}) {
  const { design, occasion, onChange, onRest, onPhoto } = props;
  const { photo } = design;
  const { text: cardText } = useScience(TEXTS);
  const { text } = useScience(DESIGN_TEXTS);
  const own = design.ground.startsWith('#');
  return (
    <>
      <Group label={text('groundKind')}>
        {(['motif', 'paper'] as const).map((ground) => (
          <button
            key={ground}
            type="button"
            aria-pressed={ground === design.ground}
            onClick={() => onChange((now) => ({ ...now, ground }))}
          >
            {text(`ground.${ground}`)}
          </button>
        ))}
        <button
          type="button"
          aria-pressed={design.ground === 'photo'}
          // A photo that is there already comes back first.
          onClick={() =>
            photo && design.ground !== 'photo'
              ? onChange((now) => ({ ...now, ground: 'photo' }))
              : onPhoto()
          }
        >
          <ImagePlus size={18} aria-hidden="true" />
          {text('ground.photo')}
        </button>
        <ColorField
          label={text('ground.own')}
          named
          pressed={own}
          value={own ? design.ground : MOTIFS[design.motif].palettes[design.palette]!.paper[0]!}
          onChange={(ground) => onChange((now) => ({ ...now, ground }), 'ground')}
        />
      </Group>
      {photo && design.ground === 'photo' && (
        <>
          <p className="hint">{text('photoHint')}</p>
          <Slider
            label={text('veil')}
            value={photo.veil * 100}
            least={0}
            most={90}
            unit="%"
            onChange={(veil) =>
              onChange((now) => ({ ...now, photo: { ...photo, veil: veil / 100 } }), 'veil')
            }
            onRest={onRest}
          />
          <p className="hint">{text('veilHint')}</p>
          <CropOptions
            crop={photo.crop}
            tag="ground"
            onChange={(crop, tag) =>
              onChange((now) => ({ ...now, photo: { ...photo, crop } }), tag)
            }
            onRest={onRest}
          />
        </>
      )}
      <Group label={cardText('color')} className="card-colors">
        {MOTIFS[design.motif].palettes.map(({ paper, parts, accent }, palette) => (
          <button
            key={palette}
            type="button"
            aria-label={cardText('colorNumber', { number: palette + 1 })}
            aria-pressed={palette === design.palette}
            onClick={() =>
              onChange((now) => ({ ...now, palette, ground: own ? 'paper' : now.ground }))
            }
          >
            <Swatch colors={[paper[0]!, paper.at(-1)!, parts[0]!, accent]} />
          </button>
        ))}
      </Group>
      <Group label={cardText('motif')} className="card-motifs">
        {motifsFor(occasion).map((motif) => (
          <MotifButton
            key={motif}
            motif={motif}
            name={cardText(`motif.${motif}`)}
            pressed={motif === design.motif && design.ground === 'motif'}
            onClick={() => onChange((now) => ({ ...now, motif, palette: 0, ground: 'motif' }))}
          />
        ))}
      </Group>
    </>
  );
}

export function Slider(props: {
  label: string;
  value: number;
  least: number;
  most: number;
  unit?: string;
  onChange: (value: number) => void;
  onRest: () => void;
}) {
  const { label, value, least, most, unit = '', onChange, onRest } = props;
  const { l10n } = useScience(DESIGN_TEXTS);
  return (
    <label className="designer-slider">
      <span>
        {label}
        <span dir="ltr" aria-hidden="true">{`${l10n.number(Math.round(value))}${unit}`}</span>
      </span>
      <input
        type="range"
        aria-label={label}
        aria-valuetext={`${l10n.number(Math.round(value))}${unit}`}
        min={least}
        max={most}
        value={Math.round(value)}
        onChange={(e) => onChange(e.target.valueAsNumber)}
        onPointerUp={onRest}
        onBlur={onRest}
      />
    </label>
  );
}

function ColorField(props: {
  label: string;
  named?: boolean;
  pressed?: boolean;
  value: string;
  onChange: (color: `#${string}`) => void;
  onRest?: () => void;
}) {
  const { label, named = false, pressed = false, value, onChange, onRest } = props;
  return (
    <label className="designer-color" data-pressed={pressed || undefined} title={label}>
      <input
        type="color"
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value as `#${string}`)}
        onBlur={onRest}
      />
      {named && <span aria-hidden="true">{label}</span>}
    </label>
  );
}

function StickerPicture({ id }: { id: StickerId }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current!.getContext('2d')!;
    const { width, height, paint } = stickerOf(id);
    const scale = 144 / Math.max(width, height);
    ctx.setTransform(scale, 0, 0, scale, 80, 80);
    paint(ctx);
  }, [id]);
  return <canvas ref={ref} width={160} height={160} aria-hidden="true" />;
}

/** The photo in another frame. */
function FramePicture({ part }: { part: PhotoPart }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current!.getContext('2d')!;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, 160, 160);
    const least = part.frame === 'plain' ? aspectOf(part.photo, part.crop) : 1.2;
    const size = 144 / Math.max(1, least);
    ctx.translate(80, 80);
    drawPart(ctx, undefined, { ...part, x: 0, y: 0, angle: 0, size });
  }, [part]);
  return <canvas ref={ref} width={160} height={160} aria-hidden="true" />;
}
