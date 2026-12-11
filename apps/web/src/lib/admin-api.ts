const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

type ErrorBody = {
  message?: string | string[];
};

async function parseError(res: Response) {
  try {
    const body = (await res.json()) as ErrorBody;
    if (Array.isArray(body.message)) return body.message.join(", ");
    if (typeof body.message === "string") return body.message;
  } catch {
    /* ignore */
  }
  return "Щось пішло не так";
}

export type AdminAuthUser = {
  email: string;
  role: "ADMIN";
};

export type AdminLoginResponse = {
  accessToken: string;
  user: AdminAuthUser;
};

export type AdminStats = {
  generatedAt: string;
  users: {
    total: number;
    last7d: number;
    last30d: number;
    emptyAccounts: number;
    active14d: number;
    inactive14d: number;
    neverLoggedIn: number;
  };
  weddings: {
    total: number;
    withPartner: number;
  };
  features: {
    guests: number;
    budget: number;
    tasks: number;
    vendors: number;
    dayPlan: number;
    seating: number;
    publishedWebsite: number;
    invitation: number;
    website: number;
  };
  engagement: {
    rsvpResponded: number;
    pushDevices: number;
  };
  funnel: {
    registered: number;
    withWedding: number;
    withGuests: number;
    withBudget: number;
    withWebsite: number;
    withPublished: number;
    ofRegistered: Record<string, number>;
    ofWeddings: Record<string, number>;
    stepConversion: {
      weddingToGuests: number;
      guestsToBudget: number;
      budgetToWebsite: number;
      websiteToPublished: number;
    };
  };
  dropoff: {
    guestsNoBudget: number;
    budgetNoWebsite: number;
    websiteNotPublished: number;
    dayPlanNoSeating: number;
    guestsNoSeating: number;
    tasksNoBudget: number;
    guestsNoDayPlan: number;
  };
  /** «Як ви дізналися про нас?»; source null — без відповіді. */
  referralSources: { source: string | null; count: number }[];
};

export type AdminUserListItem = {
  id: string;
  email: string;
  name: string;
  role: string;
  blocked: boolean;
  createdAt: string;
  lastLoginAt: string | null;
  hasActiveSession: boolean;
  isPartnerOnly: boolean;
  notesCount: number;
  wedding: {
    id: string;
    city: string;
    date: string;
    guestsPlan: number;
    budgetPlan: number;
    planningStage: string;
    referralSource: string | null;
    guestsCount: number;
    budgetItemsCount: number;
    tasksCount: number;
    partnersCount: number;
    hasDayPlan: boolean;
    hasSeating: boolean;
    websitePublished: boolean;
    websiteSlug: string | null;
    hasInvitation: boolean;
  } | null;
  vendorsCount: number;
  pushDevicesCount: number;
};

export type AdminUsersResponse = {
  page: number;
  limit: number;
  total: number;
  items: AdminUserListItem[];
};

export type AdminNote = {
  id: string;
  body: string;
  createdAt: string;
  updatedAt: string;
};

export type AdminUserDetail = {
  id: string;
  email: string;
  name: string;
  role: string;
  blocked: boolean;
  createdAt: string;
  lastLoginAt: string | null;
  hasActiveSession: boolean;
  notes: AdminNote[];
  notifications: Record<string, boolean>;
  pushDevices: Array<{ platform: string; updatedAt: string }>;
  vendors: { total: number; byStage: Record<string, number> };
  partnerMembership: {
    role: string;
    weddingId: string;
    owner: { id: string; email: string; name: string };
    city: string;
    date: string;
  } | null;
  wedding: {
    id: string;
    city: string;
    date: string;
    guestsPlan: number;
    budgetPlan: number;
    partnerOneName: string;
    partnerTwoName: string;
    planningStage: string;
    referralSource: string | null;
    cityUndecided: boolean;
    guestsUndecided: boolean;
    hasDayPlan: boolean;
    hasVendorPlan: boolean;
    hasSeating: boolean;
    guests: {
      total: number;
      rsvp: Record<string, number>;
    };
    budget: {
      items: number;
      estimated: number;
      actual: number;
      paidItems: number;
    };
    tasks: {
      total: number;
      byStatus: Record<string, number>;
    };
    members: Array<{
      role: string;
      user: { id: string; email: string; name: string };
    }>;
    recentInvites: Array<{
      createdAt: string;
      acceptedAt: string | null;
      expiresAt: string;
    }>;
    website: {
      slug: string;
      published: boolean;
      publishedAt: string | null;
      templateId: string;
      updatedAt: string;
    } | null;
    invitation: {
      templateId: string;
      updatedAt: string;
    } | null;
  } | null;
};

export type AdminUsersQuery = {
  q?: string;
  page?: number;
  limit?: number;
  city?: string;
  planningStage?: string;
  dateFrom?: string;
  dateTo?: string;
  activity?: string;
  referralSource?: string;
};

async function adminFetch<T>(
  path: string,
  accessToken: string,
  init?: RequestInit,
): Promise<T> {
  const headers = new Headers(init?.headers);
  headers.set("Authorization", `Bearer ${accessToken}`);
  if (init?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`${API_URL}${path}`, { ...init, headers });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json() as Promise<T>;
}

export async function adminLoginRequest(input: {
  email: string;
  password: string;
}): Promise<AdminLoginResponse> {
  const res = await fetch(`${API_URL}/api/admin/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  if (!res.ok) throw new Error(await parseError(res));
  return res.json();
}

export function fetchAdminStats(accessToken: string) {
  return adminFetch<AdminStats>("/api/admin/stats", accessToken);
}

export function fetchAdminUsers(
  accessToken: string,
  params?: AdminUsersQuery,
) {
  const search = new URLSearchParams();
  if (params?.q) search.set("q", params.q);
  if (params?.page) search.set("page", String(params.page));
  if (params?.limit) search.set("limit", String(params.limit));
  if (params?.city) search.set("city", params.city);
  if (params?.planningStage) search.set("planningStage", params.planningStage);
  if (params?.dateFrom) search.set("dateFrom", params.dateFrom);
  if (params?.dateTo) search.set("dateTo", params.dateTo);
  if (params?.activity) search.set("activity", params.activity);
  if (params?.referralSource) search.set("referralSource", params.referralSource);
  const qs = search.toString();
  return adminFetch<AdminUsersResponse>(
    `/api/admin/users${qs ? `?${qs}` : ""}`,
    accessToken,
  );
}

export function fetchAdminUser(accessToken: string, id: string) {
  return adminFetch<AdminUserDetail>(`/api/admin/users/${id}`, accessToken);
}

export function createAdminNote(
  accessToken: string,
  userId: string,
  body: string,
) {
  return adminFetch<AdminNote>(`/api/admin/users/${userId}/notes`, accessToken, {
    method: "POST",
    body: JSON.stringify({ body }),
  });
}

export function deleteAdminNote(
  accessToken: string,
  userId: string,
  noteId: string,
) {
  return adminFetch<{ ok: boolean }>(
    `/api/admin/users/${userId}/notes/${noteId}`,
    accessToken,
    { method: "DELETE" },
  );
}

export type AdminContactStatus = "NEW" | "IN_PROGRESS" | "CLOSED";

export type AdminContactMessage = {
  id: string;
  name: string;
  email: string;
  message: string;
  readAt: string | null;
  status: AdminContactStatus;
  replyBody: string | null;
  repliedAt: string | null;
  createdAt: string;
};

export type AdminTimeseries = {
  granularity: "day" | "week";
  points: Array<{ date: string; registrations: number; active: number }>;
};

export type AdminCohorts = {
  weeks: number;
  cohorts: Array<{
    cohort: string;
    size: number;
    retained: Array<number | null>;
  }>;
};

export type AdminWebsiteStatus = "" | "published" | "draft" | "hidden";

export type AdminWebsiteItem = {
  id: string;
  slug: string;
  templateId: string;
  published: boolean;
  publishedAt: string | null;
  hidden: boolean;
  createdAt: string;
  updatedAt: string;
  couple: string;
  owner: { id: string; email: string; name: string };
};

export type AdminWebsitesResponse = {
  page: number;
  limit: number;
  total: number;
  items: AdminWebsiteItem[];
};

export function fetchAdminTimeseries(
  accessToken: string,
  granularity: "day" | "week",
  periods?: number,
) {
  const search = new URLSearchParams({ granularity });
  if (periods) search.set("periods", String(periods));
  return adminFetch<AdminTimeseries>(
    `/api/admin/timeseries?${search.toString()}`,
    accessToken,
  );
}

export function fetchAdminCohorts(accessToken: string, weeks?: number) {
  const qs = weeks ? `?weeks=${weeks}` : "";
  return adminFetch<AdminCohorts>(`/api/admin/cohorts${qs}`, accessToken);
}

export function fetchAdminWebsites(
  accessToken: string,
  params?: { q?: string; status?: AdminWebsiteStatus; page?: number },
) {
  const search = new URLSearchParams();
  if (params?.q) search.set("q", params.q);
  if (params?.status) search.set("status", params.status);
  if (params?.page) search.set("page", String(params.page));
  const qs = search.toString();
  return adminFetch<AdminWebsitesResponse>(
    `/api/admin/websites${qs ? `?${qs}` : ""}`,
    accessToken,
  );
}

export function setAdminWebsiteHidden(
  accessToken: string,
  id: string,
  hidden: boolean,
) {
  return adminFetch<{ id: string; hidden: boolean }>(
    `/api/admin/websites/${id}/hidden`,
    accessToken,
    { method: "PATCH", body: JSON.stringify({ hidden }) },
  );
}

export function deleteAdminWebsite(accessToken: string, id: string) {
  return adminFetch<{ ok: boolean }>(`/api/admin/websites/${id}`, accessToken, {
    method: "DELETE",
  });
}

export function setAdminContactStatus(
  accessToken: string,
  id: string,
  status: AdminContactStatus,
) {
  return adminFetch<AdminContactMessage>(
    `/api/admin/contact-messages/${id}/status`,
    accessToken,
    { method: "PATCH", body: JSON.stringify({ status }) },
  );
}

export function replyAdminContact(
  accessToken: string,
  id: string,
  body: string,
) {
  return adminFetch<{ message: AdminContactMessage; dryRun: boolean }>(
    `/api/admin/contact-messages/${id}/reply`,
    accessToken,
    { method: "POST", body: JSON.stringify({ body }) },
  );
}

export type AdminContactMessagesResponse = {
  page: number;
  limit: number;
  total: number;
  unread: number;
  items: AdminContactMessage[];
};

export function fetchAdminContactMessages(
  accessToken: string,
  params?: { page?: number; limit?: number },
) {
  const search = new URLSearchParams();
  if (params?.page) search.set("page", String(params.page));
  if (params?.limit) search.set("limit", String(params.limit));
  const qs = search.toString();
  return adminFetch<AdminContactMessagesResponse>(
    `/api/admin/contact-messages${qs ? `?${qs}` : ""}`,
    accessToken,
  );
}

export function markAdminContactRead(accessToken: string, id: string) {
  return adminFetch<AdminContactMessage>(
    `/api/admin/contact-messages/${id}/read`,
    accessToken,
    { method: "PATCH" },
  );
}

export function deleteAdminContactMessage(accessToken: string, id: string) {
  return adminFetch<{ ok: boolean }>(
    `/api/admin/contact-messages/${id}`,
    accessToken,
    { method: "DELETE" },
  );
}
