import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  FileText,
  Users,
  Eye,
  Send,
  Plus,
  LayoutTemplate,
  Zap,
  Tags,
  ExternalLink,
  ArrowUpRight,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
  CartesianGrid,
} from 'recharts';
import StatCard from '../components/common/StatCard';
import StatusBadge from '../components/common/StatusBadge';
import { articlesAdmin, usersAdmin, submissionsAdmin, statsAdmin } from '../services/admin';
import { formatDate, formatRelative } from '../utils/helpers';
import { useAdminAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

export default function DashboardPage() {
  const qc = useQueryClient();
  const { user } = useAdminAuth();
  const isContributor = user?.role === 'contributor';
  const clientUrl = import.meta.env.VITE_CLIENT_URL || 'http://localhost:3000';

  const { data: statsData } = useQuery({
    queryKey: ['admin', 'stats'],
    queryFn: () => statsAdmin.get(),
    staleTime: 60_000,
    enabled: !isContributor,
  });

  const { data: articlesData } = useQuery({
    queryKey: ['admin', 'articles', 'dashboard'],
    queryFn: () => articlesAdmin.getAll({ limit: 30, sort: '-updatedAt' }),
  });

  const { data: usersData } = useQuery({
    queryKey: ['admin', 'users', 'dashboard'],
    queryFn: () => usersAdmin.getAll({ limit: 5 }),
    enabled: !isContributor,
  });

  const { data: submissionsData } = useQuery({
    queryKey: ['admin', 'submissions', 'dashboard'],
    queryFn: () => submissionsAdmin.getAll({ limit: 5, status: 'new' }),
    enabled: !isContributor,
  });

  const allArticles: any[] = articlesData?.data?.data?.articles || [];
  const recentArticles = allArticles.slice(0, 5);
  const users: any[] = usersData?.data?.data?.users || [];
  const submissions: any[] = submissionsData?.data?.data?.submissions || [];

  const stats = statsData?.data?.data;
  const totalArticles = stats?.articles?.total ?? articlesData?.data?.meta?.total ?? 0;
  const publishedCount = stats?.articles?.published ?? allArticles.filter((a) => a.status === 'published').length;
  const draftCount = stats?.articles?.draft ?? allArticles.filter((a) => a.status === 'draft').length;
  const scheduledCount = stats?.articles?.scheduled ?? allArticles.filter((a) => a.status === 'scheduled').length;
  const totalUsers = stats?.users?.total ?? usersData?.data?.meta?.total ?? 0;
  const newSubmissions = stats?.submissions?.new ?? submissionsData?.data?.meta?.total ?? 0;
  const totalViews = stats?.views?.total ?? 0;

  const activeHero = allArticles.find((a) => a.isFeatured);
  const breakingStories = allArticles.filter((a) => a.isBreaking);

  const chartData = [
    { name: 'Published', count: publishedCount, color: '#16a34a' },
    { name: 'Draft', count: draftCount, color: '#64748b' },
    { name: 'Scheduled', count: scheduledCount, color: '#2563eb' },
    {
      name: 'Other',
      count: Math.max(0, totalArticles - publishedCount - draftCount - scheduledCount),
      color: '#d97706',
    },
  ];

  const handleClearHero = async () => {
    try {
      await articlesAdmin.setHero('none');
      toast.success('Hero slot cleared');
      qc.invalidateQueries({ queryKey: ['admin', 'articles'] });
      qc.invalidateQueries({ queryKey: ['admin', 'stats'] });
    } catch {
      toast.error('Failed to clear hero');
    }
  };

  const firstName = user?.name?.split(' ')[0] || 'Editor';

  return (
    <div className="p-4 sm:p-6 space-y-6 animate-fade-in">
      {/* Header + Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-serif font-bold text-ink tracking-[-0.02em]">
            Welcome back, {firstName}
          </h2>
          <p className="text-sm text-ink-muted font-sans mt-0.5">
            {isContributor
              ? 'Manage your drafts and track articles submitted for review.'
              : 'Here is what is live in your newsroom right now.'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/articles/new" className="admin-btn-primary text-xs">
            <Plus size={14} /> New Article
          </Link>
          {!isContributor && (
            <Link to="/categories" className="admin-btn-secondary text-xs">
              <Tags size={14} /> Categories
            </Link>
          )}
          <a
            href={clientUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="admin-btn-secondary text-xs"
          >
            <ExternalLink size={14} /> Live Site
          </a>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <StatCard label="Total Articles" value={totalArticles} icon={FileText} color="#122837" />
        {!isContributor ? (
          <StatCard label="Total Users" value={totalUsers} icon={Users} color="#0e7490" />
        ) : (
          <StatCard label="Published" value={publishedCount} icon={FileText} color="#16a34a" />
        )}
        <StatCard
          label="New Submissions"
          value={newSubmissions}
          icon={Send}
          color="#b45309"
          change={newSubmissions > 0 ? 'Needs review' : 'All caught up'}
          changeType={newSubmissions > 0 ? 'up' : 'neutral'}
        />
        <StatCard label="Total Views" value={totalViews} icon={Eye} color="#16a34a" />
      </div>

      {/* Analytics + Live Homepage Spotlight */}
      {!isContributor && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Article Pipeline Chart */}
          <div className="lg:col-span-7 admin-card p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-semibold font-sans text-ink">Article Pipeline</h3>
                <p className="text-xs text-ink-muted font-sans mt-0.5">Live count across editorial statuses</p>
              </div>
              <Link to="/articles" className="text-xs font-semibold text-brand-navy hover:underline inline-flex items-center gap-1">
                Manage <ArrowUpRight size={12} />
              </Link>
            </div>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 12, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: '#94a3b8' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <Tooltip
                    cursor={{ fill: '#f8fafc' }}
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #e2e8f0',
                      boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="count" radius={[6, 6, 0, 0]} maxBarSize={52}>
                    {chartData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Live Homepage Controls */}
          <div className="lg:col-span-5 admin-card p-5 flex flex-col justify-between gap-4">
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold font-sans text-ink">Homepage Spotlight</h3>
                <p className="text-xs text-ink-muted font-sans mt-0.5">
                  Active lead placements currently live on the site
                </p>
              </div>

              {/* Hero Slot */}
              <div className="p-3.5 rounded-xl bg-surface-secondary border border-gray-200">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-amber-700">
                    <LayoutTemplate size={13} /> Hero Story
                  </span>
                  {activeHero && (
                    <button
                      onClick={handleClearHero}
                      className="text-[11px] font-semibold text-ink-muted hover:text-accent-red transition-colors"
                    >
                      Clear
                    </button>
                  )}
                </div>
                {activeHero ? (
                  <Link
                    to={`/articles/${activeHero._id}/edit`}
                    className="block text-sm font-semibold text-ink hover:text-brand-navy line-clamp-2 leading-snug"
                  >
                    {activeHero.title}
                  </Link>
                ) : (
                  <p className="text-xs text-ink-muted font-sans">
                    No Hero set — latest published story appears automatically.
                  </p>
                )}
              </div>

              {/* Breaking Ticker Slot */}
              <div className="p-3.5 rounded-xl bg-surface-secondary border border-gray-200">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-accent-red">
                    <Zap size={13} /> Breaking Ticker
                  </span>
                  <span className="text-xs font-bold text-ink tabular-nums">{breakingStories.length}</span>
                </div>
                {breakingStories.length > 0 ? (
                  <ul className="space-y-1.5">
                    {breakingStories.slice(0, 2).map((b) => (
                      <li key={b._id}>
                        <Link
                          to={`/articles/${b._id}/edit`}
                          className="text-xs font-medium text-ink hover:text-brand-navy line-clamp-1"
                        >
                          {b.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-ink-muted font-sans">No breaking alerts active right now.</p>
                )}
              </div>
            </div>

            <Link
              to="/articles"
              className="admin-btn-secondary justify-center text-xs w-full"
            >
              Manage Placement Flags
            </Link>
          </div>
        </div>
      )}

      {/* Recent Articles + Submissions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="admin-card">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
            <h3 className="text-sm font-semibold font-sans text-ink">Recent Articles</h3>
            <Link to="/articles" className="text-xs font-semibold font-sans text-brand-navy hover:underline">
              View all
            </Link>
          </div>
          <div className="divide-y divide-gray-100">
            {recentArticles.length === 0 ? (
              <p className="px-5 py-8 text-sm text-ink-muted text-center font-sans">No articles yet</p>
            ) : (
              recentArticles.map((a: any) => (
                <Link
                  key={a._id}
                  to={`/articles/${a._id}/edit`}
                  className="px-5 py-3.5 flex items-start gap-3 hover:bg-surface-secondary transition-colors"
                >
                  {a.featuredImage?.url && (
                    <img
                      src={a.featuredImage.url}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="w-12 h-9 rounded-md object-cover flex-shrink-0 bg-gray-100"
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-ink line-clamp-1 font-sans">{a.title}</p>
                    <div className="flex flex-wrap items-center gap-2 mt-1">
                      <StatusBadge status={a.status} />
                      {a.isFeatured && (
                        <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">
                          Hero
                        </span>
                      )}
                      {a.isBreaking && (
                        <span className="text-[10px] font-semibold uppercase tracking-wide px-2 py-0.5 rounded-full bg-red-50 text-accent-red">
                          Breaking
                        </span>
                      )}
                      <span className="text-xs text-ink-muted">{formatRelative(a.updatedAt)}</span>
                    </div>
                  </div>
                </Link>
              ))
            )}
          </div>
        </div>

        {/* New Submissions */}
        <div className="admin-card">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
            <h3 className="text-sm font-semibold font-sans text-ink">New Submissions</h3>
            <Link to="/submissions" className="text-xs font-semibold font-sans text-brand-navy hover:underline">
              View all
            </Link>
          </div>
          <div className="divide-y divide-gray-100">
            {submissions.length === 0 ? (
              <p className="px-5 py-8 text-sm text-ink-muted text-center font-sans">No new submissions</p>
            ) : (
              submissions.map((s: any) => (
                <div key={s._id} className="px-5 py-3.5 hover:bg-surface-secondary transition-colors">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink line-clamp-1 font-sans">{s.subject}</p>
                      <div className="flex flex-wrap items-center gap-2 mt-1">
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-ink-muted">{s.type}</span>
                        <span className="text-xs text-ink-muted">by {s.name}</span>
                      </div>
                    </div>
                    <StatusBadge status={s.status} />
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Recent Users — hidden from contributors */}
      {!isContributor && (
        <div className="admin-card">
          <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
            <h3 className="text-sm font-semibold font-sans text-ink">Recent Registrations</h3>
            <Link to="/users" className="text-xs font-semibold font-sans text-brand-navy hover:underline">
              View all
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px]">
              <thead>
                <tr>
                  <th className="table-th">User</th>
                  <th className="table-th">Email</th>
                  <th className="table-th">Role</th>
                  <th className="table-th">Joined</th>
                </tr>
              </thead>
              <tbody>
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="table-td text-center text-ink-muted">No users yet</td>
                  </tr>
                ) : (
                  users.map((u: any) => (
                    <tr key={u._id} className="table-row">
                      <td className="table-td">
                        <div className="flex items-center gap-2.5">
                          {u.avatar ? (
                            <img src={u.avatar} alt={u.name} className="w-7 h-7 rounded-full object-cover" />
                          ) : (
                            <div className="w-7 h-7 rounded-full bg-brand-navy text-brand-yellow flex items-center justify-center text-xs font-bold">
                              {u.name[0]}
                            </div>
                          )}
                          <span className="font-medium text-ink whitespace-nowrap">{u.name}</span>
                        </div>
                      </td>
                      <td className="table-td text-ink-muted whitespace-nowrap">{u.email}</td>
                      <td className="table-td"><StatusBadge status={u.role} /></td>
                      <td className="table-td text-ink-muted whitespace-nowrap tabular-nums">{formatDate(u.createdAt)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
