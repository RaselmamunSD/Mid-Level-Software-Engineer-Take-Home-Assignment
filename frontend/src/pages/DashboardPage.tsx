import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from "recharts";
import {
  Users,
  Sparkles,
  CheckCircle2,
  Flame,
  Sun,
  Snowflake,
  Plus,
  ArrowRight,
} from "lucide-react";
import { dashboardApi, leadsApi } from "../api/endpoints";
import { getApiErrorMessage } from "../api/client";
import { CategoryBadge, StatusBadge } from "../components/Badges";
import { EmptyState, ErrorBanner, LoadingSkeleton } from "../components/States";

const CATEGORY_COLORS: Record<string, string> = {
  Hot: "#e11d48",
  Warm: "#f59e0b",
  Cold: "#3b82f6",
};

export function DashboardPage() {
  const statsQuery = useQuery({
    queryKey: ["dashboard", "stats"],
    queryFn: dashboardApi.stats,
  });

  const chartsQuery = useQuery({
    queryKey: ["dashboard", "charts"],
    queryFn: () => dashboardApi.charts(14),
  });

  const recentLeadsQuery = useQuery({
    queryKey: ["leads", "recent"],
    queryFn: () => leadsApi.list({ page: 1, page_size: 5, ordering: "-created_at" }),
  });

  const stats = statsQuery.data;

  const statCards = [
    { label: "Total Leads", value: stats?.total_leads ?? 0, icon: Users, accent: "text-slate-700 bg-slate-100" },
    { label: "New Leads", value: stats?.new_leads ?? 0, icon: Sparkles, accent: "text-sky-700 bg-sky-50" },
    { label: "Qualified Leads", value: stats?.qualified_leads ?? 0, icon: CheckCircle2, accent: "text-emerald-700 bg-emerald-50" },
    { label: "Hot Leads", value: stats?.hot_leads ?? 0, icon: Flame, accent: "text-rose-700 bg-rose-50" },
    { label: "Warm Leads", value: stats?.warm_leads ?? 0, icon: Sun, accent: "text-amber-700 bg-amber-50" },
    { label: "Cold Leads", value: stats?.cold_leads ?? 0, icon: Snowflake, accent: "text-blue-700 bg-blue-50" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Dashboard</h2>
          <p className="text-sm text-slate-500">
            Real-time overview of your sales pipeline and Gemini AI lead qualification.
          </p>
        </div>
        <Link
          to="/leads/new"
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 self-start"
        >
          <Plus className="h-4 w-4" />
          Add New Lead
        </Link>
      </div>

      {statsQuery.isError && (
        <ErrorBanner
          message={getApiErrorMessage(statsQuery.error, "Failed to load dashboard statistics.")}
          onRetry={() => statsQuery.refetch()}
        />
      )}

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {statCards.map(({ label, value, icon: Icon, accent }) => (
          <div
            key={label}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-500">{label}</span>
              <div className={`rounded-lg p-1.5 ${accent}`}>
                <Icon className="h-4 w-4" />
              </div>
            </div>
            <div className="mt-3 text-2xl font-bold text-slate-900">
              {statsQuery.isLoading ? (
                <div className="h-7 w-12 animate-pulse rounded bg-slate-100" />
              ) : (
                value
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Charts */}
      {chartsQuery.isError ? (
        <ErrorBanner
          message={getApiErrorMessage(chartsQuery.error, "Failed to load dashboard charts.")}
          onRetry={() => chartsQuery.refetch()}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Leads by Status */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-semibold text-slate-900 mb-4">Leads by Status</h3>
            {chartsQuery.isLoading ? (
              <LoadingSkeleton rows={4} />
            ) : (
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartsQuery.data?.by_status || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="status" tick={{ fontSize: 12 }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="count" fill="#22c55e" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Leads by AI Category */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-semibold text-slate-900 mb-4">Leads by AI Category</h3>
            {chartsQuery.isLoading ? (
              <LoadingSkeleton rows={4} />
            ) : (
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={chartsQuery.data?.by_category || []}
                      dataKey="count"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      innerRadius={45}
                      outerRadius={80}
                      paddingAngle={3}
                    >
                      {(chartsQuery.data?.by_category || []).map((entry) => (
                        <Cell
                          key={entry.category}
                          fill={CATEGORY_COLORS[entry.category] || "#94a3b8"}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex justify-center gap-4 text-xs text-slate-600 -mt-2">
                  {(chartsQuery.data?.by_category || []).map((entry) => (
                    <div key={entry.category} className="flex items-center gap-1.5">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: CATEGORY_COLORS[entry.category] }}
                      />
                      <span>
                        {entry.category} ({entry.count})
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Lead Creation Trends */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
            <h3 className="text-sm font-semibold text-slate-900 mb-4">
              Lead Creation Trends (14d)
            </h3>
            {chartsQuery.isLoading ? (
              <LoadingSkeleton rows={4} />
            ) : (
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartsQuery.data?.creation_trends || []}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis
                      dataKey="date"
                      tickFormatter={(val: string) => val.slice(5)}
                      tick={{ fontSize: 11 }}
                    />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Line
                      type="monotone"
                      dataKey="count"
                      stroke="#16a34a"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Recent Leads */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
          <h3 className="text-sm font-semibold text-slate-900">Recent Leads</h3>
          <Link
            to="/leads"
            className="inline-flex items-center gap-1 text-xs font-medium text-emerald-600 hover:text-emerald-700"
          >
            View all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="p-5">
          {recentLeadsQuery.isLoading ? (
            <LoadingSkeleton rows={4} />
          ) : recentLeadsQuery.isError ? (
            <ErrorBanner
              message={getApiErrorMessage(recentLeadsQuery.error, "Failed to load recent leads.")}
              onRetry={() => recentLeadsQuery.refetch()}
            />
          ) : !recentLeadsQuery.data?.results.length ? (
            <EmptyState
              title="No leads yet"
              description="Create your first lead to start qualifying prospects with Gemini AI."
              action={
                <Link
                  to="/leads/new"
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
                >
                  <Plus className="h-4 w-4" />
                  Create Lead
                </Link>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-medium uppercase text-slate-500">
                    <th className="pb-3 pr-4">Customer</th>
                    <th className="pb-3 pr-4">Company</th>
                    <th className="pb-3 pr-4">Email</th>
                    <th className="pb-3 pr-4">Status</th>
                    <th className="pb-3 pr-4">AI Category</th>
                    <th className="pb-3">Created</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentLeadsQuery.data.results.map((lead) => (
                    <tr key={lead.id} className="hover:bg-slate-50">
                      <td className="py-3 pr-4 font-medium text-slate-900">
                        <Link to={`/leads/${lead.id}`} className="hover:text-emerald-600">
                          {lead.name}
                        </Link>
                      </td>
                      <td className="py-3 pr-4 text-slate-600">{lead.company || "—"}</td>
                      <td className="py-3 pr-4 text-slate-600">{lead.email}</td>
                      <td className="py-3 pr-4">
                        <StatusBadge status={lead.status} />
                      </td>
                      <td className="py-3 pr-4">
                        <CategoryBadge category={lead.ai_category} />
                      </td>
                      <td className="py-3 text-slate-500">
                        {new Date(lead.created_at).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
