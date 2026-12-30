import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Clock } from 'lucide-react';
import { formatDate, resolveAuthorName } from '../../utils/helpers';
import type { Article } from '../../types';

// ── Content type label map ─ matches backend CONTENT_TYPES enum exactly ──────
const CONTENT_TYPE_MAP: Record<string, { label: string; color: string }> = {
  'news':             { label: 'News',              color: 'bg-brand-navy text-brand-yellow' },
  'investigation':    { label: 'Investigation',     color: 'bg-brand-navy text-brand-yellow' },
  'opinion':          { label: 'Opinion',           color: 'bg-brand-yellow text-brand-navy' },
  'ground-report':    { label: 'Ground Report',     color: 'bg-brand-yellow text-brand-navy' },
  'double-lens':      { label: 'Double Lens',       color: 'bg-brand-navy text-brand-yellow' },
  'verified-report':  { label: '✓ Verified',        color: 'bg-brand-navy text-brand-yellow' },
  'photo-essay':      { label: 'Photo Essay',       color: 'bg-brand-navy text-brand-yellow' },
  'explainer':        { label: 'Explainer',         color: 'bg-brand-navy text-brand-yellow' },
  'interview':        { label: 'Interview',         color: 'bg-brand-yellow text-brand-navy' },
  'community-voice':  { label: 'Community Voice',   color: 'bg-brand-yellow text-brand-navy' },
  'orbis-original':   { label: 'Orbis Original',    color: 'bg-brand-red text-white' },
  'features':         { label: 'Features',          color: 'bg-brand-yellow text-brand-navy' },
};

function ContentLabel({ type }: { type?: string }) {
  if (!type) return null;
  const m = CONTENT_TYPE_MAP[type] ?? { label: type, color: 'bg-gray-100 text-ink-muted' };
  return (
    <span className={`inline-block text-[11px] font-bold uppercase tracking-[1px] px-2 py-0.5 rounded ${m.color}`}>
      {m.label}
    </span>
  );
}

function CategoryLabel({ name, slug }: { name?: string; slug?: string }) {
  if (!name || !slug) return null;
  return (
    <Link
      to={`/category/${slug}`}
      onClick={e => e.stopPropagation()}
      className="text-[11px] font-bold uppercase tracking-[1.5px] text-brand-red hover:text-brand-red-dark transition-colors"
    >
      {name}
    </Link>
  );
}

// ── Verified badge (small inline checkmark) ──────────────────────────────────
function VerifiedBadge() {
  return (
    <span
      title="Verified"
      className="inline-flex items-center justify-center w-3.5 h-3.5 rounded-full bg-blue-500 flex-shrink-0 ml-0.5"
    >
      <svg viewBox="0 0 24 24" width="8" height="8" fill="white">
        <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z" />
      </svg>
    </span>
  );
}

// ── Author name + verified badge ───────────────────────────────────────────────
function AuthorName({
  authorName,
  authorId,
  isGuest,
  authorRole,
  className = '',
  textColor = 'text-ink',
  textColorDark = '',
}: {
  authorName: string;
  authorId?: string;
  isGuest?: boolean;
  authorRole?: string;
  className?: string;
  textColor?: string;
  textColorDark?: string;
}) {
  const shouldShowBadge =
    authorName === 'The Orbis Journal Desk' ||
    (authorRole && authorRole !== 'subscriber');

  if (isGuest || !authorId) {
    return (
      <span className={`inline-flex items-center gap-1 ${className} ${textColor} ${textColorDark}`}>
        <span>{authorName}</span>
        {authorName === 'The Orbis Journal Desk' && <VerifiedBadge />}
      </span>
    );
  }

  return (
    <span className={`inline-flex items-center gap-1 ${className}`}>
      <Link
        to={`/author/${authorId}`}
        onClick={(e) => e.stopPropagation()}
        className={`hover:text-brand-navy transition-colors ${textColor} ${textColorDark}`}
      >
        {authorName}
      </Link>
      {shouldShowBadge && <VerifiedBadge />}
    </span>
  );
}

interface Props {
  article: Article;
  variant?: 'default' | 'compact' | 'horizontal' | 'featured-side' | 'hero' | 'text-only' | 'lead-split';
}

export default function ArticleCard({ article, variant = 'default' }: Props) {
  const [imgError, setImgError] = useState(false);
  const imageUrl  = !imgError ? (article.featuredImage?.url ?? '') : '';
  const imageAlt  = article.featuredImage?.alt ?? article.title;
  const publishDate = article.publishedAt ?? article.createdAt;
  const authorName = article.isGuestAuthor && article.guestAuthorName
    ? article.guestAuthorName
    : resolveAuthorName(article.author?.name);
  const authorId = article.author?._id;
  const authorRole = article.author?.role;
  const isGuest = article.isGuestAuthor;

  // ── Text-only (Just In sidebar list) ───────────────────────────────────────
  if (variant === 'text-only') {
    return (
      <article className="py-3.5 border-b border-gray-200/80 last:border-0 group">
        <div className="flex gap-3.5 items-start">
          {/* Thumbnail — LEFT, clean 16:10 with graceful fallback */}
          <Link to={`/article/${article.slug}`} className="flex-shrink-0 mt-0.5">
            {imageUrl ? (
              <div className="w-[88px] aspect-[16/10] rounded-lg overflow-hidden bg-surface-tertiary">
                <img
                  src={imageUrl}
                  alt={imageAlt}
                  loading="lazy"
                  decoding="async"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
              </div>
            ) : (
              <div className="w-[88px] aspect-[16/10] rounded-lg bg-brand-navy flex items-center justify-center">
                <span className="text-brand-yellow font-serif font-bold text-lg leading-none">
                  {article.title?.[0] ?? 'O'}
                </span>
              </div>
            )}
          </Link>
          {/* Category + Title + byline — RIGHT */}
          <div className="flex-1 min-w-0">
            <div className="mb-1">
              <CategoryLabel name={article.category?.name} slug={article.category?.slug} />
            </div>
            <Link
              to={`/article/${article.slug}`}
              className="block font-serif font-bold text-[15px] leading-[1.3] text-ink group-hover:text-brand-navy transition-colors line-clamp-3"
            >
              {article.title}
            </Link>
            <p className="text-[12px] text-ink-muted mt-1.5 font-sans flex items-center gap-1 flex-wrap">
              <AuthorName
                authorName={authorName}
                authorId={authorId}
                isGuest={isGuest}
                authorRole={authorRole}
              />
              <span aria-hidden="true">·</span>
              <span>{formatDate(publishDate)}</span>
            </p>
          </div>
        </div>
      </article>
    );
  }

  // ── Compact ───────────────────────────────────────────────────────────────
  if (variant === 'compact') {
    return (
      <div className="py-4 first:pt-0 last:pb-0 border-b border-gray-100 last:border-0 group">
        <ContentLabel type={article.contentType} />
        <Link
          to={`/article/${article.slug}`}
          className="block mt-2 text-[15px] font-serif font-semibold text-ink leading-snug group-hover:text-brand-navy transition-colors"
        >
          {article.title}
        </Link>
        <p className="text-[12px] text-ink-muted mt-1.5 font-sans flex items-center gap-2">
          <AuthorName
            authorName={authorName}
            authorId={authorId}
            isGuest={isGuest}
            authorRole={authorRole}
          />
          <span className="text-ink-muted/40">·</span>
          {formatDate(publishDate)}
          {(article.readTime ?? 0) > 0 && (
            <>
              <span className="text-ink-muted/40">·</span>
              <span className="flex items-center gap-1"><Clock size={10} /> {article.readTime}m</span>
            </>
          )}
        </p>
      </div>
    );
  }

  // ── Horizontal ────────────────────────────────────────────────────────────
  if (variant === 'horizontal') {
    return (
      <div className="group flex gap-4 py-5 border-b border-gray-100 last:border-0">
        {imageUrl && (
          <Link to={`/article/${article.slug}`} className="flex-shrink-0">
            <div className="w-20 h-20 overflow-hidden bg-gray-100 rounded-lg">
              <img
                src={imageUrl} alt={imageAlt}
                loading="lazy"
                decoding="async"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
            </div>
          </Link>
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1.5">
            <CategoryLabel name={article.category?.name} slug={article.category?.slug} />
            <ContentLabel type={article.contentType} />
          </div>
          <Link
            to={`/article/${article.slug}`}
            className="block font-serif font-bold text-[16px] text-ink line-clamp-2 group-hover:text-brand-navy transition-colors leading-snug"
          >
            {article.title}
          </Link>
          <p className="text-[12px] text-ink-muted mt-2 font-sans flex items-center gap-1">
            <AuthorName
              authorName={authorName}
              authorId={authorId}
              isGuest={isGuest}
              authorRole={authorRole}
            /> · {formatDate(publishDate)}
          </p>
        </div>
      </div>
    );
  }

  // ── Featured Side ─────────────────────────────────────────────────────────
  if (variant === 'featured-side') {
    return (
      <div className="group block overflow-hidden bg-white border border-gray-200 rounded-xl hover:shadow-card-hover transition-shadow duration-200">
        <div className="relative overflow-hidden bg-gray-100" style={{ aspectRatio: '16/9' }}>
          {imageUrl && (
            <img
              src={imageUrl} alt={imageAlt}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
          <div className="absolute bottom-0 left-0 right-0 p-5">
            <div className="flex items-center gap-2 mb-2.5">
              {article.isBreaking && (
                <span className="text-[11px] font-bold tracking-[1.5px] uppercase px-2 py-0.5 rounded bg-brand-red text-white">
                  Breaking
                </span>
              )}
              <CategoryLabel name={article.category?.name} slug={article.category?.slug} />
            </div>
            <Link
              to={`/article/${article.slug}`}
              className="block text-2xl md:text-3xl font-serif font-bold text-white leading-snug line-clamp-3 hover:text-brand-yellow transition-colors"
            >
              {article.title}
            </Link>
          </div>
        </div>
        <div className="p-5">
          <p className="text-[14px] text-ink-secondary line-clamp-2 leading-relaxed font-sans mb-4">
            {article.excerpt}
          </p>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              {article.author?.avatar ? (
                <img
                  src={article.author.avatar} alt={authorName}
                  className="w-7 h-7 rounded-full object-cover flex-shrink-0"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-brand-navy flex items-center justify-center flex-shrink-0">
                  <span className="text-brand-yellow font-bold text-[11px]">{authorName[0]}</span>
                </div>
              )}
              <div>
                <p className="text-[12px] font-semibold text-ink font-sans flex items-center gap-1">
                  <AuthorName
                    authorName={authorName}
                    authorId={authorId}
                    isGuest={isGuest}
                    authorRole={authorRole}
                  />
                </p>
                <p className="text-[12px] text-ink-muted font-sans">{formatDate(publishDate)}</p>
              </div>
            </div>
            {(article.readTime ?? 0) > 0 && (
              <span className="flex items-center gap-1 text-[12px] text-ink-muted font-sans">
                <Clock size={11} /> {article.readTime}m
              </span>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ── Lead Split (Category/Format page lead — image left, content right) ─────
  if (variant === 'lead-split') {
    return (
      <div className="group grid grid-cols-1 md:grid-cols-12 gap-0 bg-white border border-gray-200 rounded-xl overflow-hidden hover:shadow-card-hover transition-shadow duration-200">
        <Link to={`/article/${article.slug}`} className="md:col-span-7 block overflow-hidden bg-gray-100">
          <div className="relative aspect-[16/10] md:aspect-auto md:h-full md:min-h-[280px]">
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={imageAlt}
                decoding="async"
                fetchPriority="high"
                className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-brand-navy to-brand-navy-dark flex items-center justify-center">
                <span className="text-brand-yellow font-serif font-black text-5xl">{article.title?.[0] ?? '?'}</span>
              </div>
            )}
            {article.isBreaking && (
              <span className="absolute top-3 left-3 text-[11px] font-bold tracking-[1.5px] uppercase px-2.5 py-0.5 rounded bg-brand-red text-white">
                Breaking
              </span>
            )}
          </div>
        </Link>
        <div className="md:col-span-5 p-6 md:p-7 flex flex-col justify-center">
          <div className="flex items-center gap-2 mb-3 flex-wrap">
            <CategoryLabel name={article.category?.name} slug={article.category?.slug} />
            <ContentLabel type={article.contentType} />
          </div>
          <Link
            to={`/article/${article.slug}`}
            className="block font-serif font-bold text-2xl lg:text-[28px] text-ink leading-tight group-hover:text-brand-navy transition-colors mb-3"
          >
            {article.title}
          </Link>
          {(article.subtitle || article.excerpt) && (
            <p className="text-sm text-ink-secondary line-clamp-3 leading-relaxed font-sans mb-5">
              {article.subtitle || article.excerpt}
            </p>
          )}
          <div className="flex items-center justify-between gap-3 pt-4 border-t border-gray-100 mt-auto">
            <div className="flex items-center gap-2.5 min-w-0">
              {article.author?.avatar ? (
                <img
                  src={article.author.avatar}
                  alt={authorName}
                  loading="lazy"
                  decoding="async"
                  className="w-7 h-7 rounded-full object-cover flex-shrink-0"
                />
              ) : (
                <div className="w-7 h-7 rounded-full bg-brand-navy flex items-center justify-center flex-shrink-0">
                  <span className="text-brand-yellow font-bold text-[11px]">{authorName[0]}</span>
                </div>
              )}
              <div className="min-w-0">
                <p className="text-xs font-semibold text-ink font-sans truncate">
                  <AuthorName
                    authorName={authorName}
                    authorId={authorId}
                    isGuest={isGuest}
                    authorRole={authorRole}
                  />
                </p>
                <p className="text-[11px] text-ink-muted font-sans">{formatDate(publishDate)}</p>
              </div>
            </div>
            {(article.readTime ?? 0) > 0 && (
              <span className="flex items-center gap-1 text-[11px] text-ink-muted font-sans flex-shrink-0 tabular-nums">
                <Clock size={11} /> {article.readTime}m
              </span>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ── Hero (broadsheet editorial lead — edge-to-edge on mobile, crisp on desktop) ─
  if (variant === 'hero') {
    return (
      <article className="group">
        {/* Image — full-bleed on phones like leading news apps, rounded frame on sm+ */}
        <Link to={`/article/${article.slug}`} className="block -mx-4 sm:mx-0 overflow-hidden sm:rounded-xl bg-surface-tertiary mb-4 sm:mb-5">
          <div className="relative w-full aspect-[16/10] max-h-[420px]">
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={imageAlt}
                decoding="async"
                fetchPriority="high"
                onError={() => setImgError(true)}
                className="w-full h-full object-cover object-center group-hover:scale-[1.02] transition-transform duration-500"
              />
            ) : (
              <div className="w-full h-full bg-brand-navy flex items-center justify-center">
                <span className="text-brand-yellow font-serif font-bold text-6xl">
                  {article.title?.[0] ?? 'O'}
                </span>
              </div>
            )}
            {article.isBreaking && (
              <span className="absolute top-3 left-3 text-[11px] font-bold tracking-[1.5px] uppercase px-2.5 py-1 rounded bg-brand-red text-white">
                Breaking
              </span>
            )}
          </div>
        </Link>

        {/* Meta — single clear hierarchy (no competing duplicate yellow pills) */}
        <div className="flex items-center gap-2.5 mb-2 flex-wrap">
          {article.category?.name && (
            <Link
              to={`/category/${article.category.slug}`}
              onClick={e => e.stopPropagation()}
              className="text-[11px] font-bold tracking-[1.5px] uppercase text-brand-red hover:text-brand-red-dark transition-colors font-sans"
            >
              {article.category.name}
            </Link>
          )}
          {article.category?.name && article.contentType && (
            <span className="w-1 h-1 rounded-full bg-ink-faint" aria-hidden="true" />
          )}
          {article.contentType && (
            <span className="text-[11px] font-bold uppercase tracking-[1px] px-2 py-0.5 rounded bg-brand-navy text-brand-yellow font-sans">
              {CONTENT_TYPE_MAP[article.contentType]?.label ?? article.contentType}
            </span>
          )}
        </div>

        {/* Display Headline */}
        <Link
          to={`/article/${article.slug}`}
          className="block text-[26px] sm:text-[34px] lg:text-[42px] font-serif font-bold text-ink leading-[1.13] tracking-[-0.02em] mb-2.5 sm:mb-3 group-hover:text-brand-navy transition-colors"
        >
          {article.title}
        </Link>

        {/* Standfirst / excerpt */}
        {(article.subtitle || article.excerpt) && (
          <p className="text-ink-secondary text-[16px] lg:text-[17px] font-sans leading-[1.55] mb-4 line-clamp-2 max-w-[64ch]">
            {article.subtitle || article.excerpt}
          </p>
        )}

        {/* Byline */}
        <div className="flex items-center gap-3 flex-wrap pt-3 border-t border-gray-200/80">
          {article.author?.avatar ? (
            <img
              src={article.author.avatar}
              alt={authorName}
              loading="lazy"
              decoding="async"
              className="w-7 h-7 rounded-full object-cover ring-1 ring-gray-200"
            />
          ) : (
            <div className="w-7 h-7 rounded-full bg-brand-navy flex items-center justify-center flex-shrink-0">
              <span className="text-brand-yellow font-bold text-[11px]">{authorName[0]}</span>
            </div>
          )}
          <span className="text-ink text-[12px] font-sans font-semibold flex items-center gap-1">
            <AuthorName
              authorName={authorName}
              authorId={authorId}
              isGuest={isGuest}
              authorRole={authorRole}
            />
          </span>
          <span className="text-ink-faint" aria-hidden="true">·</span>
          <span className="text-ink-muted text-[12px] font-sans">{formatDate(publishDate)}</span>
          {(article.readTime ?? 0) > 0 && (
            <>
              <span className="text-ink-faint" aria-hidden="true">·</span>
              <span className="text-ink-muted text-[12px] font-sans flex items-center gap-1 tabular-nums">
                <Clock size={12} /> {article.readTime} min read
              </span>
            </>
          )}
        </div>
      </article>
    );
  }

  // ── Default card ──────────────────────────────────────────────────────────
  return (
    <div className="group bg-white border border-gray-200 rounded-xl overflow-hidden hover:shadow-card-hover transition-shadow duration-200 flex flex-col">
      {imageUrl && (
        <Link to={`/article/${article.slug}`} className="block overflow-hidden flex-shrink-0">
          <div className="relative bg-gray-100" style={{ aspectRatio: '16/9' }}>
            <img
              src={imageUrl} alt={imageAlt}
              loading="lazy"
              decoding="async"
              className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
            />
            {article.isBreaking && (
              <span className="absolute top-3 left-3 text-[11px] font-black tracking-[2px] uppercase px-2 py-0.5 bg-brand-red text-white">
                Breaking
              </span>
            )}
          </div>
        </Link>
      )}
      <div className="p-4 flex flex-col flex-1">
        <div className="flex items-center gap-2 mb-2 flex-wrap">
          <CategoryLabel name={article.category?.name} slug={article.category?.slug} />
          <ContentLabel type={article.contentType} />
        </div>
        <Link
          to={`/article/${article.slug}`}
          className="block font-serif font-bold text-[17px] text-ink line-clamp-2 group-hover:text-brand-navy transition-colors leading-snug flex-1"
        >
          {article.title}
        </Link>
        {article.excerpt && (
          <p className="text-[13px] text-ink-muted line-clamp-2 mt-2 leading-relaxed font-sans">
            {article.excerpt}
          </p>
        )}
        <div className="flex items-center justify-between mt-4 pt-3 border-t border-gray-100">
          <div>
            <p className="text-[12px] font-semibold text-ink font-sans flex items-center gap-1">
              <AuthorName
                authorName={authorName}
                authorId={authorId}
                isGuest={isGuest}
                authorRole={authorRole}
              />
            </p>
            <p className="text-[11px] text-ink-muted font-sans">{formatDate(publishDate)}</p>
          </div>
          <div className="flex items-center gap-3 text-ink-muted text-[11px] font-sans">
            {(article.readTime ?? 0) > 0 && (
              <span className="flex items-center gap-1"><Clock size={10} /> {article.readTime}m</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}