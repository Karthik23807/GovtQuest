const prisma = require('../../database/prisma');
const { RECORD_STATUSES } = require('./eligibility.constants');

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

module.exports = {
  findPublishedCatalog() {
    return prisma.exam.findMany({
      where: {
        status: RECORD_STATUSES.PUBLISHED,
        archivedAt: null,
      },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      include: {
        notifications: {
          where: {
            status: RECORD_STATUSES.PUBLISHED,
            archivedAt: null,
          },
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
          include: {
            posts: {
              where: {
                status: RECORD_STATUSES.PUBLISHED,
                archivedAt: null,
              },
              orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
              include: {
                eligibilityRules: {
                  where: {
                    status: RECORD_STATUSES.PUBLISHED,
                    archivedAt: null,
                  },
                  orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
                },
              },
            },
          },
        },
      },
    });
  },

  findPostByIdOrSlug(postIdOrSlug) {
    const where = UUID_RE.test(postIdOrSlug)
      ? { id: postIdOrSlug }
      : { slug: postIdOrSlug };
    return prisma.examPost.findUnique({
      where,
      include: {
        notification: {
          include: {
            exam: true,
          },
        },
        eligibilityRules: {
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
        },
      },
    });
  },

  findAdminTree({ includeArchived = false } = {}) {
    const archiveFilter = includeArchived ? {} : { archivedAt: null };
    return prisma.exam.findMany({
      where: archiveFilter,
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      include: {
        notifications: {
          where: archiveFilter,
          orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
          include: {
            posts: {
              where: archiveFilter,
              orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
              include: {
                eligibilityRules: {
                  where: archiveFilter,
                  orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
                },
              },
            },
          },
        },
      },
    });
  },

  findExamById(id) {
    return prisma.exam.findUnique({ where: { id } });
  },

  createExam(data) {
    return prisma.exam.create({ data });
  },

  updateExam(id, data) {
    return prisma.exam.update({ where: { id }, data });
  },

  archiveExam(id, userId) {
    return prisma.exam.update({
      where: { id },
      data: {
        status: RECORD_STATUSES.ARCHIVED,
        archivedAt: new Date(),
        updatedById: userId,
      },
    });
  },

  findNotificationById(id) {
    return prisma.recruitmentNotification.findUnique({
      where: { id },
      include: { exam: true },
    });
  },

  createNotification(data) {
    return prisma.recruitmentNotification.create({ data });
  },

  updateNotification(id, data) {
    return prisma.recruitmentNotification.update({ where: { id }, data });
  },

  archiveNotification(id, userId) {
    return prisma.recruitmentNotification.update({
      where: { id },
      data: {
        status: RECORD_STATUSES.ARCHIVED,
        archivedAt: new Date(),
        updatedById: userId,
      },
    });
  },

  findPostById(id) {
    return prisma.examPost.findUnique({
      where: { id },
      include: {
        notification: { include: { exam: true } },
        eligibilityRules: { orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] },
      },
    });
  },

  createPostWithRules(postData, rulesData) {
    return prisma.$transaction(async (tx) => {
      const post = await tx.examPost.create({ data: postData });
      if (Array.isArray(rulesData) && rulesData.length > 0) {
        await tx.eligibilityRule.createMany({
          data: rulesData.map((rule) => ({
            ...rule,
            postId: post.id,
            status: RECORD_STATUSES.DRAFT,
            createdById: postData.createdById ?? null,
            updatedById: postData.updatedById ?? null,
          })),
        });
      }
      return tx.examPost.findUnique({
        where: { id: post.id },
        include: { eligibilityRules: { orderBy: [{ sortOrder: 'asc' }] } },
      });
    });
  },

  updatePostWithOptionalRules(postId, postData, rulesData, userId) {
    return prisma.$transaction(async (tx) => {
      await tx.examPost.update({ where: { id: postId }, data: postData });
      if (Array.isArray(rulesData)) {
        await tx.eligibilityRule.updateMany({
          where: { postId, archivedAt: null },
          data: {
            status: RECORD_STATUSES.ARCHIVED,
            archivedAt: new Date(),
            updatedById: userId,
          },
        });
        if (rulesData.length > 0) {
          await tx.eligibilityRule.createMany({
            data: rulesData.map((rule) => ({
              ...rule,
              postId,
              status: RECORD_STATUSES.DRAFT,
              createdById: userId,
              updatedById: userId,
            })),
          });
        }
      }
      return tx.examPost.findUnique({
        where: { id: postId },
        include: { eligibilityRules: { where: { archivedAt: null }, orderBy: [{ sortOrder: 'asc' }] } },
      });
    });
  },

  publishPostAndValidRules(postId, validRuleIds, userId) {
    const now = new Date();
    return prisma.$transaction(async (tx) => {
      await tx.eligibilityRule.updateMany({
        where: { id: { in: validRuleIds }, postId, archivedAt: null },
        data: {
          status: RECORD_STATUSES.PUBLISHED,
          publishedAt: now,
          updatedById: userId,
        },
      });
      return tx.examPost.update({
        where: { id: postId },
        data: {
          status: RECORD_STATUSES.PUBLISHED,
          publishedAt: now,
          updatedById: userId,
        },
        include: {
          notification: { include: { exam: true } },
          eligibilityRules: { where: { archivedAt: null }, orderBy: [{ sortOrder: 'asc' }] },
        },
      });
    });
  },

  updatePostStatus(postId, status, userId) {
    return prisma.examPost.update({
      where: { id: postId },
      data: {
        status,
        publishedAt: status === RECORD_STATUSES.PUBLISHED ? new Date() : null,
        updatedById: userId,
      },
      include: {
        notification: { include: { exam: true } },
        eligibilityRules: { where: { archivedAt: null }, orderBy: [{ sortOrder: 'asc' }] },
      },
    });
  },

  archivePost(id, userId) {
    return prisma.examPost.update({
      where: { id },
      data: {
        status: RECORD_STATUSES.ARCHIVED,
        archivedAt: new Date(),
        updatedById: userId,
      },
    });
  },

  findRuleById(id) {
    return prisma.eligibilityRule.findUnique({
      where: { id },
      include: { post: true },
    });
  },

  createRule(data) {
    return prisma.eligibilityRule.create({ data });
  },

  updateRuleAndMaybeRevertPost(ruleId, ruleData, postIdToRevert, userId) {
    return prisma.$transaction(async (tx) => {
      const rule = await tx.eligibilityRule.update({
        where: { id: ruleId },
        data: ruleData,
      });
      if (postIdToRevert) {
        await tx.examPost.update({
          where: { id: postIdToRevert },
          data: {
            status: RECORD_STATUSES.DRAFT,
            publishedAt: null,
            updatedById: userId,
          },
        });
      }
      return rule;
    });
  },

  archiveRule(id, userId) {
    return prisma.eligibilityRule.update({
      where: { id },
      data: {
        status: RECORD_STATUSES.ARCHIVED,
        archivedAt: new Date(),
        updatedById: userId,
      },
    });
  },
};
