import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Search, Plus, Eye, Trash2, LayoutTemplate, Zap } from 'lucide-react';
import { articlesAdmin, usersAdmin } from '../services/admin';
import ConfirmModal from '../components/common/ConfirmModal';
import { formatRelative, cn } from '../utils/helpers';
import { useAdminAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';
import type { Article } from '../types';

const STATUS_OPTIONS = ['', 'draft', 'review', 'published', 'scheduled', 'archived'];
const CONTRIBUTOR_STATUS_OPTIONS = ['draft', 'review'];

export default function ArticlesPage() {
  const qc = useQueryClient();
  const { user: currentUser } = useAdminAuth();
  const isContributor = currentUser?.role === 'contributor';

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [author, setAuthor] = useState('');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<Article | null>(null);

  // Only fetch staff list for editor+ — contributors don't need it
  const { data: staffData } = useQuery({
    queryKey: ['admin', 'users', 'all-staff'],
    queryFn: () => usersAdmin.getAll({ limit: 100 }),
    staleTime: 5 * 60 * 1000,
    enabled: !isContributor,
  });

  const allUsers = staffData?.data?.data?.users ?? [];

  const { data, isLoading } = useQuery({
    queryKey: ['admin', 'articles', { search, status, author, page, isContributor }],
    queryFn: () => articlesAdmin.getAll({
      search: search || undefined,
      status: status || undefined,
      // Contributors always filtered to their own articles
      author: isContributor ? currentUser._id : (author || undefined),
      page,
      limit: 20,
    }),
  });

  const articles = data?.data?.data?.articles || [];
  const meta = data?.data?.meta;

  const deleteMutation = useMutation({
    mutationFn: (id: string) => articlesAdmin.delete(id),
    onSuccess: () => {
      toast.success('Article deleted');
      qc.invalidateQueries({ queryKey: ['admin', 'articles'] });
      setDeleteTarget(null);
    },
    onError: () => toast.error('Failed to delete article'),
  });

  const toggleFlag = async (article: Article, field: 'isBreaking') => {
    if (article.status !== 'published') {
      toast.error('Publish this article first to mark it as Breaking.');
      return;
    }
    try {
      await articlesAdmin.update(article._id, { [field]: !article[field] });
      toast.success(!article[field] ? 'Added to Breaking ticker' : 'Removed from Breaking ticker');
      qc.invalidateQueries({ queryKey: ['admin', 'articles'] });
      qc.invalidateQueries({ queryKey: ['admin', 'stats'] });
    } catch (err: any) {
      toast.error(err.response?.data?.message ?? 'Failed to update');
    }
  };

  const setHero = async (article: Article) => {
    if (!article.isFeatured && article.status !== 'published') {
      toast.error('Only published articles can be set as Hero. Publish it first.');
      return;
    }
    try {
      // If already hero, clicking again clears it
      if (article.isFeatured) {
        await articlesAdmin.setHero('none');
        toast.success('Hero slot cleared');
      } else {
        await articlesAdmin.setHero(article._id);
        toast.success(`"${article.title.slice(0, 40)}…" is now the Hero story`);
      }
      qc.invalidateQueries({ queryKey: ['admin', 'articles'] });
      qc.invalidateQueries({ queryKey: ['admin', 'stats'] });
    } catch (err: any) {
      toast.error(err.response?.data?.message ?? 'Failed to set hero');
    }
  };

  const changeStatus = async (article: Article, newStatus: string) => {
    try {
      const res = await articlesAdmin.update(article._id, { status: newStatus as Article['status'] });
      const msg = res.data?.message || `Status changed to ${newStatus}`;
      toast.success(msg);
      qc.invalidateQueries({ queryKey: ['admin', 'articles'] });
      qc.invalidateQueries({ queryKey: ['admin', 'stats'] });
    } catch (err: any) {
      toast.error(err.response?.data?.message ?? 'Failed to update status');
    }
  };

  const activeHero = articles.find((a) => a.isFeatured);
  const breakingCount = articles.filter((a) => a.isBreaking).length;

  return (
    <div className="p-4 sm:p-6 space-y-5 animate-fade-in">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-sans text-ink-muted">
            {isContributor ? 'Your articles' : `${meta?.total || 0} total articles`}
          </p>
        </div>
        <Link to="/articles/new" className="admin-btn-primary gap-2 text-xs">
          <Plus size={14} /> New Article
        </Link>
      </div>

      {/* Live Homepage Placement Legend (editors/admins only) */}
      {!isContributor && (activeHero || breakingCount > 0) && (
        <div className="admin-card p-3.5 sm:px-4 flex flex-wrap items-center justify-between gap-3 bg-white">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-sans">
            <span className="inline-flex items-center gap-1.5 text-ink">
              <LayoutTemplate size={14} className="text-amber-500" />
              <span className="font-semibold">Hero:</span>
              <span className="text-ink-muted truncate max-w-[240px] sm:max-w-[340px]">
                {activeHero ? activeHero.title : 'None on this page'}
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-ink">
              <Zap size={14} className="text-accent-red" />
              <span className="font-semibold">Breaking:</span>
              <span className="text-ink-muted tabular-nums">{breakingCount} on this page</span>
            </span>
          </div>
          <p className="text-[11px] text-ink-muted font-sans">
            Only <strong>published</strong> stories can hold Hero or Breaking flags.
          </p>
        </div>
      )}

      {/* Filters */}
      <div className="admin-card p-4 flex flex-wrap gap-3">
        <div className="flex items-center gap-2 border border-gray-200 bg-white px-3 py-2 flex-1 min-w-0 max-w-xs">
          <Search size={14} className="text-ink-muted flex-shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search articles..."
            className="text-sm font-sans outline-none flex-1 bg-transparent text-ink placeholder:text-ink-muted"
          />
        </div>
        <select
          value={status}
          onChange={(e) => { setStatus(e.target.value); setPage(1); }}
          className="admin-select w-auto min-w-[120px] text-sm"
        >
          {/* Contributors only see draft/review filter options */}
          {isContributor ? (
            <>
              <option value="">All Statuses</option>
              {CONTRIBUTOR_STATUS_OPTIONS.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </>
          ) : (
            STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>{s || 'All Statuses'}</option>
            ))
          )}
        </select>
        {/* Author filter — hidden for contributors (they only see their own) */}
        {!isContributor && (
          <select
            value={author}
            onChange={(e) => { setAuthor(e.target.value); setPage(1); }}
            className="admin-select w-auto min-w-[160px] text-sm"
          >
            <option value="">All Authors</option>
            {allUsers.map((u) => (
              <option key={u._id} value={u._id}>{u.name}</option>
            ))}
          </select>
        )}
      </div>

      {/* Mobile / Tablet Card List */}
      <div className="lg:hidden space-y-3">
        {isLoading ? (
          Array(5).fill(0).map((_, i) => (
            <div key={i} className="admin-card p-4 space-y-3 animate-pulse">
              <div className="h-4 bg-gray-100 rounded w-3/4" />
              <div className="h-3 bg-gray-100 rounded w-1/2" />
            </div>
          ))
        ) : articles.length === 0 ? (
          <div className="admin-card p-8 text-center text-sm text-ink-muted font-sans">
            {isContributor ? "You haven't written any articles yet." : 'No articles found'}
          </div>
        ) : articles.map((article) => {
          const isPublished = article.status === 'published';
          return (
            <div key={article._id} className="admin-card p-4 space-y-3">
              <div className="flex items-start gap-3">
                {article.featuredImage?.url && (
                  <img src={article.featuredImage.url} alt="" loading="lazy" decoding="async" className="w-16 h-12 rounded-lg object-cover flex-shrink-0 bg-gray-100" />
                )}
                <div className="min-w-0 flex-1">
                  <Link to={`/articles/${article._id}/edit`} className="font-semibold text-sm text-ink line-clamp-2 hover:text-brand-navy">
                    {article.title}
                  </Link>
                  <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-ink-muted">
                    {typeof article.category === 'object' && article.category && (
                      <span
                        className="font-semibold px-1.5 py-0.5 rounded"
                        style={{ color: article.category.color, backgroundColor: (article.category.color || '#000') + '18' }}
                      >
                        {article.category.name}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 tabular-nums"><Eye size={11} /> {article.views.toLocaleString()}</span>
                    <span>{formatRelative(article.updatedAt)}</span>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-gray-100">
                <select
                  value={article.status}
                  onChange={(e) => changeStatus(article, e.target.value)}
                  className="text-xs border border-gray-200 rounded-lg py-1.5 px-2.5 outline-none font-sans bg-white"
                  aria-label="Article status"
                >
                  {(isContributor ? CONTRIBUTOR_STATUS_OPTIONS : STATUS_OPTIONS.filter(Boolean)).map((s) => (
                    <option key={s} value={s}>{s.charAt(0).toUpperCase() + s.slice(1)}</option>
                  ))}
                </select>

                <div className="flex items-center gap-1">
                  {!isContributor && (
                    <>
                      <button
                        onClick={() => setHero(article)}
                        disabled={!isPublished && !article.isFeatured}
                        title={
                          !isPublished
                            ? 'Publish this article first to set as Hero'
                            : article.isFeatured
                            ? 'Hero story — tap to clear'
                            : 'Set as Hero'
                        }
                        className={cn(
                          'inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold transition-colors disabled:opacity-35 disabled:cursor-not-allowed',
                          article.isFeatured
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'text-ink-muted hover:bg-gray-100'
                        )}
                      >
                        <LayoutTemplate size={13} fill={article.isFeatured ? 'currentColor' : 'none'} />
                        Hero
                      </button>
                      <button
                        onClick={() => toggleFlag(article, 'isBreaking')}
                        disabled={!isPublished && !article.isBreaking}
                        title={!isPublished ? 'Publish this article first to mark as Breaking' : 'Toggle Breaking'}
                        className={cn(
                          'inline-flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-semibold transition-colors disabled:opacity-35 disabled:cursor-not-allowed',
                          article.isBreaking
                            ? 'bg-red-50 text-accent-red border border-red-200'
                            : 'text-ink-muted hover:bg-gray-100'
                        )}
                      >
                        <Zap size={13} fill={article.isBreaking ? 'currentColor' : 'none'} />
                      </button>
                    </>
                  )}
                  <Link
                    to={`/articles/${article._id}/edit`}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-brand-navy hover:bg-gray-100"
                  >
                    Edit
                  </Link>
                  {!isContributor && (
                    <button
                      onClick={() => setDeleteTarget(article)}
                      className="p-1.5 rounded-lg text-ink-muted hover:text-accent-red hover:bg-red-50"
                      aria-label="Delete article"
                    >
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop Table */}
      <div className="hidden lg:block admin-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <th className="table-th">Article</th>
                {!isContributor && <th className="table-th">Author</th>}
                <th className="table-th">Category</th>
                <th className="table-th">Status</th>
                <th className="table-th">Views</th>
                <th className="table-th">Updated</th>
                {!isContributor && <th className="table-th">Flags</th>}
                <th className="table-th">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                Array(8).fill(0).map((_, i) => (
                  <tr key={i} className="table-row">
                    {Array(isContributor ? 6 : 8).fill(0).map((_, j) => (
                      <td key={j} className="table-td">
                        <div className="h-4 bg-gray-100 rounded animate-pulse" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : articles.length === 0 ? (
                <tr>
                  <td colSpan={isContributor ? 6 : 8} className="table-td text-center text-ink-muted py-8">
                    {isContributor ? "You haven't written any articles yet." : 'No articles found'}
                  </td>
                </tr>
              ) : articles.map((article) => (
                <tr key={article._id} className="table-row">
                  <td className="table-td max-w-xs">
                    <div className="flex items-start gap-2.5">
                      {article.featuredImage?.url && (
                        <img src={article.featuredImage.url} alt="" className="w-12 h-8 object-cover flex-shrink-0 bg-gray-100" />
                      )}
                      <div className="min-w-0">
                        <p className="font-medium text-ink line-clamp-2 text-sm">{article.title}</p>
                        <p className="text-xs text-ink-muted mt-0.5">{article.contentType}</p>
                      </div>
                    </div>
                  </td>
                  {!isContributor && (
                    <td className="table-td text-ink-muted whitespace-nowrap">{article.author.name}</td>
                  )}
                  <td className="table-td">
                    {typeof article.category === 'object' && article.category ? (
                      <span
                        className="text-xs font-bold font-sans px-1.5 py-0.5"
                        style={{ color: article.category.color, backgroundColor: (article.category.color || '#000') + '18' }}
                      >
                        {article.category.name}
                      </span>
                    ) : (
                      <span className="text-xs font-bold font-sans px-1.5 py-0.5">{article.category as string}</span>
                    )}
                  </td>
                  <td className="table-td">
                    {isContributor ? (
                      // Contributors: simple dropdown, draft/review only
                      <select
                        value={article.status}
                        onChange={(e) => changeStatus(article, e.target.value)}
                        className="text-xs border border-gray-200 py-1 px-2 outline-none font-sans"
                      >
                        {CONTRIBUTOR_STATUS_OPTIONS.map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    ) : (
                      <select
                        value={article.status}
                        onChange={(e) => changeStatus(article, e.target.value)}
                        className="text-xs border border-gray-200 py-1 px-2 outline-none font-sans"
                      >
                        {STATUS_OPTIONS.filter(Boolean).map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    )}
                  </td>
                  <td className="table-td text-ink-muted whitespace-nowrap">
                    <span className="flex items-center gap-1"><Eye size={12} /> {article.views.toLocaleString()}</span>
                  </td>
                  <td className="table-td text-ink-muted whitespace-nowrap text-xs">{formatRelative(article.updatedAt)}</td>
                  {!isContributor && (
                    <td className="table-td">
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => setHero(article)}
                          disabled={article.status !== 'published' && !article.isFeatured}
                          title={
                            article.status !== 'published'
                              ? 'Publish this article first to set as Hero'
                              : article.isFeatured
                              ? 'Currently Hero — click to clear'
                              : 'Set as Hero'
                          }
                          className={cn(
                            'inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold transition-colors disabled:opacity-30 disabled:cursor-not-allowed',
                            article.isFeatured
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'text-gray-400 hover:text-amber-600 hover:bg-amber-50/60'
                          )}
                        >
                          <LayoutTemplate size={12} fill={article.isFeatured ? 'currentColor' : 'none'} />
                          {article.isFeatured ? 'Hero' : ''}
                        </button>
                        <button
                          onClick={() => toggleFlag(article, 'isBreaking')}
                          disabled={article.status !== 'published' && !article.isBreaking}
                          title={
                            article.status !== 'published'
                              ? 'Publish this article first to mark as Breaking'
                              : article.isBreaking
                              ? 'Remove from Breaking ticker'
                              : 'Add to Breaking ticker'
                          }
                          className={cn(
                            'inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold transition-colors disabled:opacity-30 disabled:cursor-not-allowed',
                            article.isBreaking
                              ? 'bg-red-50 text-accent-red border border-red-200'
                              : 'text-gray-400 hover:text-accent-red hover:bg-red-50/60'
                          )}
                        >
                          <Zap size={12} fill={article.isBreaking ? 'currentColor' : 'none'} />
                        </button>
                      </div>
                    </td>
                  )}
                  <td className="table-td">
                    <div className="flex items-center gap-1.5">
                      <Link
                        to={`/articles/${article._id}/edit`}
                        className="p-1.5 text-ink-muted hover:text-brand-navy transition-colors"
                        title="Edit"
                      >
                        <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                        </svg>
                      </Link>
                      <a
                        href={`${import.meta.env.VITE_CLIENT_URL || 'http://localhost:3000'}/article/${article.slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 text-ink-muted hover:text-brand-navy transition-colors"
                        title="View on site"
                      >
                        <Eye size={14} />
                      </a>
                      {/* Delete — hidden for contributors */}
                      {!isContributor && (
                        <button
                          onClick={() => setDeleteTarget(article)}
                          className="p-1.5 text-ink-muted hover:text-accent-red transition-colors"
                          title="Delete"
                        >
                          <Trash2 size={14} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {meta && meta.totalPages > 1 && (
          <div className="flex items-center justify-between px-5 py-3.5 border-t border-gray-200">
            <p className="text-xs text-ink-muted font-sans">
              Page {meta.page} of {meta.totalPages} ({meta.total} results)
            </p>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={!meta.hasPrevPage}
                className="admin-btn-secondary py-1.5 text-xs"
              >
                Previous
              </button>
              <button
                onClick={() => setPage(p => p + 1)}
                disabled={!meta.hasNextPage}
                className="admin-btn-secondary py-1.5 text-xs"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>

      <ConfirmModal
        isOpen={!!deleteTarget}
        title="Delete Article"
        message={`Are you sure you want to permanently delete "${deleteTarget?.title}"? This cannot be undone.`}
        confirmLabel="Delete"
        danger
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget._id)}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}