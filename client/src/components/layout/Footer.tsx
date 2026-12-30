import { type ReactElement } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { categoriesService } from '../../services/articles';

// ── SVG social icons ──────────────────────────────────────────────────────────
const icons: Record<string, ReactElement> = {
  X: (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.747l7.73-8.835L1.254 2.25H8.08l4.253 5.622zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  ),
  Instagram: (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
    </svg>
  ),
  
  Facebook: (
    <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
      <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
    </svg>
  ),
  // LinkedIn: (
  //   <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
  //     <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
  //   </svg>
  // ),
  // YouTube: (
  //   <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
  //     <path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
  //   </svg>
  // ),
  // WhatsApp: (
  //   <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor">
  //     <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
  //   </svg>
  // ),
};

const SOCIAL = [
  { label: 'X',         key: 'X',        href: 'https://x.com/TheOrbisJournal' },
  { label: 'Instagram', key: 'Instagram', href: 'https://www.instagram.com/theorbisjournal?igsh=cHBlbWJqMjhzcjY0' },
  { label: 'Facebook',  key: 'Facebook',  href: 'https://www.facebook.com/share/1DxGLWEwoN/' },
  // { label: 'YouTube',   key: 'YouTube',   href: '#' },
  // { label: 'LinkedIn',  key: 'LinkedIn',  href: '#' },
  // { label: 'WhatsApp',  key: 'WhatsApp',  href: '#' },
];

const NAV_SECTIONS = [
  {
    title: 'Formats',
    links: [
      { label: 'Just In',            href: '/format/news' },
      { label: 'Opinion & Analysis', href: '/format/opinion' },
      { label: 'Investigation',      href: '/format/investigation' },
      { label: 'Ground Report',      href: '/format/ground-report' },
      { label: 'Double Lens',        href: '/format/double-lens' },
      { label: 'Verified Report',    href: '/format/verified-report' },
      { label: 'Through the Lens',   href: '/format/photo-essay' },
      { label: 'Explainer',          href: '/format/explainer' },
      { label: 'Interview',          href: '/format/interview' },
      { label: 'Community Voice',    href: '/format/community-voice' },
    ],
  },
  {
    title: 'About',
    links: [
      { label: 'About Us',          href: '/about' },
      { label: 'Editorial Policy',  href: '/editorial-policy' },
      { label: 'Corrections',       href: '/corrections' },
      { label: 'Funding',           href: '/funding' },
      { label: 'Write For Us',      href: '/submissions' },
      { label: 'Grievance',         href: '/grievance' },
      { label: 'Contact Us',        href: '/contact' },
      { label: 'Privacy Policy',    href: '/privacy' },
      { label: 'Terms of Use',      href: '/terms' },
    ],
  },
];

export default function Footer() {
  // Dynamic categories from backend
  const { data } = useQuery({
    queryKey: ['categories'],
    queryFn: () => categoriesService.getAll(),
    staleTime: 10 * 60 * 1000,
  });
  const categories = data?.data?.data?.categories ?? [];

  return (
    <footer className="bg-brand-navy text-white mt-16 md:mt-24 border-t-4 border-brand-yellow">

      {/* ── Support CTA strip ── */}
      <div className="border-b border-white/10">
        <div className="container-site py-7 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          <div>
            <p className="font-serif font-bold text-white text-xl leading-snug tracking-[-0.01em]">
              Independent journalism stays free because of readers like you.
            </p>
            <p className="text-white/70 text-sm font-sans mt-1">
              Support fearless reporting on human rights, minorities, and justice.
            </p>
          </div>
          <Link
            to="/support"
            className="inline-flex items-center justify-center gap-2 bg-brand-yellow text-brand-navy font-bold text-xs uppercase tracking-[1.2px] px-6 py-3 rounded-lg hover:bg-yellow-300 transition-colors font-sans flex-shrink-0"
          >
            Support Us <ArrowRight size={14} />
          </Link>
        </div>
      </div>

      {/* ── Nav grid ── */}
      <div className="border-b border-white/10">
        <div className="container-site py-12 grid grid-cols-2 md:grid-cols-4 gap-8">

          {/* Brand col */}
          <div>
            <Link to="/" className="block mb-4 group">
              <span className="text-xl font-serif font-black text-white group-hover:text-brand-yellow transition-colors leading-tight">
                The Orbis Journal
              </span>
            </Link>
            <p className="text-white/75 text-xs font-sans leading-relaxed mb-5">
              Independent journalism on human rights, minorities, and social justice in India and beyond.
            </p>
            <div className="flex flex-wrap gap-2">
              {SOCIAL.map((s) => (
                <a
                  key={s.key}
                  href={s.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={s.label}
                  aria-label={s.label}
                  className="w-8 h-8 flex items-center justify-center border border-white/25 text-white/75 hover:text-brand-yellow hover:border-brand-yellow rounded-md transition-colors"
                >
                  {icons[s.key]}
                </a>
              ))}
            </div>
          </div>

          {/* Sections — dynamic from backend */}
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[2px] text-white/60 mb-4 font-sans">
              Sections
            </p>
            <ul className="space-y-2.5">
              {categories.slice(0, 9).map((cat: any) => (
                <li key={cat._id}>
                  <Link
                    to={`/category/${cat.slug}`}
                    className="text-white/80 hover:text-brand-yellow transition-colors text-[13px] font-sans"
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Formats + About — static */}
          {NAV_SECTIONS.map((section) => (
            <div key={section.title}>
              <p className="text-[11px] font-bold uppercase tracking-[2px] text-white/60 mb-4 font-sans">
                {section.title}
              </p>
              <ul className="space-y-2.5">
                {section.links.map((link) => (
                  <li key={link.href}>
                    <Link
                      to={link.href}
                      className="text-white/80 hover:text-brand-yellow transition-colors text-[13px] font-sans"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>

      {/* ── Bottom bar ── */}
      <div className="container-site py-4 flex flex-col sm:flex-row items-center justify-between gap-3">
        <p className="text-white/65 text-xs font-sans">
          © {new Date().getFullYear()} The Orbis Journal. All rights reserved.
        </p>
        <div className="flex items-center gap-4">
          {[
            { label: 'Privacy Policy', href: '/privacy' },
            { label: 'Terms of Use',   href: '/terms' },
            { label: 'Contact',        href: '/contact' },
          ].map((l) => (
            <Link
              key={l.href}
              to={l.href}
              className="text-white/65 hover:text-brand-yellow text-xs font-sans transition-colors"
            >
              {l.label}
            </Link>
          ))}
        </div>
      </div>
    </footer>
  );
}