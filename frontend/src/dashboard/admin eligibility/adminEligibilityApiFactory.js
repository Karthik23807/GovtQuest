export function createAdminEligibilityApi(client) {
  return {
    async fetchAdminEligibilityTree({ includeArchived = false } = {}) {
      const response = await client.get("/admin/eligibility/tree", {
        params: { includeArchived: includeArchived ? "true" : "false" },
      });
      return response.data?.data;
    },

    async createAdminExam(payload) {
      const response = await client.post("/admin/eligibility/exams", payload);
      return response.data?.data;
    },

    async updateAdminExam(id, payload) {
      const response = await client.patch(`/admin/eligibility/exams/${id}`, payload);
      return {
        record: response.data?.data,
        revertedToDraft: Boolean(response.data?.meta?.revertedToDraft),
      };
    },

    async setAdminExamStatus(id, status) {
      const response = await client.patch(`/admin/eligibility/exams/${id}/status`, { status });
      return response.data?.data;
    },

    async archiveAdminExam(id) {
      const response = await client.post(`/admin/eligibility/exams/${id}/archive`);
      return response.data?.data;
    },

    async createAdminNotification(payload) {
      const response = await client.post("/admin/eligibility/notifications", payload);
      return response.data?.data;
    },

    async updateAdminNotification(id, payload) {
      const response = await client.patch(`/admin/eligibility/notifications/${id}`, payload);
      return {
        record: response.data?.data,
        revertedToDraft: Boolean(response.data?.meta?.revertedToDraft),
      };
    },

    async setAdminNotificationStatus(id, status) {
      const response = await client.patch(`/admin/eligibility/notifications/${id}/status`, { status });
      return response.data?.data;
    },

    async archiveAdminNotification(id) {
      const response = await client.post(`/admin/eligibility/notifications/${id}/archive`);
      return response.data?.data;
    },

    async createAdminPost(payload) {
      const response = await client.post("/admin/eligibility/posts", payload);
      return response.data?.data;
    },

    async updateAdminPost(id, payload) {
      const response = await client.patch(`/admin/eligibility/posts/${id}`, payload);
      return {
        record: response.data?.data,
        revertedToDraft: Boolean(response.data?.meta?.revertedToDraft),
      };
    },

    async setAdminPostStatus(id, status) {
      const response = await client.patch(`/admin/eligibility/posts/${id}/status`, { status });
      return response.data?.data;
    },

    async archiveAdminPost(id) {
      const response = await client.post(`/admin/eligibility/posts/${id}/archive`);
      return response.data?.data;
    },

    async createAdminRule(postId, payload) {
      const response = await client.post(`/admin/eligibility/posts/${postId}/rules`, payload);
      return response.data?.data;
    },

    async updateAdminRule(id, payload) {
      const response = await client.patch(`/admin/eligibility/rules/${id}`, payload);
      return {
        record: response.data?.data,
        revertedToDraft: Boolean(response.data?.meta?.revertedToDraft),
      };
    },

    async archiveAdminRule(id) {
      const response = await client.post(`/admin/eligibility/rules/${id}/archive`);
      return response.data?.data;
    },
  };
}
