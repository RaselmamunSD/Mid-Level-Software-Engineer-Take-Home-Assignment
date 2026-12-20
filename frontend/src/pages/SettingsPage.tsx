import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { MailCheck, UserCheck } from "lucide-react";
import { authApi, notificationsApi } from "../api/endpoints";
import { getApiErrorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { EmptyState, ErrorBanner, LoadingSkeleton } from "../components/States";

export function SettingsPage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const [fullName, setFullName] = useState(user?.full_name || "");

  const updateProfileMutation = useMutation({
    mutationFn: () => authApi.updateMe(fullName.trim()),
    onSuccess: async () => {
      await refreshUser();
      showToast("Profile updated.", "success");
    },
    onError: (err) => {
      showToast(getApiErrorMessage(err, "Failed to update profile."), "error");
    },
  });

  const notificationsQuery = useQuery({
    queryKey: ["notifications"],
    queryFn: () => notificationsApi.list({ page: 1 }),
  });

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Settings</h2>
        <p className="text-sm text-slate-500">
          Manage your profile and monitor Resend email notification delivery logs.
        </p>
      </div>

      {/* Profile Settings */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs max-w-2xl">
        <div className="flex items-center gap-2 mb-4">
          <UserCheck className="h-5 w-5 text-emerald-600" />
          <h3 className="text-sm font-semibold text-slate-900">Account Profile</h3>
        </div>
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-500">Email Address</label>
            <input
              type="text"
              value={user?.email || ""}
              disabled
              className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-500"
            />
          </div>
          <div>
            <label htmlFor="profile-name" className="block text-xs font-medium text-slate-700">
              Full Name
            </label>
            <input
              id="profile-name"
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none"
            />
          </div>
          <button
            type="button"
            disabled={updateProfileMutation.isPending}
            onClick={() => updateProfileMutation.mutate()}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {updateProfileMutation.isPending ? "Saving..." : "Save Profile"}
          </button>
        </div>
      </div>

      {/* Notification Logs */}
      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex items-center gap-2 mb-4">
          <MailCheck className="h-5 w-5 text-emerald-600" />
          <h3 className="text-sm font-semibold text-slate-900">
            Resend Email Notification History
          </h3>
        </div>

        {notificationsQuery.isLoading ? (
          <LoadingSkeleton rows={4} />
        ) : notificationsQuery.isError ? (
          <ErrorBanner
            message={getApiErrorMessage(notificationsQuery.error, "Failed to load notifications.")}
            onRetry={() => notificationsQuery.refetch()}
          />
        ) : !notificationsQuery.data?.results.length ? (
          <EmptyState
            title="No notifications sent yet"
            description="When a lead's status changes to Qualified, an email notification attempt will be logged here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs font-medium uppercase text-slate-500">
                  <th className="pb-3 pr-4">Lead</th>
                  <th className="pb-3 pr-4">Recipient</th>
                  <th className="pb-3 pr-4">Status</th>
                  <th className="pb-3 pr-4">Provider ID / Error</th>
                  <th className="pb-3">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {notificationsQuery.data.results.map((notif) => (
                  <tr key={notif.id}>
                    <td className="py-3 pr-4 font-medium text-slate-900">
                      {notif.lead_name}
                      <p className="text-xs font-normal text-slate-500">{notif.lead_email}</p>
                    </td>
                    <td className="py-3 pr-4 text-slate-600">{notif.recipient}</td>
                    <td className="py-3 pr-4">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          notif.status === "sent"
                            ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                            : notif.status === "failed"
                            ? "border-rose-200 bg-rose-50 text-rose-700"
                            : "border-amber-200 bg-amber-50 text-amber-700"
                        }`}
                      >
                        {notif.status}
                      </span>
                    </td>
                    <td className="py-3 pr-4 text-xs text-slate-600">
                      {notif.provider_message_id || notif.error_message || "—"}
                    </td>
                    <td className="py-3 text-xs text-slate-500">
                      {new Date(notif.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
