const ApiError = require('../../utils/api-error');
const repository = require('./eligibility.repository');
const {
  BOARDS,
  CERTIFICATE_OPTIONS,
  DATA_AVAILABILITY,
  EDUCATION_LEVELS,
  ELIGIBILITY_CATEGORIES,
  RECORD_STATUSES,
  SUBJECT_OPTIONS,
  TNTET_PAPER_OPTIONS,
} = require('./eligibility.constants');
const {
  canPublishPost,
  displayValueOrNotSpecified,
  evaluatePostEligibility,
  getPublishableRules,
  isPostVisibleToUsers,
  isValidEligibilityRule,
} = require('./eligibility.evaluator');

function parseOptionalDateValue(raw) {
  if (raw === undefined) return undefined;
  if (raw === null || raw === '') return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(raw).trim())) {
    return new Date(`${String(raw).trim()}T00:00:00.000Z`);
  }
  return new Date(raw);
}

function handlePrismaWriteError(error) {
  if (error?.code === 'P2002') {
    throw new ApiError(409, 'DUPLICATE_SLUG', 'A record with this slug already exists.');
  }
  if (error?.code === 'P2025') {
    throw new ApiError(404, 'RECORD_NOT_FOUND', 'Requested record was not found.');
  }
  throw error;
}

function serializeRuleSummary(rule) {
  return {
    id: rule.id,
    trackNameEn: rule.trackNameEn,
    trackNameTa: rule.trackNameTa,
    ageRuleStatus: rule.ageRuleStatus,
    ageMin: rule.ageMin,
    ageMaxGeneral: rule.ageMaxGeneral,
    hasNoUpperAgeLimit: rule.hasNoUpperAgeLimit,
    ageLimitEn: displayValueOrNotSpecified(rule.ageLimitEn),
    ageLimitTa: displayValueOrNotSpecified(rule.ageLimitTa),
    categoryRelaxationEn: displayValueOrNotSpecified(rule.categoryRelaxationEn),
    categoryRelaxationTa: displayValueOrNotSpecified(rule.categoryRelaxationTa),
    ageCalculationDate: rule.ageCalculationDateOverride
      ? rule.ageCalculationDateOverride.toISOString().slice(0, 10)
      : null,
    minMarksPercentGeneral: rule.minMarksPercentGeneral ? Number(rule.minMarksPercentGeneral) : null,
    minMarksPercentReserved: rule.minMarksPercentReserved ? Number(rule.minMarksPercentReserved) : null,
    marksRuleStatus: rule.marksRuleStatus,
    requiresPhysicalTest: rule.requiresPhysicalTest,
    otherRuleChecks: rule.otherRuleChecks,
  };
}

function serializePublishedPost(post) {
  const notification = post.notification;
  const exam = notification.exam;
  const activeRules = getPublishableRules(post);
  const primaryRule = activeRules[0] || null;
  const effectiveAgeCalcDate =
    primaryRule?.ageCalculationDateOverride || notification.ageCalculationDate || null;
  const officialSourceUrl = post.officialPostUrl || notification.officialSourceUrl || null;

  return {
    id: post.id,
    slug: post.slug,
    board: exam.board,
    boardNameEn: exam.boardNameEn,
    boardNameTa: exam.boardNameTa,
    examId: exam.id,
    examNameEn: exam.nameEn,
    examNameTa: exam.nameTa,
    notificationId: notification.id,
    notificationTitleEn: notification.titleEn,
    notificationTitleTa: notification.titleTa,
    notificationNumber: notification.notificationNumber || null,
    notificationDate: notification.notificationDate
      ? notification.notificationDate.toISOString().slice(0, 10)
      : notification.notificationDateLabel || null,
    ageCalculationDate: effectiveAgeCalcDate
      ? effectiveAgeCalcDate.toISOString().slice(0, 10)
      : null,
    officialSourceUrl,
    officialSourceLabel: notification.officialSourceLabel || null,
    titleEn: post.titleEn,
    titleTa: post.titleTa,
    educationalQualEn: displayValueOrNotSpecified(post.educationalQualEn),
    educationalQualTa: displayValueOrNotSpecified(post.educationalQualTa),
    minQualificationEn: displayValueOrNotSpecified(post.minQualificationEn),
    minQualificationTa: displayValueOrNotSpecified(post.minQualificationTa),
    eligibleCandidatesEn: displayValueOrNotSpecified(post.eligibleCandidatesEn),
    eligibleCandidatesTa: displayValueOrNotSpecified(post.eligibleCandidatesTa),
    physicalStandardsEn: displayValueOrNotSpecified(post.physicalStandardsEn),
    physicalStandardsTa: displayValueOrNotSpecified(post.physicalStandardsTa),
    otherConditionsEn: displayValueOrNotSpecified(post.otherConditionsEn),
    otherConditionsTa: displayValueOrNotSpecified(post.otherConditionsTa),
    rules: activeRules.map(serializeRuleSummary),
  };
}

function getFormOptions() {
  return {
    categories: ELIGIBILITY_CATEGORIES,
    educationLevels: EDUCATION_LEVELS,
    subjects: SUBJECT_OPTIONS,
    certificates: CERTIFICATE_OPTIONS,
    tntetPapers: TNTET_PAPER_OPTIONS,
  };
}

module.exports = {
  async getUserCatalog() {
    const exams = await repository.findPublishedCatalog();
    const publishedPosts = [];
    const boardState = new Map(
      BOARDS.map((board) => [
        board,
        {
          board,
          dataAvailability: board === 'MRB' ? DATA_AVAILABILITY.NOT_AVAILABLE : DATA_AVAILABILITY.AVAILABLE,
          disabled: board === 'MRB',
          statusMessageEn: board === 'MRB' ? 'Data not yet available' : null,
          statusMessageTa: board === 'MRB' ? 'தரவு இன்னும் கிடைக்கவில்லை' : null,
          postCount: 0,
        },
      ]),
    );

    for (const exam of exams) {
      if (exam.dataAvailability === DATA_AVAILABILITY.NOT_AVAILABLE) {
        boardState.set(exam.board, {
          board: exam.board,
          dataAvailability: DATA_AVAILABILITY.NOT_AVAILABLE,
          disabled: true,
          statusMessageEn: exam.descriptionEn || 'Data not yet available',
          statusMessageTa: exam.descriptionTa || 'தரவு இன்னும் கிடைக்கவில்லை',
          postCount: 0,
        });
        continue;
      }

      for (const notification of exam.notifications || []) {
        for (const post of notification.posts || []) {
          const fullPost = {
            ...post,
            notification: {
              ...notification,
              exam,
            },
          };
          if (isPostVisibleToUsers(fullPost)) {
            publishedPosts.push(serializePublishedPost(fullPost));
            const current = boardState.get(exam.board);
            if (current) {
              current.postCount += 1;
            }
          }
        }
      }
    }

    return {
      boards: [...boardState.values()],
      posts: publishedPosts,
      options: getFormOptions(),
    };
  },

  async getPublishedPostDetail(postIdOrSlug) {
    const post = await repository.findPostByIdOrSlug(postIdOrSlug);
    if (!post || !isPostVisibleToUsers(post)) {
      throw new ApiError(404, 'POST_NOT_FOUND', 'Exam post not found.');
    }
    return serializePublishedPost(post);
  },

  async checkUserEligibility(input) {
    const post = await repository.findPostByIdOrSlug(input.postId);
    if (!post || !isPostVisibleToUsers(post)) {
      throw new ApiError(404, 'POST_NOT_FOUND', 'Selected exam post was not found or is not published.');
    }

    const evaluation = evaluatePostEligibility(input, post);
    return {
      ...evaluation,
      post: serializePublishedPost(post),
    };
  },

  // =========================================================================
  // Admin Operations
  // =========================================================================

  async getAdminTree({ includeArchived = false } = {}) {
    const exams = await repository.findAdminTree({ includeArchived });
    return {
      exams,
      options: getFormOptions(),
    };
  },

  async createExam(payload, userId) {
    try {
      return await repository.createExam({
        ...payload,
        status: RECORD_STATUSES.DRAFT,
        publishedAt: null,
        archivedAt: null,
        createdById: userId,
        updatedById: userId,
      });
    } catch (error) {
      handlePrismaWriteError(error);
    }
  },

  async updateExam(id, payload, userId) {
    const existing = await repository.findExamById(id);
    if (!existing) throw new ApiError(404, 'EXAM_NOT_FOUND', 'Exam not found.');
    if (existing.status === RECORD_STATUSES.ARCHIVED || existing.archivedAt) {
      throw new ApiError(409, 'ARCHIVED_RECORD', 'Archived records cannot be edited.');
    }

    const wasPublished = existing.status === RECORD_STATUSES.PUBLISHED;
    try {
      const updated = await repository.updateExam(id, {
        ...payload,
        status: RECORD_STATUSES.DRAFT,
        publishedAt: null,
        updatedById: userId,
      });
      return { record: updated, revertedToDraft: wasPublished };
    } catch (error) {
      handlePrismaWriteError(error);
    }
  },

  async setExamStatus(id, status, userId) {
    const existing = await repository.findExamById(id);
    if (!existing) throw new ApiError(404, 'EXAM_NOT_FOUND', 'Exam not found.');
    if (existing.status === RECORD_STATUSES.ARCHIVED || existing.archivedAt) {
      throw new ApiError(409, 'ARCHIVED_RECORD', 'Archived records cannot be published.');
    }

    return repository.updateExam(id, {
      status,
      publishedAt: status === RECORD_STATUSES.PUBLISHED ? new Date() : null,
      updatedById: userId,
    });
  },

  async archiveExam(id, userId) {
    const existing = await repository.findExamById(id);
    if (!existing) throw new ApiError(404, 'EXAM_NOT_FOUND', 'Exam not found.');
    return repository.archiveExam(id, userId);
  },

  async createNotification(payload, userId) {
    const exam = await repository.findExamById(payload.examId);
    if (!exam || exam.archivedAt) {
      throw new ApiError(404, 'EXAM_NOT_FOUND', 'Parent exam not found or archived.');
    }
    try {
      return await repository.createNotification({
        ...payload,
        notificationDate: parseOptionalDateValue(payload.notificationDate),
        ageCalculationDate: parseOptionalDateValue(payload.ageCalculationDate),
        status: RECORD_STATUSES.DRAFT,
        publishedAt: null,
        archivedAt: null,
        createdById: userId,
        updatedById: userId,
      });
    } catch (error) {
      handlePrismaWriteError(error);
    }
  },

  async updateNotification(id, payload, userId) {
    const existing = await repository.findNotificationById(id);
    if (!existing) throw new ApiError(404, 'NOTIFICATION_NOT_FOUND', 'Notification not found.');
    if (existing.status === RECORD_STATUSES.ARCHIVED || existing.archivedAt) {
      throw new ApiError(409, 'ARCHIVED_RECORD', 'Archived records cannot be edited.');
    }
    if (payload.examId) {
      const targetExam = await repository.findExamById(payload.examId);
      if (!targetExam || targetExam.archivedAt) {
        throw new ApiError(404, 'EXAM_NOT_FOUND', 'Target exam not found or archived.');
      }
    }

    const wasPublished = existing.status === RECORD_STATUSES.PUBLISHED;
    const data = {
      ...payload,
      status: RECORD_STATUSES.DRAFT,
      publishedAt: null,
      updatedById: userId,
    };
    if ('notificationDate' in payload) {
      data.notificationDate = parseOptionalDateValue(payload.notificationDate);
    }
    if ('ageCalculationDate' in payload) {
      data.ageCalculationDate = parseOptionalDateValue(payload.ageCalculationDate);
    }

    try {
      const updated = await repository.updateNotification(id, data);
      return { record: updated, revertedToDraft: wasPublished };
    } catch (error) {
      handlePrismaWriteError(error);
    }
  },

  async setNotificationStatus(id, status, userId) {
    const existing = await repository.findNotificationById(id);
    if (!existing) throw new ApiError(404, 'NOTIFICATION_NOT_FOUND', 'Notification not found.');
    if (existing.status === RECORD_STATUSES.ARCHIVED || existing.archivedAt) {
      throw new ApiError(409, 'ARCHIVED_RECORD', 'Archived records cannot be published.');
    }

    if (status === RECORD_STATUSES.PUBLISHED) {
      if (!existing.exam || existing.exam.status !== RECORD_STATUSES.PUBLISHED || existing.exam.archivedAt) {
        throw new ApiError(400, 'PUBLISH_PRECONDITION_FAILED', 'Parent exam must be published before publishing a notification.');
      }
      if (existing.exam.dataAvailability !== DATA_AVAILABILITY.AVAILABLE) {
        throw new ApiError(400, 'PUBLISH_PRECONDITION_FAILED', 'Cannot publish notifications when board data is marked not available.');
      }
    }

    return repository.updateNotification(id, {
      status,
      publishedAt: status === RECORD_STATUSES.PUBLISHED ? new Date() : null,
      updatedById: userId,
    });
  },

  async archiveNotification(id, userId) {
    const existing = await repository.findNotificationById(id);
    if (!existing) throw new ApiError(404, 'NOTIFICATION_NOT_FOUND', 'Notification not found.');
    return repository.archiveNotification(id, userId);
  },

  async createPost(payload, userId) {
    const { rules, ...postFields } = payload;
    const notification = await repository.findNotificationById(postFields.notificationId);
    if (!notification || notification.archivedAt) {
      throw new ApiError(404, 'NOTIFICATION_NOT_FOUND', 'Parent notification not found or archived.');
    }

    const preparedRules = Array.isArray(rules)
      ? rules.map((rule) => ({
          ...rule,
          ageCalculationDateOverride: parseOptionalDateValue(rule.ageCalculationDateOverride),
        }))
      : [];

    try {
      return await repository.createPostWithRules(
        {
          ...postFields,
          status: RECORD_STATUSES.DRAFT,
          publishedAt: null,
          archivedAt: null,
          createdById: userId,
          updatedById: userId,
        },
        preparedRules,
      );
    } catch (error) {
      handlePrismaWriteError(error);
    }
  },

  async updatePost(id, payload, userId) {
    const existing = await repository.findPostById(id);
    if (!existing) throw new ApiError(404, 'POST_NOT_FOUND', 'Exam post not found.');
    if (existing.status === RECORD_STATUSES.ARCHIVED || existing.archivedAt) {
      throw new ApiError(409, 'ARCHIVED_RECORD', 'Archived records cannot be edited.');
    }

    const { rules, ...postFields } = payload;
    if (postFields.notificationId) {
      const targetNotif = await repository.findNotificationById(postFields.notificationId);
      if (!targetNotif || targetNotif.archivedAt) {
        throw new ApiError(404, 'NOTIFICATION_NOT_FOUND', 'Target notification not found or archived.');
      }
    }

    const wasPublished = existing.status === RECORD_STATUSES.PUBLISHED;
    const preparedRules = Array.isArray(rules)
      ? rules.map((rule) => ({
          ...rule,
          ageCalculationDateOverride: parseOptionalDateValue(rule.ageCalculationDateOverride),
        }))
      : undefined;

    try {
      const updated = await repository.updatePostWithOptionalRules(
        id,
        {
          ...postFields,
          status: RECORD_STATUSES.DRAFT,
          publishedAt: null,
          updatedById: userId,
        },
        preparedRules,
        userId,
      );
      return { record: updated, revertedToDraft: wasPublished };
    } catch (error) {
      handlePrismaWriteError(error);
    }
  },

  async setPostStatus(id, status, userId) {
    const existing = await repository.findPostById(id);
    if (!existing) throw new ApiError(404, 'POST_NOT_FOUND', 'Exam post not found.');
    if (existing.status === RECORD_STATUSES.ARCHIVED || existing.archivedAt) {
      throw new ApiError(409, 'ARCHIVED_RECORD', 'Archived records cannot be published.');
    }

    if (status === RECORD_STATUSES.DRAFT) {
      return repository.updatePostStatus(id, RECORD_STATUSES.DRAFT, userId);
    }

    const check = canPublishPost(existing, { requireOfficialSourceUrl: true });
    if (!check.ok) {
      throw new ApiError(400, check.code || 'PUBLISH_PRECONDITION_FAILED', check.reason);
    }

    const validRuleIds = (existing.eligibilityRules || [])
      .filter((rule) => !rule.archivedAt && isValidEligibilityRule(rule))
      .map((rule) => rule.id);

    return repository.publishPostAndValidRules(id, validRuleIds, userId);
  },

  async archivePost(id, userId) {
    const existing = await repository.findPostById(id);
    if (!existing) throw new ApiError(404, 'POST_NOT_FOUND', 'Exam post not found.');
    return repository.archivePost(id, userId);
  },

  async createRule(postId, payload, userId) {
    const post = await repository.findPostById(postId);
    if (!post || post.archivedAt) {
      throw new ApiError(404, 'POST_NOT_FOUND', 'Exam post not found or archived.');
    }
    return repository.createRule({
      ...payload,
      postId,
      ageCalculationDateOverride: parseOptionalDateValue(payload.ageCalculationDateOverride),
      status: RECORD_STATUSES.DRAFT,
      publishedAt: null,
      archivedAt: null,
      createdById: userId,
      updatedById: userId,
    });
  },

  async updateRule(id, payload, userId) {
    const existing = await repository.findRuleById(id);
    if (!existing) throw new ApiError(404, 'RULE_NOT_FOUND', 'Eligibility rule not found.');
    if (existing.status === RECORD_STATUSES.ARCHIVED || existing.archivedAt) {
      throw new ApiError(409, 'ARCHIVED_RECORD', 'Archived records cannot be edited.');
    }

    const ruleWasPublished = existing.status === RECORD_STATUSES.PUBLISHED;
    const postWasPublished = existing.post?.status === RECORD_STATUSES.PUBLISHED;
    const data = {
      ...payload,
      status: RECORD_STATUSES.DRAFT,
      publishedAt: null,
      updatedById: userId,
    };
    if ('ageCalculationDateOverride' in payload) {
      data.ageCalculationDateOverride = parseOptionalDateValue(payload.ageCalculationDateOverride);
    }

    const updated = await repository.updateRuleAndMaybeRevertPost(
      id,
      data,
      postWasPublished ? existing.postId : null,
      userId,
    );
    return {
      record: updated,
      revertedToDraft: ruleWasPublished || postWasPublished,
    };
  },

  async archiveRule(id, userId) {
    const existing = await repository.findRuleById(id);
    if (!existing) throw new ApiError(404, 'RULE_NOT_FOUND', 'Eligibility rule not found.');
    return repository.archiveRule(id, userId);
  },
};
