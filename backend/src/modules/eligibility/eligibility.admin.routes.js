const express = require('express');
const controller = require('./eligibility.controller');
const authenticate = require('../../middleware/authenticate');
const requireAdmin = require('../../middleware/require-admin');
const validate = require('../../middleware/validate');
const rateLimit = require('../../middleware/rate-limit');
const {
  adminTreeQuerySchema,
  createExamSchema,
  createNotificationSchema,
  createPostSchema,
  createRuleSchema,
  idParamSchema,
  postIdParamSchema,
  updateExamSchema,
  updateNotificationSchema,
  updatePostSchema,
  updateRuleSchema,
  updateStatusSchema,
} = require('./eligibility.validation');

const router = express.Router();

const adminReadLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 120,
  code: 'ADMIN_ELIGIBILITY_RATE_LIMITED',
  message: 'Too many admin eligibility read requests. Please try again later.',
});

const adminWriteLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  code: 'ADMIN_ELIGIBILITY_WRITE_RATE_LIMITED',
  message: 'Too many admin eligibility write requests. Please try again later.',
});

router.use(authenticate, requireAdmin);

router.get('/tree', adminReadLimit, validate(adminTreeQuerySchema), controller.getAdminTree);

// Exams (archive-only; no permanent delete)
router.post('/exams', adminWriteLimit, validate(createExamSchema), controller.createExam);
router.patch('/exams/:id', adminWriteLimit, validate(updateExamSchema), controller.updateExam);
router.patch('/exams/:id/status', adminWriteLimit, validate(updateStatusSchema), controller.updateExamStatus);
router.post('/exams/:id/archive', adminWriteLimit, validate(idParamSchema), controller.archiveExam);

// Recruitment Notifications
router.post('/notifications', adminWriteLimit, validate(createNotificationSchema), controller.createNotification);
router.patch('/notifications/:id', adminWriteLimit, validate(updateNotificationSchema), controller.updateNotification);
router.patch('/notifications/:id/status', adminWriteLimit, validate(updateStatusSchema), controller.updateNotificationStatus);
router.post('/notifications/:id/archive', adminWriteLimit, validate(idParamSchema), controller.archiveNotification);

// Exam Posts & Eligibility Rules
router.post('/posts', adminWriteLimit, validate(createPostSchema), controller.createPost);
router.patch('/posts/:id', adminWriteLimit, validate(updatePostSchema), controller.updatePost);
router.patch('/posts/:id/status', adminWriteLimit, validate(updateStatusSchema), controller.updatePostStatus);
router.post('/posts/:id/archive', adminWriteLimit, validate(idParamSchema), controller.archivePost);

router.post('/posts/:postId/rules', adminWriteLimit, validate(createRuleSchema), controller.createRule);
router.patch('/rules/:id', adminWriteLimit, validate(updateRuleSchema), controller.updateRule);
router.post('/rules/:id/archive', adminWriteLimit, validate(idParamSchema), controller.archiveRule);

module.exports = router;
