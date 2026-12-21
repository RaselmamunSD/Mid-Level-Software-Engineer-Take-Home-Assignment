import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { leadsApi } from "../api/endpoints";
import { getApiErrorMessage } from "../api/client";
import { LeadForm } from "../components/LeadForm";
import { ErrorBanner, LoadingSkeleton } from "../components/States";
import { useToast } from "../context/ToastContext";
import type { LeadPayload } from "../types";

export function EditLeadPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const leadQuery = useQuery({
    queryKey: ["lead", id],
    queryFn: () => leadsApi.get(id!),
    enabled: Boolean(id),
  });

  const updateMutation = useMutation({
    mutationFn: (payload: LeadPayload) => leadsApi.update(id!, payload),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["lead", id] });
      queryClient.invalidateQueries({ queryKey: ["leads"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["notifications"] });
      showToast("Lead updated successfully!", "success");
      navigate(`/leads/${updated.id}`);
    },
    onError: (err) => {
      showToast(getApiErrorMessage(err, "Failed to update lead."), "error");
    },
  });

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <Link
          to={`/leads/${id}`}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 mb-2"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Lead Details
        </Link>
        <h2 className="text-2xl font-bold text-slate-900">Edit Lead</h2>
        <p className="text-sm text-slate-500">Update customer information or pipeline status.</p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        {leadQuery.isLoading ? (
          <LoadingSkeleton rows={5} />
        ) : leadQuery.isError || !leadQuery.data ? (
          <ErrorBanner
            message={getApiErrorMessage(leadQuery.error, "Failed to load lead.")}
            onRetry={() => leadQuery.refetch()}
          />
        ) : (
          <LeadForm
            isEdit
            isSubmitting={updateMutation.isPending}
            defaultValues={{
              name: leadQuery.data.name,
              email: leadQuery.data.email,
              phone: leadQuery.data.phone || "",
              company: leadQuery.data.company || "",
              message: leadQuery.data.message,
              status: leadQuery.data.status,
            }}
            onSubmit={(payload) => updateMutation.mutateAsync(payload).then(() => undefined)}
            onCancel={() => navigate(`/leads/${id}`)}
          />
        )}
      </div>
    </div>
  );
}
