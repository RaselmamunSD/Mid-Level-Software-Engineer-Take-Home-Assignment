export type LeadStatus = "New" | "Contacted" | "Qualified" | "Closed";
export type AICategory = "Hot" | "Warm" | "Cold";

export interface User {
  id: number;
  email: string;
  full_name: string;
  is_active: boolean;
  is_staff: boolean;
  created_at: string;
}

export interface Lead {
  id: number;
  name: string;
  email: string;
  phone: string;
  company: string;
  message: string;
  status: LeadStatus;
  ai_category: AICategory | null;
  ai_score: number | null;
  ai_summary: string | null;
  recommended_next_action: string | null;
  last_analyzed_at: string | null;
  created_by: number | null;
  created_by_email?: string;
  created_at: string;
  updated_at: string;
  ai_warning?: string | null;
}

export interface LeadPayload {
  name: string;
  email: string;
  phone?: string;
  company?: string;
  message: string;
  status?: LeadStatus;
  analyze_with_ai?: boolean;
}

export interface LeadAnalysis {
  id: number;
  lead: number;
  lead_name: string;
  lead_email: string;
  lead_company: string;
  category: AICategory;
  score: number;
  summary: string;
  recommended_action: string;
  reasoning: string;
  provider: string;
  model_name: string;
  created_at: string;
}

export interface NotificationRecord {
  id: number;
  lead: number;
  lead_name: string;
  lead_email: string;
  notification_type: string;
  recipient: string;
  status: "pending" | "sent" | "failed";
  provider_message_id: string;
  error_message: string;
  created_at: string;
}

export interface DashboardStats {
  total_leads: number;
  new_leads: number;
  contacted_leads: number;
  qualified_leads: number;
  closed_leads: number;
  hot_leads: number;
  warm_leads: number;
  cold_leads: number;
}

export interface DashboardCharts {
  by_status: { status: LeadStatus; count: number }[];
  by_category: { category: AICategory; count: number }[];
  creation_trends: { date: string; count: number }[];
}

export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}
