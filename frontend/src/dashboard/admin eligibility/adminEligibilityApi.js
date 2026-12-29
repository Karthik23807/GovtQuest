import api from "../../lib/axiosClient";
import { createAdminEligibilityApi } from "./adminEligibilityApiFactory.js";

const boundApi = createAdminEligibilityApi(api);

export const {
  fetchAdminEligibilityTree,
  createAdminExam,
  updateAdminExam,
  setAdminExamStatus,
  archiveAdminExam,
  createAdminNotification,
  updateAdminNotification,
  setAdminNotificationStatus,
  archiveAdminNotification,
  createAdminPost,
  updateAdminPost,
  setAdminPostStatus,
  archiveAdminPost,
  createAdminRule,
  updateAdminRule,
  archiveAdminRule,
} = boundApi;
