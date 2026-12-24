import type { LucideIcon } from 'lucide-react';
import type { ComponentProps } from 'react';

/** A button that shows only an icon. Its name appears as a tooltip. */
export function IconButton({
  icon: Icon,
  label,
  className = '',
  ...props
}: { icon: LucideIcon; label: string } & ComponentProps<'button'>) {
  return (
    <button
      type="button"
      {...props}
      className={`icon-button ${className}`}
      aria-label={label}
      data-tip={label}
    >
      <Icon size={20} aria-hidden="true" />
    </button>
  );
}
