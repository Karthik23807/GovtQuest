import api from "../../lib/axiosClient";

export async function fetchEligibilityCatalog() {
  const { data } = await api.get("/eligibility/catalog");
  return data.data;
}

export async function fetchPublishedPostDetail(postId) {
  const { data } = await api.get(`/eligibility/posts/${encodeURIComponent(postId)}`);
  return data.data;
}

export async function submitEligibilityCheck(payload) {
  const { data } = await api.post("/eligibility/check", payload);
  return data.data;
}
