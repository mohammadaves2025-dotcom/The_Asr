import { useParams, Link, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { ChevronRight } from 'lucide-react';
import ArticleCard from '../components/article/ArticleCard';
import Pagination from '../components/common/Pagination';
import { articlesService, categoriesService } from '../services/articles';
import { useSeoMeta } from '../hooks/useSeoMeta';
import type { Article } from '../types';

interface CategoryPageProps {
  /** Hard-coded slug for alias routes like /in-their-words */
  fixedSlug?: string;
}

const LIMIT = 24;

// ── Why the wrapper + key ────────────────────────────────────────────────────
// React Router reuses the same CategoryPage instance across /category/:slug
// navigations (only the slug param changes) — it does not unmount/remount by
// default. That means every piece of state on this page (both queries, the
// page-reset effect) has to independently notice the slug changed and catch
// up on its own, and there's no single moment where everything resets
// together. Under a slow/cold-started backend, that gap can show the
// *previous* category's banner and articles for noticeably longer than a
// flash.
//
// Giving the inner component `key={slug}` sidesteps all of that: React
// throws away the old component instance entirely and mounts a brand new one
// whenever the slug changes, so there is no stale state to catch up on in
// the first place — banner and article list always start fresh together.
export default function CategoryPage({ fixedSlug }: CategoryPageProps) {
  const { slug: paramSlug } = useParams<{ slug: string }>();
  const slug = paramSlug ?? fixedSlug;
  return <CategoryPageInner key={slug} slug={slug} />;
}

function CategoryPageInner({ slug }: { slug?: string }) {
  const qc = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const parsedPage = parseInt(searchParams.get('page') ?? '1', 10);
  const page = Number.isNaN(parsedPage) ? 1 : Math.max(1, parsedPage);

  const setPage = (n: number) => {
    setSearchParams(n === 1 ? {} : { page: String(n) });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Look up the category immediately from the already-fetched ['categories']
  // cache (populated by Header on every page load). This prevents flashing raw
  // URL slugs (e.g. "xyz", "cricket", "abc") while /categories/:slug resolves.
  const cachedCategories: any[] =
    (qc.getQueryData(['categories']) as any)?.data?.data?.categories ?? [];
  const cachedCategory = slug
    ? cachedCategories.find((c: any) => c.slug === slug)
    : undefined;

  const { data: catData, isLoading: catLoading } = useQuery({
    queryKey: ['category', slug],
    queryFn: () => (slug ? categoriesService.getBySlug(slug) : Promise.reject()),
    enabled: !!slug,
    staleTime: 10 * 60 * 1000,
  });

  const { data: articlesData, isLoading, isError } = useQuery({
    queryKey: ['articles', 'category', slug, page],
    queryFn: () =>
      articlesService.getAll({
        category:  slug,
        status:    'published',
        limit:     LIMIT,
        page,
        sort:      '-publishedAt',
      }),
    enabled:   !!slug,
    staleTime: 3 * 60 * 1000,
  });

  const category                = catData?.data?.data?.category ?? cachedCategory;
  const articles: Article[]     = articlesData?.data?.data?.articles ?? [];
  const total: number           = articlesData?.data?.meta?.total       ?? 0;
  const totalPages: number      = articlesData?.data?.meta?.totalPages  ?? 1;
  const isResolvingName         = !category && catLoading;
  const displayName             = category?.name ?? (slug ? slug.replace(/-/g, ' ') : 'Category');

  useSeoMeta({
    title:       `${displayName} — The Orbis Journal`,
    description: category?.description ?? `Latest stories in ${displayName} from The Orbis Journal.`,
  });

  // On page 1 show lead story + grid; on subsequent pages show all as grid
  const hero = page === 1 && articles.length > 0 ? articles[0] : null;
  const rest = hero ? articles.slice(1) : articles;

  return (
    <div className="bg-paper min-h-screen">

      {/* ── Category banner ──────────────────────────────────────────────── */}
      <div className="bg-brand-navy border-b border-white/10">
        <div className="container-site py-8 md:py-10">

          {/* Breadcrumb */}
          <nav className="flex items-center gap-1.5 mb-3 text-xs font-sans text-white/70" aria-label="Breadcrumb">
            <Link to="/" className="hover:text-brand-yellow transition-colors">
              Home
            </Link>
            <ChevronRight size={12} className="text-white/50" aria-hidden="true" />
            {isResolvingName ? (
              <span className="inline-block h-3 w-24 rounded bg-white/15 animate-pulse" />
            ) : (
              <span className="text-white capitalize">{displayName}</span>
            )}
          </nav>

          {isResolvingName ? (
            <div className="h-9 w-56 rounded-lg bg-white/15 animate-pulse mb-2" />
          ) : (
            <h1 className="text-3xl md:text-4xl font-serif font-bold text-white mb-2 capitalize tracking-[-0.02em]">
              {displayName}
            </h1>
          )}

          {category?.description && (
            <p className="text-white/80 text-sm font-sans max-w-[65ch] leading-relaxed">
              {category.description}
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

        {/* Loading skeleton — matches card geometry */}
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
              No articles found in this section yet.
            </p>
            <Link to="/" className="btn-primary rounded-lg">
              Back to Home
            </Link>
          </div>
        )}

        {/* Content */}
        {!isLoading && !isError && articles.length > 0 && (
          <>
            {/* Compact horizontal lead story — keeps the grid visible above the fold */}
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