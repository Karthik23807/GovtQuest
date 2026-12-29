const RECORD_STATUSES = Object.freeze({
  DRAFT: 'DRAFT',
  PUBLISHED: 'PUBLISHED',
  ARCHIVED: 'ARCHIVED',
});

const DATA_AVAILABILITY = Object.freeze({
  AVAILABLE: 'AVAILABLE',
  NOT_AVAILABLE: 'NOT_AVAILABLE',
});

const BOARDS = Object.freeze(['TNPSC', 'TNUSRB', 'TRB', 'MRB', 'TANGEDCO']);

const ELIGIBILITY_CATEGORIES = Object.freeze([
  { value: 'general', labelEn: 'General', labelTa: 'பொது' },
  { value: 'reserved', labelEn: 'Reserved', labelTa: 'இடஒதுக்கீடு' },
]);

const EDUCATION_LEVELS = Object.freeze([
  { value: 'sslc_10th', rank: 1, labelEn: '10th / SSLC Pass', labelTa: '10-ஆம் வகுப்பு / SSLC தேர்ச்சி' },
  { value: 'hsc_12th', rank: 2, labelEn: '12th / Higher Secondary', labelTa: '12-ஆம் வகுப்பு / மேல்நிலைக் கல்வி' },
  { value: 'iti_ntc_nac', rank: 3, labelEn: 'ITI / NTC / NAC Trade Certificate', labelTa: 'ITI / NTC / NAC தொழிற்பயிற்சி சான்றிதழ்' },
  { value: 'diploma', rank: 4, labelEn: 'Engineering / Technical Diploma', labelTa: 'பொறியியல் / தொழில்நுட்ப டிப்ளோமா' },
  { value: 'bachelors', rank: 5, labelEn: "Bachelor's Degree (UG)", labelTa: 'இளங்கலைப் பட்டம் (UG)' },
  { value: 'masters', rank: 6, labelEn: "Master's Degree (PG)", labelTa: 'முதுகலைப் பட்டம் (PG)' },
]);

const EDUCATION_LEVEL_VALUES = Object.freeze(EDUCATION_LEVELS.map((item) => item.value));
const EDUCATION_RANK_BY_VALUE = Object.freeze(
  Object.fromEntries(EDUCATION_LEVELS.map((item) => [item.value, item.rank])),
);

const SUBJECT_OPTIONS = Object.freeze([
  { value: 'any', labelEn: 'General / Any Stream', labelTa: 'பொது / எந்தப் பிரிவும்' },
  { value: 'eee', labelEn: 'Electrical and Electronics Engineering (EEE)', labelTa: 'மின் மற்றும் மின்னணுவியல் பொறியியல் (EEE)' },
  { value: 'civil', labelEn: 'Civil Engineering', labelTa: 'கட்டிடப் பொறியியல் (Civil)' },
  { value: 'mechanical', labelEn: 'Mechanical Engineering', labelTa: 'இயந்திரப் பொறியியல் (Mechanical)' },
  { value: 'engineering_other', labelEn: 'Other Engineering / Technical Discipline', labelTa: 'பிற பொறியியல் / தொழில்நுட்பப் பிரிவு' },
  { value: 'commerce', labelEn: 'Commerce (B.Com / M.Com)', labelTa: 'வணிகவியல் (B.Com / M.Com)' },
  { value: 'computer_science', labelEn: 'Computer Science', labelTa: 'கணினி அறிவியல்' },
  { value: 'tamil', labelEn: 'Tamil', labelTa: 'தமிழ்' },
  { value: 'english', labelEn: 'English', labelTa: 'ஆங்கிலம்' },
  { value: 'mathematics', labelEn: 'Mathematics', labelTa: 'கணிதம்' },
  { value: 'physics', labelEn: 'Physics', labelTa: 'இயற்பியல்' },
  { value: 'chemistry', labelEn: 'Chemistry', labelTa: 'வேதியியல்' },
  { value: 'botany', labelEn: 'Botany', labelTa: 'தாவரவியல்' },
  { value: 'zoology', labelEn: 'Zoology', labelTa: 'விலங்கியல்' },
  { value: 'history', labelEn: 'History', labelTa: 'வரலாறு' },
  { value: 'geography', labelEn: 'Geography', labelTa: 'புவியியல்' },
  { value: 'arts', labelEn: 'Arts (Other)', labelTa: 'கலை (பிற)' },
  { value: 'science', labelEn: 'Science (Other)', labelTa: 'அறிவியல் (பிற)' },
  { value: 'other', labelEn: 'Other Subject / Discipline', labelTa: 'பிற பாடம் / பிரிவு' },
]);

const SUBJECT_VALUES = Object.freeze(SUBJECT_OPTIONS.map((item) => item.value));

const CERTIFICATE_OPTIONS = Object.freeze([
  { value: 'deled', labelEn: 'D.El.Ed (2-year Diploma in Elementary Education)', labelTa: 'டி.எல்.எட் (2 ஆண்டு தொடக்கக் கல்வி டிப்ளோமா)' },
  { value: 'bed', labelEn: 'B.Ed', labelTa: 'பி.எட் (B.Ed)' },
  { value: 'net', labelEn: 'NET', labelTa: 'நெட் (NET)' },
  { value: 'set_slet', labelEn: 'SET / SLET', labelTa: 'செட் / ஸ்லெட் (SET/SLET)' },
  { value: 'phd', labelEn: 'Ph.D', labelTa: 'முனைவர் பட்டம் (Ph.D)' },
  { value: 'iti_electrician', labelEn: 'ITI / NTC / NAC: Electrician', labelTa: 'ITI / NTC / NAC: எலக்ட்ரீசியன்' },
  { value: 'iti_wireman', labelEn: 'ITI / NTC / NAC: Wireman', labelTa: 'ITI / NTC / NAC: வயர்மேன்' },
  { value: 'iti_electrical_coe', labelEn: 'ITI / NTC / NAC: Electrical Trade (Centre of Excellence)', labelTa: 'ITI / NTC / NAC: எலக்ட்ரிக்கல் (CoE)' },
  { value: 'ca_final', labelEn: 'ICAI (CA) Final Exam Passed', labelTa: 'ICAI (CA) இறுதித் தேர்வு தேர்ச்சி' },
  { value: 'cma_final', labelEn: 'ICMAI (CMA) Final Exam Passed', labelTa: 'ICMAI (CMA) இறுதித் தேர்வு தேர்ச்சி' },
  { value: 'computer_knowledge', labelEn: 'Computer Knowledge', labelTa: 'கணினி அறிவு' },
  { value: 'typing_shorthand', labelEn: 'Typing / Shorthand / Technical Qualification', labelTa: 'தட்டச்சு / சுருக்கெழுத்து / தொழில்நுட்பத் தகுதி' },
  { value: 'serving_govt_employee', labelEn: 'Serving Government Employee / Secretariat Service', labelTa: 'பணியில் உள்ள அரசு ஊழியர் / தலைமைச் செயலகப் பணி' },
  { value: 'musical_qualification', labelEn: 'Prescribed Musical Qualification', labelTa: 'பரிந்துரைக்கப்பட்ட இசைத் தகுதி' },
]);

const CERTIFICATE_VALUES = Object.freeze(CERTIFICATE_OPTIONS.map((item) => item.value));

const TNTET_PAPER_OPTIONS = Object.freeze([
  { value: 'paper1', labelEn: 'TNTET Paper 1', labelTa: 'TNTET தாள் 1' },
  { value: 'paper2', labelEn: 'TNTET Paper 2', labelTa: 'TNTET தாள் 2' },
]);

const TNTET_PAPER_VALUES = Object.freeze(TNTET_PAPER_OPTIONS.map((item) => item.value));

const AGE_RULE_STATUSES = Object.freeze([
  'RANGE',
  'MIN_ONLY',
  'MAX_ONLY',
  'NOTIFICATION_SPECIFIC',
  'NOT_SPECIFIED',
]);

const MARKS_RULE_STATUSES = Object.freeze([
  'SPECIFIED',
  'RELAXATION_UNSPECIFIED',
  'NOT_SPECIFIED',
]);

const PHYSICAL_RULE_STATUSES = Object.freeze([
  'NONE',
  'TEST_AT_SELECTION',
  'MEASUREMENTS_REQUIRED',
]);

const ELIGIBILITY_RESULT_STATUSES = Object.freeze({
  ELIGIBLE: 'eligible',
  NOT_ELIGIBLE: 'not_eligible',
  CANNOT_DETERMINE: 'cannot_determine',
});

const NOT_SPECIFIED_TEXT = Object.freeze({
  en: 'Not specified',
  ta: 'குறிப்பிடப்படவில்லை',
});

module.exports = {
  RECORD_STATUSES,
  DATA_AVAILABILITY,
  BOARDS,
  ELIGIBILITY_CATEGORIES,
  EDUCATION_LEVELS,
  EDUCATION_LEVEL_VALUES,
  EDUCATION_RANK_BY_VALUE,
  SUBJECT_OPTIONS,
  SUBJECT_VALUES,
  CERTIFICATE_OPTIONS,
  CERTIFICATE_VALUES,
  TNTET_PAPER_OPTIONS,
  TNTET_PAPER_VALUES,
  AGE_RULE_STATUSES,
  MARKS_RULE_STATUSES,
  PHYSICAL_RULE_STATUSES,
  ELIGIBILITY_RESULT_STATUSES,
  NOT_SPECIFIED_TEXT,
};
