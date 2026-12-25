import { Pause, Play } from 'lucide-react';

export function PlayButton(props: {
  playing: boolean;
  /** Says what the button does now. */
  label: string;
  onPlaying: (playing: boolean) => void;
}) {
  const { playing, label, onPlaying } = props;
  const Icon = playing ? Pause : Play;
  return (
    <button type="button" onClick={() => onPlaying(!playing)}>
      <Icon size={18} aria-hidden="true" />
      {label}
    </button>
  );
}
