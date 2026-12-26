import {
  ArrowLeftRight,
  Cake,
  Hourglass,
  Calendar1,
  CalendarDays,
  CalendarPlus,
  CalendarRange,
  Info,
  Landmark,
  Leaf,
  MoonStar,
  MonitorSmartphone,
  ListTodo,
  Orbit,
  Printer,
  Rss,
  Search,
  SlidersHorizontal,
  SquareCheckBig,
  Sparkles,
  Sun,
  WifiOff,
  Gift,
  Grid3x3,
  type LucideIcon,
} from 'lucide-react';
import { useApp } from './context';
import { to, type View } from './pages/addresses';
import { siteName } from './pages/meta';

const VIEW_ICONS: Record<View, LucideIcon> = {
  month: CalendarDays,
  week: CalendarRange,
  day: Sun,
  agenda: ListTodo,
  occasions: Sparkles,
  converter: ArrowLeftRight,
  settings: SlidersHorizontal,
  about: Info,
  science: Orbit,
  history: Landmark,
  nowruz: Leaf,
  ramadan: MoonStar,
  install: MonitorSmartphone,
  year: Grid3x3,
  calendar: Calendar1,
  subscribe: Rss,
  print: Printer,
  birthdays: Cake,
  age: Hourglass,
  cards: Gift,
  event: CalendarPlus,
  tasks: SquareCheckBig,
  search: Search,
};
/** On small screens these are at the bottom, within reach of the thumb. */
const MAIN_VIEWS: readonly View[] = ['year', 'month', 'week', 'day', 'agenda'];
const MORE_VIEWS: readonly View[] = [
  'search',
  'tasks',
  'birthdays',
  'occasions',
  // Small phones have no room for it: there, the way leads through the start page and the search.
  'converter',
  'settings',
];

function ViewLink({ view, current, label }: { view: View; current: View; label: string }) {
  const { l10n } = useApp();
  const Icon = VIEW_ICONS[view];
  return (
    <a
      href={to(view, l10n.locale)}
      aria-current={view === current ? 'page' : undefined}
      data-tip={label}
      data-view={view}
    >
      <Icon size={20} aria-hidden="true" />
      <span className="label">{label}</span>
    </a>
  );
}

/** The name of the app, and the way to its views. */
export function Header({ view, offline = false }: { view: View; offline?: boolean }) {
  const { l10n } = useApp();
  const { locale } = l10n;
  return (
    <header className="app-header">
      <a className="brand" href={to('month', locale)}>
        <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="" width="38" height="40" />
        <span>{siteName(locale)}</span>
      </a>
      <nav className="nav-main" aria-label={l10n.text('nav.views')}>
        {MAIN_VIEWS.map((item) => (
          <ViewLink key={item} view={item} current={view} label={l10n.text(`view.${item}`)} />
        ))}
      </nav>
      {offline && (
        <span className="chip offline">
          <WifiOff size={14} aria-hidden="true" />
          <span className="label">{l10n.text('app.offline')}</span>
        </span>
      )}
      <nav className="nav-more" aria-label={l10n.text('nav.more')}>
        {MORE_VIEWS.map((item) => (
          <ViewLink key={item} view={item} current={view} label={l10n.text(`view.${item}`)} />
        ))}
      </nav>
    </header>
  );
}
