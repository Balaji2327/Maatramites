import { createSessionReader } from "./sessionExpiry";
import axios, { AxiosInstance, AxiosError, InternalAxiosRequestConfig } from "axios";

const rawApiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";
const API_BASE_URL = rawApiUrl.replace(/\/+$/, "").replace(/\/api$/, "");

export function postMediaUrl(value = ""): string {
  const key = value.match(/(?:^|\/admin\/media\/)(posts\/.+)$/)?.[1];
  return key ? `${API_BASE_URL}/admin/media/${key}` : value;
}

export function eventBannerUrl(value = ""): string {
  const key = value.match(/(?:^\/?|\/admin\/media\/|\.amazonaws\.com\/)(events\/[^?#]+)(?:[?#].*)?$/i)?.[1];
  return key ? `${API_BASE_URL}/admin/media/${key}` : value;
}

export function applicationDocumentUrl(value: string): string {
  const trimmed = String(value || "").trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("data:")) return trimmed;
  const key = trimmed.match(/(?:^\/?|\/admin\/media\/|\.amazonaws\.com\/)((?:applications|admission_documents|physical_verification)\/[^?#]+)(?:[?#].*)?$/i)?.[1];
  return key ? `${API_BASE_URL}/admin/media/${key}` : trimmed;
}

export function getPhysicalPhotoUrl(value: string = ""): string {
  const key = value.match(/(?:^|\/admin\/media\/|\.amazonaws\.com\/)(physical_verification\/[\w.-]+)$/)?.[1];
  return key ? `${API_BASE_URL}/admin/media/${key}` : value;
}

export const getAuthToken = createSessionReader("maatram_student_token", "/login", clearAuthToken);

export function setAuthToken(token: string) {
  if (typeof window !== "undefined") {
    localStorage.setItem("maatram_student_token", token);
    getAuthToken();
  }
}

export function clearAuthToken() {
  if (typeof window !== "undefined") {
    localStorage.removeItem("maatram_student_token");
    localStorage.removeItem("maatram_student_user");
    localStorage.removeItem("maatram_active_role");
    localStorage.removeItem("maatram_volunteer_student");
    localStorage.removeItem("maatram_volunteer_alumni");
    Object.keys(localStorage).forEach((key) => {
      if (key.startsWith("maatram_volunteer_")) {
        localStorage.removeItem(key);
      }
    });
  }
}

export function saveUser(user: any) {
  if (typeof window !== "undefined") {
    localStorage.setItem("maatram_student_user", JSON.stringify(user));
  }
}

export function getStoredUser(): any | null {
  if (typeof window === "undefined") return null;
  const user = localStorage.getItem("maatram_student_user");
  try {
    return user ? JSON.parse(user) : null;
  } catch {
    return null;
  }
}

export function getActiveRole(): "student" | "alumni" {
  if (typeof window === "undefined") return "student";
  const role = localStorage.getItem("maatram_active_role");
  return role === "alumni" ? "alumni" : "student";
}

export function setActiveRole(role: "student" | "alumni") {
  if (typeof window !== "undefined") {
    localStorage.setItem("maatram_active_role", role);
  }
}

export function getMediaUrl(s3KeyOrUrl: string): string {
  if (!s3KeyOrUrl) return "";
  if (s3KeyOrUrl.startsWith("http://") || s3KeyOrUrl.startsWith("https://") || s3KeyOrUrl.startsWith("data:")) {
    return s3KeyOrUrl;
  }
  const cleanKey = s3KeyOrUrl.startsWith("/") ? s3KeyOrUrl.slice(1) : s3KeyOrUrl;
  return `${API_BASE_URL}/admin/media/${cleanKey}`;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  session?: any;
  user?: any;
  [key: string]: any;
}

export const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: {
    "Content-Type": "application/json",
  },
});

apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = getAuthToken();
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error: AxiosError) => {
    return Promise.reject(error);
  }
);

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<any>) => {
    if (error.response?.status === 401) {
      console.warn("Unauthorized API call. Session may have expired.");
    }
    return Promise.reject(error);
  }
);

async function callApi<T = any>(
  requestFn: () => Promise<{ data: any }>
): Promise<ApiResponse<T>> {
  try {
    const response = await requestFn();
    return response.data as ApiResponse<T>;
  } catch (error: any) {
    if (axios.isAxiosError(error) && error.response) {
      return {
        success: false,
        message: error.response.data?.message || "Request failed",
        error: error.response.data?.error,
        status: error.response.status,
      };
    }
    return {
      success: false,
      message: error.message || "Network error. Please check your connection.",
    };
  }
}

// Student & Alumni API service definitions
export const studentApi = {
  portalLogin: (credentials: { email: string; password: string; otp?: string }) =>
    callApi(() => apiClient.post("/auth/portal-login", credentials)),

  // Auth
  login: (credentials: { email?: string; phone?: string; password?: string; rollNumber?: string; otp?: string }) =>
    callApi(() => apiClient.post("/auth/member-login", credentials)),

  sendOtp: (payload: { phone?: string; email?: string; channel?: string; type?: string }) =>
    callApi(() => apiClient.post("/auth/send-otp", payload)),

  verifyOtp: (payload: { phone?: string; email?: string; token: string; type?: string }) =>
    callApi(() => apiClient.post("/auth/verify-otp", payload)),

  uploadMarksheet: (semester: number, exam: string, file: string) => callApi(() => apiClient.post("/auth/scholar-marksheet", { semester, exam, file })),
  getScholarProfile: () => callApi(() => apiClient.get("/auth/scholar-profile")),
  memberSession: () => callApi(() => apiClient.get("/auth/member-session")),

  getMe: () => callApi(() => apiClient.get("/auth/me")),

  changePassword: (payload: { email: string; currentPassword?: string; newPassword: string }) =>
    callApi(() => apiClient.post("/auth/change-password", payload)),

  changeEmail: (payload: { currentEmail: string; newEmail: string }) =>
    callApi(() => apiClient.post("/auth/change-email", payload)),

  get2FASetup: (email: string) =>
    callApi(() => apiClient.get(`/auth/setup-2fa?email=${encodeURIComponent(email)}`)),

  toggle2FA: (payload: { email: string; enable: boolean; verificationCode?: string }) =>
    callApi(() => apiClient.post("/auth/toggle-2fa", payload)),

  forgotPasswordSendOtp: (payload: { email: string }) =>
    callApi(() => apiClient.post("/auth/forgot-password/send-otp", payload)),

  forgotPasswordReset: (payload: { email: string; otp: string; newPassword: string; confirmPassword?: string }) =>
    callApi(() => apiClient.post("/auth/forgot-password/reset", payload)),

  // Events (read from shared backend)
  getEvents: () => callApi(() => apiClient.get("/admin/events")),

  // Posts (read from shared backend)
  getPosts: () => callApi(() => apiClient.get("/admin/posts")),

  // Volunteer verification tasks for applicants
  getAssignedApplicants: () => callApi(() => apiClient.get("/admin/applications")),

  submitPanelistSuggestion: (id: string, suggestion: string) =>
    callApi(() =>
      apiClient.patch(`/admin/applications/${encodeURIComponent(id)}/panel-suggestion`, { suggestion })
    ),

  updateVolunteerSuggestion: (
    id: string,
    suggestion: string,
    volunteerName: string,
    options?: {
      phase?: "tele" | "physical";
      volunteer_email?: string;
      volunteer_phone?: string;
      volunteer_role?: string;
      volunteer_affiliation?: string;
      student_description?: string;
      physical_student_description?: string;
      photos?: {
        front_view_home?: string;
        inside_home?: string;
        furniture?: string;
        with_student?: string;
        backward?: string;
      };
      front_view_home?: string;
      inside_home?: string;
      furniture?: string;
      with_student?: string;
      backward?: string;
    }
  ) =>
    callApi(() =>
      apiClient.patch(`/admin/applications/${id}/volunteer-suggestion`, {
        suggestion,
        volunteer_suggestion: suggestion,
        volunteer_name: volunteerName,
        volunteerName,
        phase: options?.phase || "tele",
        volunteer_email: options?.volunteer_email,
        volunteer_phone: options?.volunteer_phone,
        volunteer_role: options?.volunteer_role,
        volunteer_affiliation: options?.volunteer_affiliation,
        student_description: options?.student_description || options?.physical_student_description,
        physical_student_description: options?.student_description || options?.physical_student_description,
        photos: options?.photos ?? {
          front_view_home: options?.front_view_home, inside_home: options?.inside_home,
          furniture: options?.furniture, with_student: options?.with_student, backward: options?.backward,
        },
      }, options?.phase === "physical" ? { timeout: 120000 } : undefined)
    ),

  // Alumni Directory
  getAlumni: () => callApi(() => apiClient.get("/admin/alumni")),

  // Students Directory
  getStudents: () => callApi(() => apiClient.get("/admin/students")),

  // Volunteer Management
  registerVolunteer: (payload: any) => callApi(() => apiClient.post("/admin/volunteers/register", payload)),

  updateVolunteerAvailability: (payload: {
    email: string;
    name?: string;
    role?: string;
    available_for_physical: boolean;
    base_district: string;
    covered_locations: string;
    pincode?: string;
    available_days: string;
    available_time_slot: string;
  }) => callApi(() => apiClient.patch("/admin/volunteers/availability", payload)),

  checkVolunteerStatus: (email: string) =>
    callApi(() => apiClient.get(`/admin/volunteers/status/${encodeURIComponent(email)}`)),

  getVolunteerRequests: (email: string) =>
    callApi(() => apiClient.get(`/admin/volunteers/requests/${encodeURIComponent(email)}`)),

  respondToVolunteerRequest: (
    requestId: string | number,
    payload: { email: string; name?: string; role?: string; action: "accept" | "decline" }
  ) => callApi(() => apiClient.post(`/admin/volunteers/requests/${requestId}/respond`, payload)),

  getVolunteersList: () => callApi(() => apiClient.get("/admin/volunteers/list")),

  // Volunteer Event Response (First-Come, First-Served Accept / Reject)
  respondToEvent: (
    eventId: string,
    payload: {
      email: string;
      name?: string;
      role?: string;
      college?: string;
      year_of_study?: string;
      action: "accept" | "reject";
    }
  ) => callApi(() => apiClient.post(`/admin/events/${eventId}/respond`, payload)),

  // Fetch Assigned Applicants for a Volunteer for a Specific Event
  getEventAssignments: (eventId: string, email: string) =>
    callApi(() => apiClient.get(`/admin/events/${eventId}/assignments?email=${encodeURIComponent(email)}`)),

  // Student Academic Records Management
  getAcademicRecords: (email: string) =>
    callApi(() => apiClient.get("/auth/scholar-academics")),

  saveAcademicRecords: (email: string, payload: { records: any[]; cgpa?: string }) =>
    callApi(() => apiClient.post("/auth/scholar-academics", payload)),

  // Alumni Anchor & College Mentorship
  registerAsAnchor: (payload: {
    alumni_name: string;
    alumni_email?: string;
    alumni_phone?: string;
    alumni_batch?: string;
    alumni_company?: string;
    preferred_college?: string;
    motivation?: string;
  }) => callApi(() => apiClient.post("/admin/anchors/register", payload)),

  getMyAnchorWorkspace: () => callApi(() => apiClient.get("/admin/anchors/me")),

  createAnchorGroup: (payload: { group_name: string; students: any[] }) =>
    callApi(() => apiClient.post("/admin/anchors/groups", payload)),

  generateAnchorMeetLink: (payload: {
    group_id?: string;
    title?: string;
    start_at?: string;
    end_at?: string;
  }) => callApi(() => apiClient.post("/admin/anchors/meets/generate-link", payload)),

  createAnchorMeet: (payload: {
    group_id: string;
    title: string;
    meet_month?: string;
    start_at: string;
    end_at: string;
    meet_link?: string;
  }) => callApi(() => apiClient.post("/admin/anchors/meets", payload)),

  submitAnchorMeetDiscussion: (meetId: string, discussion_notes: string) =>
    callApi(() =>
      apiClient.patch(`/admin/anchors/meets/${encodeURIComponent(meetId)}/discussion`, { discussion_notes })
    ),

  getStudentAnchorMeets: () => callApi(() => apiClient.get("/admin/anchors/student-meets")),
};

export const getAcademicRecords = (email: string) =>
  callApi(() => apiClient.get("/auth/scholar-academics"));

export const saveAcademicRecords = (email: string, payload: { records: any[]; cgpa?: string }) =>
  callApi(() => apiClient.post("/auth/scholar-academics", payload));

export default studentApi;

