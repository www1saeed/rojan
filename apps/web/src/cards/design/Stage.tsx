import { RotateCw } from 'lucide-react';
import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { HEIGHT, WIDTH } from '../draw';
import { caught, moved, resized, turned, type Design, type DesignPart } from './model';
import { drawDesign, extentOf } from './paint';

interface Point {
  readonly x: number;
  readonly y: number;
}
/** Where the fingers were when a movement began, and what the part was like. */
interface Gesture {
  readonly part: DesignPart;
  readonly points: readonly Point[];
  readonly way: 'move' | 'handle';
  readonly moving: boolean;
}
const angleOf = (a: Point, b: Point) => Math.atan2(b.y - a.y, b.x - a.x);
const farOf = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);
const middleOf = (points: readonly Point[]): Point => ({
  x: points.reduce((sum, { x }) => sum + x, 0) / points.length,
  y: points.reduce((sum, { y }) => sum + y, 0) / points.length,
});
/** A finger is never quite still. In points of the card. */
const STILL = 8;

/** The card, with a frame around every part that can be moved, resized and turned. */
export function Stage(props: {
  design: Design;
  /** Changes when a font arrives. */
  fonts: number;
  selected: string | undefined;
  label: string;
  keys: string;
  handle: string;
  nameOf: (part: DesignPart) => string;
  onSelect: (id: string | undefined) => void;
  onChange: (part: DesignPart, tag?: string) => void;
  onRest: () => void;
  onRemove: (id: string) => void;
}) {
  const { design, fonts, selected, nameOf, onSelect, onChange, onRest, onRemove } = props;
  const hint = useId();
  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef<Gesture>(undefined);
  const [lines, setLines] = useState({ x: false, y: false });

  useEffect(() => drawDesign(canvas.current!.getContext('2d')!, design), [design, fonts]);

  const pointOf = ({ clientX, clientY }: PointerEvent): Point => {
    const box = stage.current!.getBoundingClientRect();
    return {
      x: ((clientX - box.left) / box.width) * WIDTH,
      y: ((clientY - box.top) / box.height) * HEIGHT,
    };
  };
  /** Another finger begins another movement, from where the part is now. */
  const begin = (part: DesignPart | undefined, way: Gesture['way'], moving: boolean) => {
    const points = [...pointers.current.values()];
    gesture.current = part && points.length > 0 ? { part, points, way, moving } : undefined;
  };
  const press = (event: PointerEvent, id?: string, way: Gesture['way'] = 'move') => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.stopPropagation();
    stage.current!.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, pointOf(event));
    // The second finger may miss the part.
    const chosen = pointers.current.size > 1 ? selected : id;
    if (chosen !== selected) onSelect(chosen);
    onRest();
    begin(
      design.parts.find((part) => part.id === chosen),
      way,
      pointers.current.size > 1,
    );
  };
  const move = (event: PointerEvent) => {
    if (!pointers.current.has(event.pointerId)) return;
    pointers.current.set(event.pointerId, pointOf(event));
    const now = gesture.current;
    if (!now) return;
    const { part, points: before } = now;
    const points = [...pointers.current.values()];
    const [a, b] = [before[0]!, points[0]!];
    if (!now.moving) {
      if (farOf(a, b) < STILL) return;
      gesture.current = { ...now, moving: true };
    }
    if (now.way === 'handle' || points.length > 1) {
      // The handle turns the part around its middle, two fingers around each other.
      const [from, to] =
        points.length > 1
          ? [before[1] ?? a, points[1]!]
          : [
              { x: part.x, y: part.y },
              { x: part.x, y: part.y },
            ];
      const factor = farOf(to, b) / Math.max(1, farOf(from, a));
      const angle = part.angle + angleOf(to, b) - angleOf(from, a);
      const changed = turned(resized(part, part.size * factor), angle);
      const [m, n] = points.length > 1 ? [middleOf(before), middleOf(points)] : [a, a];
      onChange(moved(changed, part.x + n.x - m.x, part.y + n.y - m.y), 'gesture');
      return;
    }
    const { part: next, lines: found } = caught(
      moved(part, part.x + b.x - a.x, part.y + b.y - a.y),
    );
    setLines(found);
    onChange(next, 'gesture');
  };
  const release = (event: PointerEvent) => {
    if (!pointers.current.delete(event.pointerId)) return;
    setLines({ x: false, y: false });
    begin(
      design.parts.find((part) => part.id === selected),
      'move',
      gesture.current?.moving ?? false,
    );
    if (pointers.current.size === 0) onRest();
  };
  const type = (event: KeyboardEvent, part: DesignPart) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const step = event.shiftKey ? 60 : 12;
    const [x, y] =
      {
        ArrowLeft: [-step, 0],
        ArrowRight: [step, 0],
        ArrowUp: [0, -step],
        ArrowDown: [0, step],
      }[event.key] ?? [];
    if (x !== undefined && y !== undefined) {
      onChange(moved(part, part.x + x, part.y + y), `keys-${part.id}`);
    } else if (event.key === '+' || event.key === '-') {
      onChange(resized(part, part.size * (event.key === '+' ? 1.06 : 1 / 1.06)), `keys-${part.id}`);
    } else if (event.key === ',' || event.key === '.') {
      const angle = part.angle + (event.key === '.' ? 1 : -1) * (Math.PI / 36);
      onChange(turned(part, angle, false), `keys-${part.id}`);
    } else if (event.key === 'Delete' || event.key === 'Backspace') onRemove(part.id);
    else if (event.key === 'Escape') onSelect(undefined);
    else return;
    event.preventDefault();
  };

  return (
    <div
      ref={stage}
      className="stage"
      role="group"
      aria-label={props.label}
      onPointerDown={(event) => press(event)}
      onPointerMove={move}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <canvas ref={canvas} width={WIDTH} height={HEIGHT} aria-hidden="true" />
      <p id={hint} hidden>
        {props.keys}
      </p>
      {design.parts.map((part) => {
        const { width, height } = extentOf(part);
        const chosen = part.id === selected;
        return (
          <div
            key={part.id}
            className="stage-part"
            data-chosen={chosen || undefined}
            style={{
              left: `${(part.x / WIDTH) * 100}%`,
              top: `${(part.y / HEIGHT) * 100}%`,
              width: `${(width / WIDTH) * 100}%`,
              height: `${(height / HEIGHT) * 100}%`,
              transform: `translate(-50%, -50%) rotate(${part.angle}rad)`,
            }}
          >
            <button
              type="button"
              aria-label={nameOf(part)}
              aria-pressed={chosen}
              aria-describedby={hint}
              onPointerDown={(event) => press(event, part.id)}
              onClick={() => onSelect(part.id)}
              onKeyDown={(event) => type(event, part)}
              onBlur={onRest}
            />
            {chosen && (
              <span
                className="stage-handle"
                title={props.handle}
                onPointerDown={(event) => press(event, part.id, 'handle')}
              >
                <RotateCw size={14} aria-hidden="true" />
              </span>
            )}
          </div>
        );
      })}
      {lines.x && <span className="stage-line" data-line="x" />}
      {lines.y && <span className="stage-line" data-line="y" />}
    </div>
  );
}
