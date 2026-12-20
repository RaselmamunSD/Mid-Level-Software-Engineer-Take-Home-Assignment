import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft } from "lucide-react";
import { leadsApi } from "../api/endpoints";
import { getApiErrorMessage } from "../api/client";
import { LeadForm } from "../components/LeadForm";
import { useToast } from "../context/ToastContext";
import type { LeadPayload } from "../types";

export function AddLeadPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const createMutation = useMutation({
    mutationFn: (payload: LeadPayload) => leadsApi.create(payload),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ["leads"] });
      queryClient.invalidateQueries({ queryKey: ["dashboard"] });
      if (created.ai_warning) {
        showToast(`Lead created, but AI analysis was skipped: ${created.ai_warning}`, "info");
      } else {
        showToast("Lead created successfully!", "success");
      }
      navigate(`/leads/${created.id}`);
    },
    onError: (err) => {
      showToast(getApiErrorMessage(err, "Failed to create lead."), "error");
    },
  });

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <Link
          to="/leads"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 mb-2"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Leads
        </Link>
        <h2 className="text-2xl font-bold text-slate-900">Add New Lead</h2>
        <p className="text-sm text-slate-500">
          Capture a new prospect and optionally run immediate Gemini AI qualification.
        </p>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <LeadForm
          isSubmitting={createMutation.isPending}
          onSubmit={(payload) => createMutation.mutateAsync(payload).then(() => undefined)}
          onCancel={() => navigate("/leads")}
        />
      </div>
    </div>
  );
}
