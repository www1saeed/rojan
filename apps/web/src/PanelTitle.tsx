import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

export const PanelTitle = ({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) => (
  <h2 className="panel-title">
    <Icon size={20} aria-hidden="true" />
    {children}
  </h2>
);
