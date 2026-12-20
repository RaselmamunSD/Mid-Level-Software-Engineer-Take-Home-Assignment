import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Building2,
  Mail,
  Phone,
  Pencil,
  Trash2,
  Sparkles,
  RefreshCw,
  Clock,
} from "lucide-react";
import { leadsApi } from "../api/endpoints";
import { getApiErrorMessage } from "../api/client";
import { CategoryBadge, StatusBadge } from "../components/Badges";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { ErrorBanner, LoadingSkeleton } from "../components/States";
import { useToast } from "../context/ToastContext";
import type { LeadStatus } from "../types";

const STATUSES: LeadStatus[] = ["New", "Contacted", "Qualified", "Closed"];

export function LeadDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const leadQuery = useQuery({
    queryKey: ["lead", id],
    queryFn: () => leadsApi.get(id!),
    enabled: Boolean(id),
  });

  const historyQuery = useQuery({
    queryKey: ["lead", id, "analysis"],
    queryFn: () => leadsApi.analysisHistory(id!),
    enabled: Boolean(id),
  });

  const statusMutation = useMutation({
    mutationFn: (status: LeadStatus) => leadsApi.update(id!, { status }),
    onSuccess: (updated) => {
      showToast(
        updated.status === "Qualified"
          ? "Lead marked Qualified. Sales notification triggered."
          : `Status updated to ${updated.status}.`,
        "success"
      );
      queryClient.invalidateQueries({ queryKey: ["lead", id] });
      queryClient.invalidateQueries({ queryKey: ["leads"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
    },
    onError: (err) => {
      showToast(getApiErrorMessage(err, "Failed to update lead status."), "error");
    },
  });

  const analyzeMutation = useMutation({
    mutationFn: (force: boolean) => leadsApi.analyze(id!, force),
    onSuccess: (result) => {
      showToast(
        result.reused_cached
          ? "Returned recent cached AI analysis."
          : "AI analysis completed and saved.",
        "success"
      );
      queryClient.invalidateQueries({ queryKey: ["lead", id] });
      queryClient.invalidateQueries({ queryKey: ["lead", id, "analysis"] });
      queryClient.invalidateQueries({ queryKey: ["leads"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["ai-analyses"] });
    },
    onError: (err) => {
      showToast(getApiErrorMessage(err, "AI analysis failed."), "error");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => leadsApi.remove(id!),
    onSuccess: () => {
      showToast("Lead deleted.", "success");
      queryClient.invalidateQueries({ queryKey: ["leads"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      navigate("/leads");
    },
    onError: (err) => {
      showToast(getApiErrorMessage(err, "Failed to delete lead."), "error");
    },
  });

  if (leadQuery.isLoading) {
    return <LoadingSkeleton rows={6} />;
  }

  if (leadQuery.isError || !leadQuery.data) {
    return (
      <div className="space-y-4">
        <Link to="/leads" className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900">
          <ArrowLeft className="h-4 w-4" /> Back to Leads
        </Link>
        <ErrorBanner
          message={getApiErrorMessage(leadQuery.error, "Unable to load lead details.")}
          onRetry={() => leadQuery.refetch()}
        />
      </div>
    );
  }

  const lead = leadQuery.data;
  const history = historyQuery.data?.history ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <Link
            to="/leads"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 mb-2"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Leads
          </Link>
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="text-2xl font-bold text-slate-900">{lead.name}</h2>
            <StatusBadge status={lead.status} />
            <CategoryBadge category={lead.ai_category} />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to={`/leads/${lead.id}/edit`}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <Pencil className="h-4 w-4" /> Edit
          </Link>
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2 text-sm font-medium text-rose-700 hover:bg-rose-100"
          >
            <Trash2 className="h-4 w-4" /> Delete
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Lead Info */}
        <div className="lg:col-span-2 space-y-6">
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
            <h3 className="text-sm font-semibold text-slate-900">Contact & Inquiry Details</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
              <div className="flex items-center gap-2.5 text-slate-700">
                <Mail className="h-4 w-4 text-slate-400" />
                <span>{lead.email}</span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-700">
                <Phone className="h-4 w-4 text-slate-400" />
                <span>{lead.phone || "No phone provided"}</span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-700">
                <Building2 className="h-4 w-4 text-slate-400" />
                <span>{lead.company || "No company provided"}</span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-500">
                <Clock className="h-4 w-4 text-slate-400" />
                <span>Created {new Date(lead.created_at).toLocaleString()}</span>
              </div>
            </div>

            <div className="border-t border-slate-100 pt-4">
              <p className="text-xs font-medium uppercase text-slate-500 mb-2">Customer Message</p>
              <p className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed bg-slate-50 rounded-lg p-4 border border-slate-100">
                {lead.message}
              </p>
            </div>

            <div className="border-t border-slate-100 pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium uppercase text-slate-500">Pipeline Status</p>
                <p className="text-xs text-slate-500">
                  Changing status to Qualified automatically notifies the sales team via Resend.
                </p>
              </div>
              <select
                value={lead.status}
                disabled={statusMutation.isPending}
                onChange={(e) => statusMutation.mutate(e.target.value as LeadStatus)}
                aria-label="Update lead status"
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-900 focus:border-emerald-500 focus:outline-none"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Analysis History */}
          <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
            <h3 className="text-sm font-semibold text-slate-900 mb-4">AI Analysis History</h3>
            {historyQuery.isLoading ? (
              <LoadingSkeleton rows={2} />
            ) : !history.length ? (
              <p className="text-sm text-slate-500">
                No AI analysis has been run for this lead yet.
              </p>
            ) : (
              <div className="space-y-4">
                {history.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-lg border border-slate-200 bg-slate-50/70 p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <CategoryBadge category={item.category} />
                        <span className="text-xs font-semibold text-slate-700">
                          Score: {item.score}/100
                        </span>
                      </div>
                      <span className="text-xs text-slate-500">
                        {new Date(item.created_at).toLocaleString()} ({item.model_name || item.provider})
                      </span>
                    </div>
                    <p className="text-sm text-slate-800">{item.summary}</p>
                    <p className="text-xs text-emerald-700 font-medium">
                      Next Action: {item.recommended_action}
                    </p>
                    <p className="text-xs text-slate-600">Reasoning: {item.reasoning}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* AI Qualification Card */}
        <div className="space-y-4">
          <div className="rounded-xl border border-emerald-200 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-emerald-600" />
                <h3 className="text-sm font-semibold text-slate-900">Gemini AI Qualification</h3>
              </div>
              {lead.ai_score !== null && (
                <span className="text-lg font-bold text-emerald-700">{lead.ai_score}/100</span>
              )}
            </div>

            {lead.ai_category ? (
              <div className="space-y-3 text-sm">
                <div>
                  <span className="text-xs font-medium text-slate-500">Category</span>
                  <div className="mt-1">
                    <CategoryBadge category={lead.ai_category} />
                  </div>
                </div>
                <div>
                  <span className="text-xs font-medium text-slate-500">Summary</span>
                  <p className="mt-1 text-slate-700">{lead.ai_summary}</p>
                </div>
                <div>
                  <span className="text-xs font-medium text-slate-500">Recommended Next Action</span>
                  <p className="mt-1 text-emerald-800 font-medium bg-emerald-50 rounded-lg p-3 border border-emerald-100">
                    {lead.recommended_next_action}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-500">
                Run Gemini AI analysis to score purchase intent and generate a recommended next action.
              </p>
            )}

            <button
              type="button"
              disabled={analyzeMutation.isPending}
              onClick={() => analyzeMutation.mutate(Boolean(lead.ai_category))}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${analyzeMutation.isPending ? "animate-spin" : ""}`} />
              {analyzeMutation.isPending
                ? "Analyzing..."
                : lead.ai_category
                ? "Re-analyze with AI"
                : "Analyze with AI"}
            </button>
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Delete Lead"
        description={`Are you sure you want to delete "${lead.name}"? All associated AI analyses and notification records will be removed.`}
        isLoading={deleteMutation.isPending}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => deleteMutation.mutate()}
      />
    </div>
  );
}
