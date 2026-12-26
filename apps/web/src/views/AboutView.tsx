import { platform } from '@platform';
import { BookOpenCheck, CalendarHeart, Clock, Scale, ShieldCheck } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { bundledData } from '@rojan/calendar-data';
import brand from '../../../../config/brand.json';
import { version } from '../../package.json';
import { useApp } from '../context';
import { PanelTitle } from '../PanelTitle';
import { to } from '../pages/addresses';

const Link = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer">
    <bdi>{children}</bdi>
  </a>
);

/** Who made this, what it does with data, and where its contents come from. */
export function AboutView() {
  const { l10n } = useApp();
  const persian = l10n.locale === 'fa';
  return (
    <>
      <h1 className="page-title">{l10n.text('view.about')}</h1>
      <div className="settings">
        <div>
          <section className="panel">
            <PanelTitle icon={CalendarHeart}>{persian ? brand.nativeName : brand.name}</PanelTitle>
            <p>{l10n.text('about.what')}</p>
            <p>
              <a href={to('science', l10n.locale)}>{l10n.text('view.science')}</a>
              {' · '}
              <a href={to('history', l10n.locale)}>{l10n.text('view.history')}</a>
              {' · '}
              <a href={to('ramadan', l10n.locale)}>{l10n.text('view.ramadan')}</a>
            </p>
            <dl className="facts">
              <dt>{l10n.text('about.author')}</dt>
              <dd>
                <Link href={brand.author.url}>
                  {persian ? brand.author.nativeName : brand.author.name}
                </Link>
              </dd>
              <dt>{l10n.text('about.version')}</dt>
              <dd>{l10n.number(version)}</dd>
              <dt>{l10n.text('about.code')}</dt>
              <dd>
                <Link href={brand.repository}>GitHub</Link>
              </dd>
              <dt>{l10n.text('about.contact')}</dt>
              <dd>
                <Link href={`${brand.repository}/issues`}>{l10n.text('about.issues')}</Link>
              </dd>
            </dl>
          </section>
          <section className="panel">
            <PanelTitle icon={ShieldCheck}>{l10n.text('privacy.title')}</PanelTitle>
            {platform.texts.privacy.map((key) => (
              <p key={key}>{l10n.text(key)}</p>
            ))}
          </section>
          <section className="panel">
            <PanelTitle icon={Clock}>{l10n.text('prayer.title')}</PanelTitle>
            <p>{l10n.text('about.prayer')}</p>
            <ul className="sources">
              <li>
                <Link href="https://github.com/batoulapps/adhan-js">adhan</Link>{' '}
                <bdi>Batoul Apps, MIT</bdi>
              </li>
              <li>
                <Link href="https://www.geonames.org">GeoNames</Link> <bdi>CC BY 4.0</bdi>
              </li>
              {platform.prayerAlerts && (
                <>
                  <li>
                    <Link href="https://commons.wikimedia.org/wiki/File:AzaanMaahur.ogg">
                      AzaanMaahur
                    </Link>{' '}
                    <bdi>Saeed Hatamzadeh-Varmazyar</bdi>,{' '}
                    <Link href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</Link>
                  </li>
                  <li>
                    <Link href="https://commons.wikimedia.org/wiki/File:The_Adhan_-_Muslim_Call_to_Prayer_-_Aaqib_Azeez.mp3">
                      The Adhan
                    </Link>{' '}
                    <bdi>Aaqib Azeez, CC0</bdi>
                  </li>
                </>
              )}
            </ul>
          </section>
        </div>
        <div>
          <CalendarDataStatus />
          <section className="panel">
            <PanelTitle icon={Scale}>{l10n.text('licenses.title')}</PanelTitle>
            <p>{l10n.text('licenses.hint')}</p>
            <License name={l10n.text('licenses.libraries')} file="libraries.md" />
            {platform.widget && (
              <License name="AndroidX, Kotlin, Guava, JSpecify" file="androidx.txt" />
            )}
            <License name="persian-holidays" file="persian-holidays.txt" />
            <License name="d3-celestial" file="d3-celestial.txt" />
            <License name="Simple Icons, Dashboard Icons" file="service-marks.txt" />
          </section>
        </div>
      </div>
    </>
  );
}

/** Loaded only when the user opens it. */
function License({ name, file }: { name: string; file: string }) {
  const { l10n } = useApp();
  const [text, setText] = useState('');
  const load = () =>
    fetch(`${import.meta.env.BASE_URL}licenses/${file}`)
      .then((response) => (response.ok ? response.text() : Promise.reject(new Error(file))))
      .catch(() => l10n.text('licenses.failed'))
      .then(setText);
  return (
    <details onToggle={(e) => e.currentTarget.open && void load()}>
      <summary>
        <bdi>{name}</bdi>
      </summary>
      {/* Can be scrolled, so it has to be reachable with the keyboard. */}
      <pre dir="ltr" tabIndex={0} aria-label={name}>
        {text}
      </pre>
    </details>
  );
}

function CalendarDataStatus() {
  const { l10n } = useApp();
  const { dataVersion, supportedRange, lunarMonths, sources } = bundledData;
  const official = lunarMonths.filter((month) => month.status === 'official').length;
  return (
    <section className="panel">
      <PanelTitle icon={BookOpenCheck}>{l10n.text('data.title')}</PanelTitle>
      <dl className="facts">
        <dt>{l10n.text('data.version')}</dt>
        <dd>{l10n.number(dataVersion)}</dd>
        <dt>{l10n.text('data.coverage')}</dt>
        <dd>
          {l10n.number(supportedRange.firstYear)}–{l10n.number(supportedRange.lastYear)} (
          {l10n.text('calendar.solar-hijri')})
        </dd>
        <dt>{l10n.text('data.lunar')}</dt>
        <dd>{official > 0 ? l10n.number(official) : l10n.text('data.lunar.none')}</dd>
      </dl>
      <h3>{l10n.text('data.sources')}</h3>
      <ul className="sources">
        {sources.map((source) => (
          <li key={source.id}>
            <a href={source.url} target="_blank" rel="noreferrer">
              <bdi>{source.name}</bdi>
            </a>{' '}
            <bdi>
              {source.publisher}, {source.license}
            </bdi>{' '}
            <span className="chip">{l10n.text(`data.${source.authority}`)}</span>
          </li>
        ))}
      </ul>
      <p className="hint">{l10n.text('occasions.unconfirmed')}</p>
    </section>
  );
}
