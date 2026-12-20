import { apiClient } from "./client";
import type {
  DashboardCharts,
  DashboardStats,
  Lead,
  LeadAnalysis,
  LeadPayload,
  NotificationRecord,
  PaginatedResponse,
  User,
} from "../types";

export interface LeadQueryParams {
  page?: number;
  page_size?: number;
  search?: string;
  status?: string;
  ai_category?: string;
  ordering?: string;
}

export const authApi = {
  login: async (email: string, password: string) => {
    const { data } = await apiClient.post<{ access: string; refresh: string; user: User }>("/auth/login/", {
      email,
      password,
    });
    return data;
  },
  register: async (email: string, password: string, full_name: string) => {
    const { data } = await apiClient.post<User>("/auth/register/", { email, password, full_name });
    return data;
  },
  logout: async (refresh: string) => {
    await apiClient.post("/auth/logout/", { refresh });
  },
  me: async () => {
    const { data } = await apiClient.get<User>("/auth/me/");
    return data;
  },
  updateMe: async (full_name: string) => {
    const { data } = await apiClient.patch<User>("/auth/me/", { full_name });
    return data;
  },
  requestPasswordReset: async (email: string) => {
    const { data } = await apiClient.post<{ detail: string; dev_reset_url?: string }>(
      "/auth/password-reset/",
      { email }
    );
    return data;
  },
  confirmPasswordReset: async (uid: string, token: string, new_password: string) => {
    const { data } = await apiClient.post<{ detail: string }>("/auth/password-reset/confirm/", {
      uid,
      token,
      new_password,
    });
    return data;
  },
};

export const leadsApi = {
  list: async (params: LeadQueryParams = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, value]) => value !== undefined && value !== "")
    );
    const { data } = await apiClient.get<PaginatedResponse<Lead>>("/leads/", { params: cleanParams });
    return data;
  },
  get: async (id: number | string) => {
    const { data } = await apiClient.get<Lead>(`/leads/${id}/`);
    return data;
  },
  create: async (payload: LeadPayload) => {
    const { data } = await apiClient.post<Lead>("/leads/", payload);
    return data;
  },
  update: async (id: number | string, payload: Partial<LeadPayload>) => {
    const { data } = await apiClient.patch<Lead>(`/leads/${id}/`, payload);
    return data;
  },
  remove: async (id: number | string) => {
    await apiClient.delete(`/leads/${id}/`);
  },
  analyze: async (id: number | string, force = false) => {
    const { data } = await apiClient.post<{ reused_cached: boolean; analysis: LeadAnalysis }>(
      `/leads/${id}/analyze/`,
      { force }
    );
    return data;
  },
  analysisHistory: async (id: number | string) => {
    const { data } = await apiClient.get<{
      lead_id: number;
      latest: LeadAnalysis | null;
      history: LeadAnalysis[];
    }>(`/leads/${id}/analysis/`);
    return data;
  },
};

export const aiAnalysisApi = {
  list: async (params: { page?: number; category?: string; search?: string } = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, value]) => value !== undefined && value !== "")
    );
    const { data } = await apiClient.get<PaginatedResponse<LeadAnalysis>>("/ai-analyses/", {
      params: cleanParams,
    });
    return data;
  },
};

export const dashboardApi = {
  stats: async () => {
    const { data } = await apiClient.get<DashboardStats>("/dashboard/stats/");
    return data;
  },
  charts: async (days = 14) => {
    const { data } = await apiClient.get<DashboardCharts>("/dashboard/charts/", { params: { days } });
    return data;
  },
};

export const notificationsApi = {
  list: async (params: { page?: number; status?: string; search?: string } = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, value]) => value !== undefined && value !== "")
    );
    const { data } = await apiClient.get<PaginatedResponse<NotificationRecord>>("/notifications/", {
      params: cleanParams,
    });
    return data;
  },
};
