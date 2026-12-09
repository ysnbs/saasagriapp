import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth.jsx';
import LanguageSwitcher from './LanguageSwitcher.jsx';
import Ambient from './Ambient.jsx';
import { Icon } from './ui/Icon.jsx';
import { useActiveIndicator } from '../lib/motion.js';

const LINKS = [
  { to: '/', key: 'nav.home', end: true, icon: 'home' },
  { to: '/vaccinations', key: 'nav.vaccinations', icon: 'syringe' },
  { to: '/naissances', key: 'nav.naissances', icon: 'sprout' },
  { to: '/evenements', key: 'nav.events', icon: 'calendar' },
  { to: '/archive', key: 'nav.archive', icon: 'archive' },
  { to: '/bilan', key: 'nav.bilan', icon: 'chart' },
];

// Phone tab bar: the five daily destinations; the archive stays in the menu.
const TABS = LINKS.filter((l) => l.to !== '/archive');

function Brand() {
  const { t } = useTranslation();
  return (
    <NavLink to="/" className="flex min-h-11 items-center gap-2.5 rounded-control pe-2 text-soil">
      <span className="inline-flex size-9 items-center justify-center rounded-[10px] bg-gradient-to-br from-olive to-olive-deep text-straw shadow-[0_4px_12px_-4px_rgba(46,74,29,0.6)]" aria-hidden="true">
        <Icon name="leaf" className="size-5" />
      </span>
      <span className="text-lg font-bold">{t('app.name')}</span>
    </NavLink>
  );
}

const linkClass = ({ isActive }) =>
  `press flex min-h-11 items-center gap-3 rounded-control px-3 font-medium ${
    isActive ? 'bg-olive-wash text-olive-deep' : 'text-bark hover:bg-trough hover:text-soil'
  }`;

// Desktop: the active background is a single pill that slides between links.
const deskLinkClass = ({ isActive }) =>
  `press relative z-10 flex min-h-11 items-center gap-1.5 rounded-control px-3 font-medium whitespace-nowrap ${
    isActive ? 'text-olive-deep' : 'text-bark hover:bg-trough/70 hover:text-soil'
  }`;

export default function Layout() {
  const { t, i18n } = useTranslation();
  const { signOut, user } = useAuth();
  const location = useLocation();
  // The menu belongs to the page it was opened on: navigating closes it.
  const [openOn, setOpenOn] = useState(null);
  const menuOpen = openOn === location.key;
  const [navRef, pillStyle] = useActiveIndicator([location.pathname, i18n.language]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const onKey = (e) => e.key === 'Escape' && setOpenOn(null);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [menuOpen]);

  return (
    <div className="flex min-h-dvh flex-col">
      <Ambient />
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:start-2 focus:top-2 focus:z-50 focus:rounded-control focus:bg-fleece focus:px-3 focus:py-2">
        {t('nav.main')}
      </a>
      <header className="app-header sticky top-0 z-30 border-b border-furrow bg-fleece/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-2">
          <Brand />
          <nav aria-label={t('nav.main')} className="hidden flex-1 xl:block">
            <ul ref={navRef} className="relative flex items-center gap-1">
              <span className="nav-pill" style={pillStyle} aria-hidden="true" />
              {LINKS.map((l) => (
                <li key={l.to}>
                  <NavLink to={l.to} end={l.end} className={deskLinkClass}>
                    <Icon name={l.icon} className="size-4 opacity-80" />
                    {t(l.key)}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <div className="ms-auto hidden items-center gap-2 xl:flex">
            <LanguageSwitcher />
            <button
              type="button"
              onClick={signOut}
              title={`${t('nav.logout')} (${user?.email ?? ''})`}
              aria-label={t('nav.logout')}
              className="press inline-flex size-11 items-center justify-center rounded-control text-bark hover:bg-trough hover:text-soil cursor-pointer"
            >
              <Icon name="logout" className="size-5 rtl:-scale-x-100" />
            </button>
          </div>
          <button
            type="button"
            className="press ms-auto inline-flex min-h-11 items-center gap-2 rounded-control border border-furrow-strong px-3 font-medium text-soil cursor-pointer xl:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            onClick={() => setOpenOn(menuOpen ? null : location.key)}
          >
            <Icon name={menuOpen ? 'close' : 'menu'} />
            {menuOpen ? t('nav.closeMenu') : t('nav.menu')}
          </button>
        </div>
        {menuOpen ? (
          <div id="mobile-menu" className="menu-enter border-t border-furrow bg-fleece px-4 pt-2 pb-4 shadow-[var(--shadow-float)] xl:hidden">
            <nav aria-label={t('nav.main')}>
              <ul className="flex flex-col gap-1">
                {LINKS.map((l) => (
                  <li key={l.to}>
                    <NavLink to={l.to} end={l.end} className={linkClass}>
                      <Icon name={l.icon} className="size-5" />
                      {t(l.key)}
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="mt-3 flex items-center justify-between gap-3 border-t border-furrow pt-3">
              <LanguageSwitcher />
              <button
                type="button"
                onClick={signOut}
                className="press inline-flex min-h-11 items-center gap-2 rounded-control px-3 font-medium text-bark hover:bg-trough cursor-pointer"
              >
                <Icon name="logout" className="size-5 rtl:-scale-x-100" />
                {t('nav.logout')}
              </button>
            </div>
            {user?.email ? <p className="mt-2 truncate text-sm text-lichen">{user.email}</p> : null}
          </div>
        ) : null}
      </header>
      <main id="main" className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-6 pb-24 sm:py-8">
        {/* Keyed by path so each page plays its entrance once. */}
        <div key={location.pathname} className="page-enter flex flex-1 flex-col gap-8">
          <Outlet />
        </div>
      </main>
      <nav aria-label={t('nav.main')} className="tabbar fixed inset-x-0 bottom-0 z-30 border-t border-furrow pb-[env(safe-area-inset-bottom)] xl:hidden">
        <ul className="mx-auto flex max-w-lg items-stretch justify-around">
          {TABS.map((l) => (
            <li key={l.to} className="flex-1">
              <NavLink to={l.to} end={l.end} className="press flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-[0.6875rem] font-medium text-bark aria-[current=page]:text-olive-deep">
                <span className="tab-icon inline-flex h-7 w-12 items-center justify-center rounded-full">
                  <Icon name={l.icon} className="size-5" />
                </span>
                <span className="max-w-full truncate">{t(l.key)}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
