import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Sparkles, Search, ChevronLeft, ChevronRight } from "lucide-react";
import { aiAnalysisApi } from "../api/endpoints";
import { getApiErrorMessage } from "../api/client";
import { CategoryBadge } from "../components/Badges";
import { EmptyState, ErrorBanner, LoadingSkeleton } from "../components/States";

export function AIAnalysisPage() {
  const [category, setCategory] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const analysesQuery = useQuery({
    queryKey: ["ai-analyses", { category, search, page }],
    queryFn: () =>
      aiAnalysisApi.list({
        page,
        category: category || undefined,
        search: search.trim() || undefined,
      }),
  });

  const totalCount = analysesQuery.data?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / 10));

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2">
          <Sparkles className="h-6 w-6 text-emerald-600" />
          <h2 className="text-2xl font-bold text-slate-900">AI Analysis</h2>
        </div>
        <p className="text-sm text-slate-500">
          Historical Gemini AI qualification evaluations, scores, and recommended next actions.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
        <div className="relative">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search lead name, email, or summary..."
            className="w-full rounded-lg border border-slate-300 pl-9 pr-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
          />
        </div>
        <select
          value={category}
          onChange={(e) => {
            setCategory(e.target.value);
            setPage(1);
          }}
          aria-label="Filter analyses by category"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none"
        >
          <option value="">All Categories</option>
          <option value="Hot">Hot</option>
          <option value="Warm">Warm</option>
          <option value="Cold">Cold</option>
        </select>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        {analysesQuery.isLoading ? (
          <LoadingSkeleton rows={5} />
        ) : analysesQuery.isError ? (
          <ErrorBanner
            message={getApiErrorMessage(analysesQuery.error, "Failed to load AI analyses.")}
            onRetry={() => analysesQuery.refetch()}
          />
        ) : !analysesQuery.data?.results.length ? (
          <EmptyState
            title="No AI analyses recorded yet"
            description="Open any lead and click 'Analyze with AI' to generate structured qualification insights."
            action={
              <Link
                to="/leads"
                className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700"
              >
                Browse Leads
              </Link>
            }
          />
        ) : (
          <>
            <div className="space-y-4">
              {analysesQuery.data.results.map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-slate-200 p-4 hover:border-emerald-200 transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <Link
                        to={`/leads/${item.lead}`}
                        className="text-sm font-semibold text-slate-900 hover:text-emerald-600"
                      >
                        {item.lead_name}
                      </Link>
                      <span className="text-xs text-slate-500">
                        {item.lead_company || item.lead_email}
                      </span>
                      <CategoryBadge category={item.category} />
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                        Score: {item.score}/100
                      </span>
                    </div>
                    <span className="text-xs text-slate-500">
                      {new Date(item.created_at).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700">{item.summary}</p>
                  <p className="mt-2 text-xs font-medium text-emerald-700">
                    Recommended Action: {item.recommended_action}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">Reasoning: {item.reasoning}</p>
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-200 pt-4 text-sm text-slate-600">
              <span>
                Page {page} of {totalPages} ({totalCount} records)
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
  );
}
