import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import type { LeadPayload, LeadStatus } from "../types";

const LEAD_STATUSES: LeadStatus[] = ["New", "Contacted", "Qualified", "Closed"];

export const leadSchema = z.object({
  name: z.string().trim().min(2, "Full name must be at least 2 characters."),
  email: z.string().trim().email("Please enter a valid email address."),
  phone: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || /^[0-9+\-().\s]{7,25}$/.test(val),
      "Phone number must be 7-25 characters (digits, spaces, +, -, ())."
    )
    .optional()
    .default(""),
  company: z.string().trim().max(150, "Company name is too long.").optional().default(""),
  message: z.string().trim().min(5, "Message must be at least 5 characters."),
  status: z.enum(["New", "Contacted", "Qualified", "Closed"]).default("New"),
  analyze_with_ai: z.boolean().optional().default(false),
});

export type LeadFormValues = z.infer<typeof leadSchema>;

interface LeadFormProps {
  defaultValues?: Partial<LeadFormValues>;
  isEdit?: boolean;
  isSubmitting?: boolean;
  onSubmit: (data: LeadPayload) => Promise<void> | void;
  onCancel: () => void;
}

export function LeadForm({
  defaultValues,
  isEdit = false,
  isSubmitting = false,
  onSubmit,
  onCancel,
}: LeadFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LeadFormValues>({
    resolver: zodResolver(leadSchema),
    defaultValues: {
      name: "",
      email: "",
      phone: "",
      company: "",
      message: "",
      status: "New",
      analyze_with_ai: !isEdit,
      ...defaultValues,
    },
  });

  const handleFormSubmit = (values: LeadFormValues) => {
    const payload: LeadPayload = {
      name: values.name,
      email: values.email,
      phone: values.phone || "",
      company: values.company || "",
      message: values.message,
      status: values.status,
      ...(isEdit ? {} : { analyze_with_ai: values.analyze_with_ai }),
    };
    return onSubmit(payload);
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-5" noValidate>
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="lead-name" className="block text-sm font-medium text-slate-700">
            Full Name <span className="text-rose-500">*</span>
          </label>
          <input
            id="lead-name"
            type="text"
            {...register("name")}
            placeholder="Jane Doe"
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
          {errors.name && (
            <p className="mt-1 text-xs text-rose-600" role="alert">
              {errors.name.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="lead-email" className="block text-sm font-medium text-slate-700">
            Email Address <span className="text-rose-500">*</span>
          </label>
          <input
            id="lead-email"
            type="email"
            {...register("email")}
            placeholder="jane@acme.com"
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
          {errors.email && (
            <p className="mt-1 text-xs text-rose-600" role="alert">
              {errors.email.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="lead-phone" className="block text-sm font-medium text-slate-700">
            Phone Number
          </label>
          <input
            id="lead-phone"
            type="text"
            {...register("phone")}
            placeholder="+1 (555) 234-5678"
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
          {errors.phone && (
            <p className="mt-1 text-xs text-rose-600" role="alert">
              {errors.phone.message}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="lead-company" className="block text-sm font-medium text-slate-700">
            Company Name
          </label>
          <input
            id="lead-company"
            type="text"
            {...register("company")}
            placeholder="Acme Corp"
            className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
          />
          {errors.company && (
            <p className="mt-1 text-xs text-rose-600" role="alert">
              {errors.company.message}
            </p>
          )}
        </div>
      </div>

      <div>
        <label htmlFor="lead-status" className="block text-sm font-medium text-slate-700">
          Lead Status
        </label>
        <select
          id="lead-status"
          {...register("status")}
          className="mt-1.5 w-full sm:w-64 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
        >
          {LEAD_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="lead-message" className="block text-sm font-medium text-slate-700">
          Customer Message / Inquiry <span className="text-rose-500">*</span>
        </label>
        <textarea
          id="lead-message"
          rows={4}
          {...register("message")}
          placeholder="Describe the lead's requirements, budget, timeline, or inquiry..."
          className="mt-1.5 w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
        />
        {errors.message && (
          <p className="mt-1 text-xs text-rose-600" role="alert">
            {errors.message.message}
          </p>
        )}
      </div>

      {!isEdit && (
        <div className="flex items-center gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50/70 px-4 py-3">
          <input
            id="lead-analyze-ai"
            type="checkbox"
            {...register("analyze_with_ai")}
            className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
          />
          <label htmlFor="lead-analyze-ai" className="text-sm text-slate-700">
            Analyze this lead with Gemini AI immediately after creation
          </label>
        </div>
      )}

      <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-200">
        <button
          type="button"
          onClick={onCancel}
          className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={isSubmitting}
          className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          {isSubmitting ? "Saving..." : isEdit ? "Update Lead" : "Create Lead"}
        </button>
      </div>
    </form>
  );
}
