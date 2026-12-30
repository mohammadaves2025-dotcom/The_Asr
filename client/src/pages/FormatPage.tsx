// client/src/pages/FormatPage.tsx
//
// Lists articles by content type / classification (Just In, Opinion & Analysis,
// Investigation, Ground Report, Double Lens, Verified Report, Through the Lens,
// Explainer, Interview, Community Voice) — i.e. the same "Content Type" field
// set in the admin article editor's Classification panel.
//
// This is distinct from CategoryPage: categories are topical sections (e.g.
// "Politics & Governance"), while content type is the article's *format*.
// The backend already supports filtering articles by ?contentType= directly
// (see backend/src/controllers/articleController.js), so this page calls
// that filter rather than going through a Category lookup.

import { useParams, Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronRight } from 'lucide-react';
import ArticleCard from '../components/article/ArticleCard';
import Pagination from '../components/common/Pagination';
import { articlesService } from '../services/articles';
import { useSeoMeta } from '../hooks/useSeoMeta';
import type { Article } from '../types';

// ── Labels & descriptions — matches backend CONTENT_TYPES enum exactly ────────
// (backend/src/models/Article.js). Keep this in sync if that enum changes.
const FORMAT_META: Record<string, { label: string; description: string }> = {
  'news':              { label: 'Just In',           description: 'The latest news as it happens.' },
  'investigation':     { label: 'Investigation',     description: 'In-depth investigative reporting.' },
  'opinion':           { label: 'Opinion & Analysis', description: 'Editorials and expert commentary.' },
  'ground-report':     { label: 'Ground Report',     description: 'Field journalism from affected communities.' },
  'double-lens':       { label: 'Double Lens',       description: 'Two perspectives, one story.' },
  'verified-report':   { label: 'Verified Report',   description: 'Fact-checked, evidence-backed reporting.' },
  'photo-essay':       { label: 'Through the Lens',  description: 'Stories told through photography.' },
  'explainer':         { label: 'Explainer',         description: 'Breaking down complex issues, simply.' },
  'interview':         { label: 'Interview',         description: 'Conversations with people who matter.' },
  'community-voice':   { label: 'Community Voice',   description: 'First-person testimonials from affected people.' },
};

interface FormatPageProps {
  /** Hard-coded contentType for alias routes, if ever needed */
  fixedType?: string;
}

const LIMIT = 24;

// See CategoryPage.tsx for why this wrapper + key exists: forces a full
// remount on type change instead of relying on the query/effect to catch up,
// closing off the same stale-content flash for this page too.
export default function FormatPage({ fixedType }: FormatPageProps) {
  const { type: paramType } = useParams<{ type: string }>();
  const type = paramType ?? fixedType;
  return <FormatPageInner key={type} type={type} />;
}

function FormatPageInner({ type }: { type?: string }) {
  const meta = type ? FORMAT_META[type] : undefined;
  const [searchParams, setSearchParams] = useSearchParams();
  const parsedPage = parseInt(searchParams.get('page') ?? '1', 10);
  const page = Number.isNaN(parsedPage) ? 1 : Math.max(1, parsedPage);

  const setPage = (n: number) => {
    setSearchParams(n === 1 ? {} : { page: String(n) });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const { data: articlesData, isLoading, isError } = useQuery({
    queryKey: ['articles', 'format', type, page],
    queryFn: () =>
      articlesService.getAll({
        contentType: type,
        status:      'published',
        limit:       LIMIT,
        page,
        sort:        '-publishedAt',
      }),
    enabled:   !!type,
    staleTime: 3 * 60 * 1000,
  });

  const articles: Article[]  = articlesData?.data?.data?.articles ?? [];
  const total: number        = articlesData?.data?.meta?.total      ?? 0;
  const totalPages: number   = articlesData?.data?.meta?.totalPages ?? 1;

  // On page 1 show hero + grid; on subsequent pages show all as grid
  const hero = page === 1 && articles.length > 0 ? articles[0] : null;
  const rest = hero ? articles.slice(1) : articles;

  const displayLabel = meta?.label ?? (type ? type.replace(/-/g, ' ') : 'Format');

  useSeoMeta({
    title:       `${displayLabel} — The Orbis Journal`,
    description: meta?.description ?? `Latest ${displayLabel} stories from The Orbis Journal.`,
  });

  return (
    <div className="bg-paper min-h-screen">

      {/* ── Format banner ─────────────────────────────────────────────────── */}
      <div className="bg-brand-navy border-b border-white/10">
        <div className="container-site py-8 md:py-10">

          {/* Breadcrumb */}
          <nav className="flex items-center gap-1.5 mb-3 text-xs font-sans text-white/70" aria-label="Breadcrumb">
            <Link to="/" className="hover:text-brand-yellow transition-colors">
              Home
            </Link>
            <ChevronRight size={12} className="text-white/50" aria-hidden="true" />
            <span className="text-white capitalize">{displayLabel}</span>
          </nav>

          <h1 className="text-3xl md:text-4xl font-serif font-bold text-white mb-2 capitalize tracking-[-0.02em]">
            {displayLabel}
          </h1>

          {meta?.description && (
            <p className="text-white/80 text-sm font-sans max-w-[65ch] leading-relaxed">
              {meta.description}
            </p>
          )}

          {total > 0 && (
            <p className="text-white/65 text-xs font-sans mt-3 tabular-nums">
              {total} article{total !== 1 ? 's' : ''}
              {totalPages > 1 && ` · Page ${page} of ${totalPages}`}
            </p>
          )}
        </div>
      </div>

      {/* ── Article grid ─────────────────────────────────────────────────── */}
      <div className="container-site py-8 md:py-12">

        {/* Loading skeleton */}
        {isLoading && (
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="bg-white border border-gray-200 rounded-xl overflow-hidden">
                <div className="aspect-video shimmer" />
                <div className="p-4 space-y-2.5">
                  <div className="h-3 w-20 shimmer rounded" />
                  <div className="h-5 w-full shimmer rounded" />
                  <div className="h-5 w-3/4 shimmer rounded" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error state */}
        {!isLoading && isError && (
          <div className="text-center py-20">
            <p className="text-ink font-serif font-bold text-xl mb-2">Couldn’t load stories right now</p>
            <p className="text-ink-muted font-sans text-sm mb-5">
              Please check your connection and refresh the page to try again.
            </p>
            <Link to="/" className="btn-primary rounded-lg">
              Back to Home
            </Link>
          </div>
        )}

        {/* Empty state */}
        {!isLoading && !isError && articles.length === 0 && (
          <div className="text-center py-20">
            <p className="text-ink-muted font-sans mb-4">
              No articles found in this format yet.
            </p>
            <Link to="/" className="btn-primary rounded-lg">
              Back to Home
            </Link>
          </div>
        )}

        {/* Content */}
        {!isLoading && !isError && articles.length > 0 && (
          <>
            {/* Compact horizontal lead story */}
            {hero && (
              <div className="mb-8 pb-8 border-b border-gray-200">
                <ArticleCard article={hero} variant="lead-split" />
              </div>
            )}

            {/* Grid */}
            {rest.length > 0 && (
              <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
                {rest.map((art) => (
                  <ArticleCard key={art._id} article={art} />
                ))}
              </div>
            )}

            {/* ── Numbered pagination ── */}
            <Pagination
              page={page}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          </>
        )}
      </div>
    </div>
  );
}