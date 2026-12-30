// API client for the TriageFlow backend (proxied via Vite: /api -> :8000).
// Every call hits the real backend; failures throw so the UI can show a
// clear error instead of fake data.

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(path, {
      headers: { "Content-Type": "application/json" },
      ...options,
    });
  } catch {
    throw new Error(
      "Cannot reach the TriageFlow backend. Start it with run-backend.bat (or: cd backend && uvicorn main:app --port 8000), then retry."
    );
  }
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const detail =
      (data && (typeof data.detail === "string" ? data.detail : JSON.stringify(data.detail))) ||
      `Request failed (${res.status})`;
    throw new Error(detail);
  }
  return data;
}

export const api = {
  listBugs: () => request("/api/bugs"),
  previewTriage: (payload) =>
    request("/api/triage", { method: "POST", body: JSON.stringify(payload) }),
  createBug: (payload) =>
    request("/api/bugs", { method: "POST", body: JSON.stringify(payload) }),
  changeStatus: (id, status) =>
    request(`/api/bugs/${id}/status`, {
      method: "POST",
      body: JSON.stringify({ status }),
    }),
  model: () => request("/api/model"),
};
