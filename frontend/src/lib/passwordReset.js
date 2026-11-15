const PENDING_RESET_KEY = "govtquest_pending_password_reset";

export function storePendingPasswordReset(value) {
  try {
    sessionStorage.setItem(PENDING_RESET_KEY, JSON.stringify(value));
  } catch {
    // The current route state remains available if storage is unavailable.
  }
}

export function readPendingPasswordReset() {
  try {
    return JSON.parse(sessionStorage.getItem(PENDING_RESET_KEY) || "null");
  } catch {
    clearPendingPasswordReset();
    return null;
  }
}

export function clearPendingPasswordReset() {
  try {
    sessionStorage.removeItem(PENDING_RESET_KEY);
  } catch {
    // Storage may be unavailable in a restricted browser context.
  }
}

export function maskEmail(email = "") {
  const [local = "", domain = ""] = email.split("@");
  if (!local || !domain) return email;
  if (local.length < 3) return `${local[0]}•••@${domain}`;
  return `${local[0]}${"•".repeat(Math.min(6, local.length - 2))}${local.at(-1)}@${domain}`;
}

export function formatCountdown(milliseconds) {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}
