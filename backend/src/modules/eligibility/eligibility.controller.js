const asyncHandler = require('../../utils/async-handler');
const service = require('./eligibility.service');

module.exports = {
  // User endpoints
  getCatalog: asyncHandler(async (req, res) => {
    const data = await service.getUserCatalog();
    res.status(200).json({ data });
  }),

  getPostDetail: asyncHandler(async (req, res) => {
    const data = await service.getPublishedPostDetail(req.validated.params.postId);
    res.status(200).json({ data });
  }),

  checkEligibility: asyncHandler(async (req, res) => {
    const data = await service.checkUserEligibility(req.validated.body);
    res.status(200).json({ data });
  }),

  // Admin endpoints
  getAdminTree: asyncHandler(async (req, res) => {
    const includeArchived = req.validated.query.includeArchived === 'true';
    const data = await service.getAdminTree({ includeArchived });
    res.status(200).json({ data });
  }),

  createExam: asyncHandler(async (req, res) => {
    const data = await service.createExam(req.validated.body, req.auth.userId);
    res.status(201).json({ data });
  }),

  updateExam: asyncHandler(async (req, res) => {
    const { record, revertedToDraft } = await service.updateExam(
      req.validated.params.id,
      req.validated.body,
      req.auth.userId,
    );
    res.status(200).json({ data: record, meta: { revertedToDraft } });
  }),

  updateExamStatus: asyncHandler(async (req, res) => {
    const data = await service.setExamStatus(
      req.validated.params.id,
      req.validated.body.status,
      req.auth.userId,
    );
    res.status(200).json({ data });
  }),

  archiveExam: asyncHandler(async (req, res) => {
    const data = await service.archiveExam(req.validated.params.id, req.auth.userId);
    res.status(200).json({ data });
  }),

  createNotification: asyncHandler(async (req, res) => {
    const data = await service.createNotification(req.validated.body, req.auth.userId);
    res.status(201).json({ data });
  }),

  updateNotification: asyncHandler(async (req, res) => {
    const { record, revertedToDraft } = await service.updateNotification(
      req.validated.params.id,
      req.validated.body,
      req.auth.userId,
    );
    res.status(200).json({ data: record, meta: { revertedToDraft } });
  }),

  updateNotificationStatus: asyncHandler(async (req, res) => {
    const data = await service.setNotificationStatus(
      req.validated.params.id,
      req.validated.body.status,
      req.auth.userId,
    );
    res.status(200).json({ data });
  }),

  archiveNotification: asyncHandler(async (req, res) => {
    const data = await service.archiveNotification(req.validated.params.id, req.auth.userId);
    res.status(200).json({ data });
  }),

  createPost: asyncHandler(async (req, res) => {
    const data = await service.createPost(req.validated.body, req.auth.userId);
    res.status(201).json({ data });
  }),

  updatePost: asyncHandler(async (req, res) => {
    const { record, revertedToDraft } = await service.updatePost(
      req.validated.params.id,
      req.validated.body,
      req.auth.userId,
    );
    res.status(200).json({ data: record, meta: { revertedToDraft } });
  }),

  updatePostStatus: asyncHandler(async (req, res) => {
    const data = await service.setPostStatus(
      req.validated.params.id,
      req.validated.body.status,
      req.auth.userId,
    );
    res.status(200).json({ data });
  }),

  archivePost: asyncHandler(async (req, res) => {
    const data = await service.archivePost(req.validated.params.id, req.auth.userId);
    res.status(200).json({ data });
  }),

  createRule: asyncHandler(async (req, res) => {
    const data = await service.createRule(
      req.validated.params.postId,
      req.validated.body,
      req.auth.userId,
    );
    res.status(201).json({ data });
  }),

  updateRule: asyncHandler(async (req, res) => {
    const { record, revertedToDraft } = await service.updateRule(
      req.validated.params.id,
      req.validated.body,
      req.auth.userId,
    );
    res.status(200).json({ data: record, meta: { revertedToDraft } });
  }),

  archiveRule: asyncHandler(async (req, res) => {
    const data = await service.archiveRule(req.validated.params.id, req.auth.userId);
    res.status(200).json({ data });
  }),
};
