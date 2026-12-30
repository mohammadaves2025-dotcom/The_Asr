import { useState, useEffect, useRef } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Search, Menu, X, ChevronRight, ChevronDown, ArrowRight } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useQuery } from '@tanstack/react-query';
import { categoriesService } from '../../services/articles';

// ── MASTHEAD THEME TOGGLE ──────────────────────────────────────────────────────
const MASTHEAD_THEME: 'yellow-on-navy' | 'navy-on-yellow' = 'navy-on-yellow';

const MASTHEAD_STYLES = {
  'yellow-on-navy': {
    wrapper: 'bg-brand-navy',
    wordmark: 'text-brand-yellow group-hover:opacity-80',
    tagline: 'text-brand-yellow/50',
  },
  'navy-on-yellow': {
    wrapper: 'bg-brand-yellow',
    wordmark: 'text-brand-navy group-hover:opacity-80',
    tagline: 'text-brand-navy/80',
  },
} as const;

const theme = MASTHEAD_STYLES[MASTHEAD_THEME];

export default function Header() {
  const { isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [searchQ, setSearchQ] = useState('');
  const [scrolled, setScrolled] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const moreRef = useRef<HTMLDivElement>(null);

  const { data } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesService.getAll(),
    staleTime: 10 * 60 * 1000,
  });
  const categories = data?.data?.data?.categories ?? [];

  // ── Scroll shadow ────────────────────────────────────────────────────────────
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // ── Auto-focus search ────────────────────────────────────────────────────────
  useEffect(() => {
    if (searchOpen) setTimeout(() => searchRef.current?.focus(), 80);
  }, [searchOpen]);

  // ── Lock scroll when overlays open ──────────────────────────────────────────
  useEffect(() => {
    document.body.style.overflow = (mobileOpen || searchOpen) ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [mobileOpen, searchOpen]);

  // ── Escape key closes overlays ───────────────────────────────────────────────
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSearchOpen(false);
        setMobileOpen(false);
        setMoreOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // ── Close More dropdown on outside click ────────────────────────────────────
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    if (moreOpen) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [moreOpen]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQ.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchQ.trim())}`);
      setSearchOpen(false);
      setSearchQ('');
    }
  };

  // isFeatured=true   → primary navbar
  // showInMore=true    → More dropdown
  const primaryCategories = categories.filter((c: any) => c.isFeatured && c.isActive);
  const moreCategories = categories.filter((c: any) => c.showInMore && c.isActive);

  const navItems = [
    { label: 'Home', href: '/' },
    ...primaryCategories.map((c: any) => ({ label: c.name, href: `/category/${c.slug}` })),
  ];

  // ── Shared category nav link classes ─────────────────────────────────────────
  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `flex-shrink-0 snap-start px-3.5 md:px-4 py-3 md:py-2.5 text-[12px] font-bold font-sans uppercase tracking-[0.8px] whitespace-nowrap transition-colors border-b-2 ${isActive
      ? 'text-brand-yellow border-brand-yellow'
      : 'text-white/80 border-transparent hover:text-white hover:border-white/40'
    }`;

  return (
    <>
      {/* ── Main Header ─────────────────────────────────────────────────────── */}
      <header
        className={`sticky top-0 z-40 transition-shadow duration-200 ${scrolled ? 'shadow-nav' : ''
          }`}
      >
        {/* ── Masthead ──────────────────────────────────────────────────────── */}
        <div className={`${theme.wrapper} transition-colors`}>
          <div className="container-site min-h-[52px] py-2 md:py-3 flex items-center gap-2 md:gap-4">

            {/* Logo */}
            <Link to="/" className="flex-shrink-0 group min-w-0">
              <div className="flex items-baseline gap-0">
                <span className={`text-[21px] sm:text-[26px] md:text-[30px] font-serif font-black leading-none tracking-[-0.015em] whitespace-nowrap transition-opacity ${theme.wordmark}`}>
                  The Orbis Journal
                </span>
              </div>
              <span className={`text-[11px] font-bold font-sans uppercase tracking-[2px] hidden sm:block mt-0.5 ${theme.tagline}`}>
                Human Rights · Minorities · Justice
              </span>
            </Link>

            {/* Spacer */}
            <div className="flex-1" />

            {/* Right actions */}
            <div className="flex items-center gap-1 md:gap-1.5 flex-shrink-0">

              {/* Search button */}
              <button
                onClick={() => setSearchOpen(true)}
                className={`w-9 h-9 md:w-auto md:h-auto md:p-2.5 flex items-center justify-center transition-colors rounded-full md:rounded-lg ${MASTHEAD_THEME === 'yellow-on-navy'
                    ? 'text-white/80 hover:text-white hover:bg-white/10'
                    : 'text-brand-navy/80 hover:text-brand-navy hover:bg-brand-navy/10'
                  }`}
                aria-label="Search"
              >
                <Search size={18} strokeWidth={2} />
              </button>

              {/* Support Us — desktop only */}
              <Link
                to="/support"
                className={`hidden md:flex btn-primary py-2 px-4 text-[11px] rounded-lg ${MASTHEAD_THEME === 'yellow-on-navy'
                    ? 'bg-brand-yellow text-brand-navy hover:bg-yellow-300'
                    : 'bg-brand-navy text-brand-yellow hover:bg-brand-navy/80'
                  }`}
              >
                Support Us
              </Link>

              {/* Hamburger — mobile only */}
              <button
                onClick={() => setMobileOpen(true)}
                className={`md:hidden w-9 h-9 flex items-center justify-center rounded-full transition-colors ${MASTHEAD_THEME === 'yellow-on-navy'
                    ? 'text-white hover:text-brand-yellow hover:bg-white/10'
                    : 'text-brand-navy hover:bg-brand-navy/10'
                  }`}
                aria-label="Open menu"
              >
                <Menu size={20} strokeWidth={2.2} />
              </button>
            </div>
          </div>
        </div>

        {/* ── Category Nav ─────────────────────────────────────────────────── */}
        <nav className={`bg-brand-navy border-t border-white/5 ${scrolled ? '' : 'border-b border-white/5'}`}>
          {/*
            KEY FIX: Two-layer approach.
            - Outer div: relative + no overflow clipping → lets dropdown escape
            - Inner div: overflow-x-auto → scrolls nav items on mobile
            - More button: sits OUTSIDE the scroll container so it never gets clipped
          */}
          <div className="container-site relative flex items-center">

            {/* Scrollable nav items */}
            <div className="flex items-center overflow-x-auto scrollbar-hide snap-x snap-mandatory flex-1 min-w-0 pr-6 md:pr-0">
              {navItems.map((item) => (
                <NavLink
                  key={item.href}
                  to={item.href}
                  end={item.href === '/'}
                  className={navLinkClass}
                >
                  {item.label}
                </NavLink>
              ))}
            </div>
            {/* Subtle right-edge scroll hint fade on mobile */}
            <div
              aria-hidden="true"
              className="md:hidden pointer-events-none absolute right-0 top-0 bottom-0 w-10 bg-gradient-to-l from-brand-navy to-transparent"
            />

            {/* ── More dropdown — outside scroll container so it never gets clipped ── */}
            {moreCategories.length > 0 && (
              <div className="hidden md:block flex-shrink-0 relative" ref={moreRef}>
                <button
                  onClick={() => setMoreOpen(v => !v)}
                  onMouseEnter={() => setMoreOpen(true)}
                  aria-expanded={moreOpen}
                  aria-haspopup="menu"
                  className={`flex items-center gap-1 px-4 py-2.5 text-[12px] font-bold font-sans uppercase tracking-[0.8px] whitespace-nowrap transition-colors border-b-2 ${moreOpen
                    ? 'text-brand-yellow border-brand-yellow'
                    : 'text-white/80 border-transparent hover:text-white hover:border-white/40'
                    }`}
                >
                  More
                  <ChevronDown
                    size={12}
                    className={`transition-transform duration-200 ${moreOpen ? 'rotate-180' : ''}`}
                  />
                </button>

                {moreOpen && (
                  <div
                    className="absolute right-0 top-full w-64 z-[100]"
                    onMouseLeave={() => setMoreOpen(false)}
                    role="menu"
                  >
                    <div className="bg-white rounded-xl mt-1 overflow-hidden shadow-overlay border border-gray-200">
                      {moreCategories.map((cat: any) => (
                        <NavLink
                          key={cat._id}
                          to={`/category/${cat.slug}`}
                          onClick={() => setMoreOpen(false)}
                          className={({ isActive }) =>
                            `flex items-center justify-between px-4 py-3 text-[14px] font-serif font-bold transition-colors group border-b border-gray-50 last:border-0 ${isActive
                              ? 'text-brand-navy bg-brand-yellow/10'
                              : 'text-ink hover:text-brand-navy hover:bg-surface-secondary'
                            }`
                          }
                        >
                          <span className="flex items-center gap-2.5">
                            <span
                              className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                              style={{ backgroundColor: cat.color ?? '#c8392b' }}
                            />
                            {cat.name}
                          </span>
                          <ChevronRight size={14} className="opacity-0 group-hover:opacity-100 text-brand-red transition-opacity" />
                        </NavLink>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </nav>
      </header>

      {/* ── Search Overlay ───────────────────────────────────────────────────── */}
      {searchOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-start justify-center pt-24 px-4"
          onClick={(e) => { if (e.target === e.currentTarget) setSearchOpen(false); }}
        >
          <div className="w-full max-w-2xl animate-fade-up">
            <div className="bg-white rounded-2xl shadow-2xl overflow-hidden">
              <div className="flex items-center gap-3 px-5 py-4 border-b border-gray-100">
                <Search size={18} className="text-ink-muted flex-shrink-0" />
                <form onSubmit={handleSearch} className="flex-1">
                  <input
                    ref={searchRef}
                    type="text"
                    value={searchQ}
                    onChange={(e) => setSearchQ(e.target.value)}
                    placeholder="Search articles, topics, journalists…"
                    className="w-full text-lg font-serif text-ink placeholder:text-ink-muted/50 outline-none bg-transparent"
                  />
                </form>
                <button
                  onClick={() => setSearchOpen(false)}
                  className="p-1.5 text-ink-muted hover:text-ink hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0"
                >
                  <X size={18} />
                </button>
              </div>
              <div className="px-5 py-3 bg-surface-secondary flex items-center justify-between">
                <p className="text-[11px] text-ink-muted font-sans">
                  Press <kbd className="bg-white border border-gray-200 px-1.5 py-0.5 rounded text-[11px] text-ink shadow-sm">Enter</kbd> to search
                </p>
                <button
                  onClick={handleSearch as any}
                  className="flex items-center gap-1.5 text-[11px] font-bold text-brand-navy hover:text-brand-red transition-colors font-sans"
                >
                  Search <ArrowRight size={12} />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Mobile Slide-Over Drawer ────────────────────────────────────────── */}
      {mobileOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          {/* Dimmed backdrop — tap outside to close */}
          <div
            className="absolute inset-0 bg-black/55 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />

          {/* Drawer panel */}
          <div className="relative z-10 w-[86vw] max-w-[340px] h-full bg-brand-navy text-white flex flex-col shadow-2xl">
            {/* Header bar */}
            <div className="flex items-center justify-between px-5 py-3.5 bg-brand-yellow flex-shrink-0">
              <Link to="/" onClick={() => setMobileOpen(false)}>
                <span className="text-[20px] font-serif font-black text-brand-navy tracking-[-0.015em]">
                  The Orbis Journal
                </span>
              </Link>
              <button
                onClick={() => setMobileOpen(false)}
                className="w-8 h-8 rounded-full flex items-center justify-center text-brand-navy hover:bg-brand-navy/10 transition-colors"
                aria-label="Close menu"
              >
                <X size={20} strokeWidth={2.2} />
              </button>
            </div>

            {/* Inline search */}
            <form
              onSubmit={(e) => {
                handleSearch(e);
                setMobileOpen(false);
              }}
              className="px-4 py-3 border-b border-white/10 flex-shrink-0"
            >
              <div className="flex items-center gap-2.5 bg-white/10 focus-within:bg-white/15 rounded-xl px-3.5 py-2.5 transition-colors">
                <Search size={15} className="text-white/65 flex-shrink-0" />
                <input
                  type="text"
                  value={searchQ}
                  onChange={(e) => setSearchQ(e.target.value)}
                  placeholder="Search stories, topics…"
                  className="flex-1 bg-transparent text-sm text-white placeholder:text-white/55 outline-none font-sans"
                />
              </div>
            </form>

            {/* Scrollable body */}
            <nav className="flex-1 overflow-y-auto px-4 py-4 space-y-6">
              {/* Primary Sections — crisp serif navigation */}
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[1.5px] text-white/60 px-1 mb-2">
                  Sections
                </p>
                <div className="divide-y divide-white/10">
                  {navItems.map((item) => (
                    <NavLink
                      key={item.href}
                      to={item.href}
                      end={item.href === '/'}
                      onClick={() => setMobileOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center justify-between px-1 py-2.5 font-serif text-[19px] font-bold transition-colors ${
                          isActive ? 'text-brand-yellow' : 'text-white hover:text-brand-yellow'
                        }`
                      }
                    >
                      <span>{item.label}</span>
                      <ChevronRight size={15} className="text-white/40" />
                    </NavLink>
                  ))}
                </div>
              </div>

              {/* More Topics — clean typographic list (no pill chips or colored dots) */}
              {moreCategories.length > 0 && (
                <div className="pt-4 border-t border-white/15">
                  <div className="divide-y divide-white/10">
                    {moreCategories.map((cat: any) => (
                      <NavLink
                        key={cat._id}
                        to={`/category/${cat.slug}`}
                        onClick={() => setMobileOpen(false)}
                        className={({ isActive }) =>
                          `block px-1 py-2.5 text-[15px] font-sans transition-colors ${
                            isActive
                              ? 'text-brand-yellow font-semibold'
                              : 'text-white/85 hover:text-brand-yellow'
                          }`
                        }
                      >
                        {cat.name}
                      </NavLink>
                    ))}
                  </div>
                </div>
              )}

              {/* Editorial & Info — quiet, uncluttered secondary links */}
              <div className="pt-4 border-t border-white/15">
                <ul className="space-y-2.5 px-1">
                  {[
                    { label: 'About', href: '/about' },
                    { label: 'Write for us', href: '/submissions' },
                    { label: 'Editorial policy', href: '/editorial-policy' },
                    { label: 'Corrections', href: '/corrections' },
                    { label: 'Funding', href: '/funding' },
                    { label: 'Contact', href: '/contact' },
                  ].map((item) => (
                    <li key={item.href}>
                      <NavLink
                        to={item.href}
                        onClick={() => setMobileOpen(false)}
                        className={({ isActive }) =>
                          `text-[14px] font-sans transition-colors ${
                            isActive
                              ? 'text-brand-yellow font-medium'
                              : 'text-white/70 hover:text-white'
                          }`
                        }
                      >
                        {item.label}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </div>
            </nav>

            {/* Bottom action — single clear CTA + quiet account link */}
            <div
              className="px-5 pt-4 pb-4 border-t border-white/10 bg-brand-navy-dark flex-shrink-0 space-y-2.5"
              style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
            >
              <Link
                to="/support"
                onClick={() => setMobileOpen(false)}
                className="block w-full text-center bg-brand-yellow text-brand-navy text-[13px] font-bold py-3 rounded-lg hover:bg-yellow-300 transition-colors font-sans"
              >
                Support The Orbis Journal
              </Link>
              <div className="text-center">
                {isAuthenticated ? (
                  <button
                    onClick={() => { logout(); setMobileOpen(false); }}
                    className="text-[13px] font-sans text-white/75 hover:text-white underline underline-offset-4 transition-colors py-1"
                  >
                    Sign out
                  </button>
                ) : (
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="inline-block text-[13px] font-sans text-white/75 hover:text-white underline underline-offset-4 transition-colors py-1"
                  >
                    Sign in to your account
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}