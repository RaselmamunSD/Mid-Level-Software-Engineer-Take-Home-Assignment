import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Search, Eye, Pencil, Trash2, ChevronLeft, ChevronRight } from "lucide-react";
import { leadsApi } from "../api/endpoints";
import { getApiErrorMessage } from "../api/client";
import { CategoryBadge, StatusBadge } from "../components/Badges";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { EmptyState, ErrorBanner, LoadingSkeleton } from "../components/States";
import { useToast } from "../context/ToastContext";
import type { Lead } from "../types";

export function LeadsPage() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [ordering, setOrdering] = useState("-created_at");
  const [page, setPage] = useState(1);
  const [leadToDelete, setLeadToDelete] = useState<Lead | null>(null);

  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const leadsQuery = useQuery({
    queryKey: ["leads", { search, statusFilter, categoryFilter, ordering, page }],
    queryFn: () =>
      leadsApi.list({
        page,
        page_size: 10,
        search: search.trim() || undefined,
        status: statusFilter || undefined,
        ai_category: categoryFilter || undefined,
        ordering,
      }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => leadsApi.remove(id),
    onSuccess: () => {
      showToast("Lead deleted successfully.", "success");
      setLeadToDelete(null);
      queryClient.invalidateQueries({ queryKey: ["leads"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
    },
    onError: (err) => {
      showToast(getApiErrorMessage(err, "Failed to delete lead."), "error");
    },
  });

  const totalCount = leadsQuery.data?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / 10));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Lead Management</h2>
          <p className="text-sm text-slate-500">
            Search, filter, sort, and manage incoming leads.
          </p>
        </div>
        <Link
          to="/leads/new"
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 self-start"
        >
          <Plus className="h-4 w-4" />
          Add Lead
        </Link>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search name, email, company..."
            className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by status"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
        >
          <option value="">All Statuses</option>
          <option value="New">New</option>
          <option value="Contacted">Contacted</option>
          <option value="Qualified">Qualified</option>
          <option value="Closed">Closed</option>
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(1);
          }}
          aria-label="Filter by AI category"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
        >
          <option value="">All AI Categories</option>
          <option value="Hot">Hot</option>
          <option value="Warm">Warm</option>
          <option value="Cold">Cold</option>
        </select>

        <select
          value={ordering}
          onChange={(e) => {
            setOrdering(e.target.value);
            setPage(1);
          }}
          aria-label="Sort leads"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
        >
          <option value="-created_at">Newest First</option>
          <option value="created_at">Oldest First</option>
          <option value="name">Name (A-Z)</option>
          <option value="-latest_score">Highest AI Score</option>
        </select>
      </div>

      {/* Table */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs">
        <div className="p-5">
          {leadsQuery.isLoading ? (
            <LoadingSkeleton rows={6} />
          ) : leadsQuery.isError ? (
            <ErrorBanner
              message={getApiErrorMessage(leadsQuery.error, "Failed to load leads.")}
              onRetry={() => leadsQuery.refetch()}
            />
          ) : !leadsQuery.data?.results.length ? (
            <EmptyState
              title="No matching leads found"
              description="Try adjusting your search or filter criteria, or create a new lead."
              action={
                <Link
                  to="/leads/new"
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
                >
                  <Plus className="h-4 w-4" />
                  Add Lead
                </Link>
              }
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-medium uppercase text-slate-500">
                      <th className="pb-3 pr-4">Name</th>
                      <th className="pb-3 pr-4">Company</th>
                      <th className="pb-3 pr-4">Status</th>
                      <th className="pb-3 pr-4">AI Category</th>
                      <th className="pb-3 pr-4">AI Score</th>
                      <th className="pb-3 pr-4">Created</th>
                      <th className="pb-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {leadsQuery.data.results.map((lead) => (
                      <tr key={lead.id} className="hover:bg-slate-50">
                        <td className="py-3.5 pr-4">
                          <Link
                            to={`/leads/${lead.id}`}
                            className="font-medium text-slate-900 hover:text-emerald-600"
                          >
                            {lead.name}
                          </Link>
                          <p className="text-xs text-slate-500">{lead.email}</p>
                        </td>
                        <td className="py-3.5 pr-4 text-slate-600">{lead.company || "—"}</td>
                        <td className="py-3.5 pr-4">
                          <StatusBadge status={lead.status} />
                        </td>
                        <td className="py-3.5 pr-4">
                          <CategoryBadge category={lead.ai_category} />
                        </td>
                        <td className="py-3.5 pr-4 font-medium text-slate-700">
                          {lead.ai_score !== null ? `${lead.ai_score}/100` : "—"}
                        </td>
                        <td className="py-3.5 pr-4 text-slate-500">
                          {new Date(lead.created_at).toLocaleDateString()}
                        </td>
                        <td className="py-3.5 text-right">
                          <div className="inline-flex items-center gap-1">
                            <Link
                              to={`/leads/${lead.id}`}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                              title="View details"
                            >
                              <Eye className="h-4 w-4" />
                            </Link>
                            <Link
                              to={`/leads/${lead.id}/edit`}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-emerald-700"
                              title="Edit lead"
                            >
                              <Pencil className="h-4 w-4" />
                            </Link>
                            <button
                              type="button"
                              onClick={() => setLeadToDelete(lead)}
                              className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-50 hover:text-rose-700"
                              title="Delete lead"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-4 text-sm text-slate-600">
                <span>
                  Showing page {page} of {totalPages} ({totalCount} leads)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" /> Previous
                  </button>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium hover:bg-slate-50 disabled:opacity-40"
                  >
                    Next <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(leadToDelete)}
        title="Delete Lead"
        description={`Are you sure you want to delete "${leadToDelete?.name}"? This action cannot be undone.`}
        isLoading={deleteMutation.isPending}
        onCancel={() => setLeadToDelete(null)}
        onConfirm={() => {
          if (leadToDelete) {
            deleteMutation.mutate(leadToDelete.id);
          }
        }}
      />
    </div>
  );
}
