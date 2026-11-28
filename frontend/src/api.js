import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8080/api",
});

const SESSION_KEY = "rims.session";

export function loadSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY));
  } catch {
    return null;
  }
}

export function saveSession(s) {
  try {
    s ? localStorage.setItem(SESSION_KEY, JSON.stringify(s)) : localStorage.removeItem(SESSION_KEY);
  } catch {
    /* storage blocked: session lasts for this tab only */
  }
}

api.interceptors.request.use((config) => {
  const s = loadSession();
  if (s?.token) config.headers.Authorization = "Bearer " + s.token;
  return config;
});

export const errorText = (e) =>
  e.response?.data?.message ||
  (e.response ? "Request failed (" + e.response.status + ")" : "Cannot reach the backend at " + api.defaults.baseURL);

export const money = (n) =>
  "$" + Number(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const isLow = (p) => p.quantity <= p.minStock;

export const when = (d) => (d ? new Date(d).toLocaleString() : "—");

/** Allowed status changes; mirrors OrderController on the backend. */
export const SALES_NEXT = { PLACED: ["FULFILLED", "CANCELLED"], FULFILLED: ["DELIVERED"], DELIVERED: ["RETURNED"] };
export const PO_NEXT = { ORDERED: ["RECEIVED", "CANCELLED"] };
export const ACTION_LABEL = { FULFILLED: "Fulfil", DELIVERED: "Deliver", RETURNED: "Return", CANCELLED: "Cancel", RECEIVED: "Receive" };
export const STATUS_TONE = {
  PLACED: "info",
  ORDERED: "info",
  FULFILLED: "neutral",
  DELIVERED: "success",
  RECEIVED: "success",
  RETURNED: "danger",
  CANCELLED: "muted",
};

export function downloadCsv(filename, header, rows) {
  const cell = (v) => {
    const s = String(v ?? "");
    return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  };
  const text = [header, ...rows].map((r) => r.map(cell).join(",")).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}
