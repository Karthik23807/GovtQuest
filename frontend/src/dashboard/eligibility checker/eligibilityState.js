export const DEFAULT_ELIGIBILITY_OPTIONS = Object.freeze({
  categories: [
    { value: "general", labelEn: "General", labelTa: "பொது" },
    { value: "reserved", labelEn: "Reserved", labelTa: "இடஒதுக்கீடு" },
  ],
  educationLevels: [
    { value: "sslc_10th", labelEn: "10th / SSLC Pass", labelTa: "10-ஆம் வகுப்பு / SSLC தேர்ச்சி" },
    { value: "hsc_12th", labelEn: "12th / Higher Secondary", labelTa: "12-ஆம் வகுப்பு / மேல்நிலைக் கல்வி" },
    { value: "iti_ntc_nac", labelEn: "ITI / NTC / NAC Trade Certificate", labelTa: "ITI / NTC / NAC தொழிற்பயிற்சி சான்றிதழ்" },
    { value: "diploma", labelEn: "Engineering / Technical Diploma", labelTa: "பொறியியல் / தொழில்நுட்ப டிப்ளோமா" },
    { value: "bachelors", labelEn: "Bachelor's Degree (UG)", labelTa: "இளங்கலைப் பட்டம் (UG)" },
    { value: "masters", labelEn: "Master's Degree (PG)", labelTa: "முதுகலைப் பட்டம் (PG)" },
  ],
  subjects: [
    { value: "any", labelEn: "General / Any Stream", labelTa: "பொது / எந்தப் பிரிவும்" },
    { value: "eee", labelEn: "Electrical and Electronics Engineering (EEE)", labelTa: "மின் மற்றும் மின்னணுவியல் பொறியியல் (EEE)" },
    { value: "civil", labelEn: "Civil Engineering", labelTa: "கட்டிடப் பொறியியல் (Civil)" },
    { value: "mechanical", labelEn: "Mechanical Engineering", labelTa: "இயந்திரப் பொறியியல் (Mechanical)" },
    { value: "engineering_other", labelEn: "Other Engineering / Technical Discipline", labelTa: "பிற பொறியியல் / தொழில்நுட்பப் பிரிவு" },
    { value: "commerce", labelEn: "Commerce (B.Com / M.Com)", labelTa: "வணிகவியல் (B.Com / M.Com)" },
    { value: "computer_science", labelEn: "Computer Science", labelTa: "கணினி அறிவியல்" },
    { value: "tamil", labelEn: "Tamil", labelTa: "தமிழ்" },
    { value: "english", labelEn: "English", labelTa: "ஆங்கிலம்" },
    { value: "mathematics", labelEn: "Mathematics", labelTa: "கணிதம்" },
    { value: "physics", labelEn: "Physics", labelTa: "இயற்பியல்" },
    { value: "chemistry", labelEn: "Chemistry", labelTa: "வேதியியல்" },
    { value: "botany", labelEn: "Botany", labelTa: "தாவரவியல்" },
    { value: "zoology", labelEn: "Zoology", labelTa: "விலங்கியல்" },
    { value: "history", labelEn: "History", labelTa: "வரலாறு" },
    { value: "geography", labelEn: "Geography", labelTa: "புவியியல்" },
    { value: "arts", labelEn: "Arts (Other)", labelTa: "கலை (பிற)" },
    { value: "science", labelEn: "Science (Other)", labelTa: "அறிவியல் (பிற)" },
    { value: "other", labelEn: "Other Subject / Discipline", labelTa: "பிற பாடம் / பிரிவு" },
  ],
  certificates: [
    { value: "deled", labelEn: "D.El.Ed (2-year Diploma in Elementary Education)", labelTa: "டி.எல்.எட் (2 ஆண்டு தொடக்கக் கல்வி டிப்ளோமா)" },
    { value: "bed", labelEn: "B.Ed", labelTa: "பி.எட் (B.Ed)" },
    { value: "net", labelEn: "NET", labelTa: "நெட் (NET)" },
    { value: "set_slet", labelEn: "SET / SLET", labelTa: "செட் / ஸ்லெட் (SET/SLET)" },
    { value: "phd", labelEn: "Ph.D", labelTa: "முனைவர் பட்டம் (Ph.D)" },
    { value: "iti_electrician", labelEn: "ITI / NTC / NAC: Electrician", labelTa: "ITI / NTC / NAC: எலக்ட்ரீசியன்" },
    { value: "iti_wireman", labelEn: "ITI / NTC / NAC: Wireman", labelTa: "ITI / NTC / NAC: வயர்மேன்" },
    { value: "iti_electrical_coe", labelEn: "ITI / NTC / NAC: Electrical Trade (Centre of Excellence)", labelTa: "ITI / NTC / NAC: எலக்ட்ரிக்கல் (CoE)" },
    { value: "ca_final", labelEn: "ICAI (CA) Final Exam Passed", labelTa: "ICAI (CA) இறுதித் தேர்வு தேர்ச்சி" },
    { value: "cma_final", labelEn: "ICMAI (CMA) Final Exam Passed", labelTa: "ICMAI (CMA) இறுதித் தேர்வு தேர்ச்சி" },
    { value: "computer_knowledge", labelEn: "Computer Knowledge", labelTa: "கணினி அறிவு" },
    { value: "typing_shorthand", labelEn: "Typing / Shorthand / Technical Qualification", labelTa: "தட்டச்சு / சுருக்கெழுத்து / தொழில்நுட்பத் தகுதி" },
    { value: "serving_govt_employee", labelEn: "Serving Government Employee / Secretariat Service", labelTa: "பணியில் உள்ள அரசு ஊழியர் / தலைமைச் செயலகப் பணி" },
    { value: "musical_qualification", labelEn: "Prescribed Musical Qualification", labelTa: "பரிந்துரைக்கப்பட்ட இசைத் தகுதி" },
  ],
  tntetPapers: [
    { value: "paper1", labelEn: "TNTET Paper 1", labelTa: "TNTET தாள் 1" },
    { value: "paper2", labelEn: "TNTET Paper 2", labelTa: "TNTET தாள் 2" },
  ],
});

export const EMPTY_ELIGIBILITY_VALUES = Object.freeze({
  board: "ALL",
  postId: "",
  ageMode: "age",
  age: "",
  dateOfBirth: "",
  category: "",
  educationLevel: "",
  subject: "",
  marksPercentage: "",
  certificates: [],
  tntetPassed: [],
});

export function getLangCode(language = "en") {
  return String(language).toLowerCase().startsWith("ta") ? "ta" : "en";
}

export function resolveLocalizedValue(value, language, notSpecifiedText) {
  if (value === null || value === undefined) {
    return notSpecifiedText;
  }
  if (typeof value === "object") {
    const lang = getLangCode(language);
    const picked = value[lang] ?? value.en ?? value.ta;
    return picked ? String(picked) : notSpecifiedText;
  }
  const str = String(value).trim();
  return str || notSpecifiedText;
}

export function pickBilingualField(record, enField, taField, language, notSpecifiedText) {
  if (!record) return notSpecifiedText;
  const lang = getLangCode(language);
  const candidate = lang === "ta" ? record[taField] : record[enField];
  return resolveLocalizedValue(candidate, language, notSpecifiedText);
}

export function getOptionLabel(option, language) {
  const lang = getLangCode(language);
  if (lang === "ta") return option.labelTa || option.labelEn || option.value;
  return option.labelEn || option.labelTa || option.value;
}

export function filterPostsByBoard(posts, selectedBoard) {
  const list = Array.isArray(posts) ? posts : [];
  if (!selectedBoard || selectedBoard === "ALL") {
    return list;
  }
  return list.filter((post) => post.board === selectedBoard);
}

export function buildCheckRequestPayload(values) {
  const payload = {
    postId: values.postId,
    category: values.category,
    educationLevel: values.educationLevel,
    subject: values.subject,
    marksPercentage: Number(values.marksPercentage),
    certificates: Array.isArray(values.certificates) ? values.certificates : [],
    tntetPassed: Array.isArray(values.tntetPassed) ? values.tntetPassed : [],
  };

  if (values.ageMode === "dob") {
    payload.dateOfBirth = String(values.dateOfBirth || "").trim();
  } else {
    payload.age = Number(values.age);
  }

  return payload;
}

export function deriveCatalogSummary(catalog) {
  const boards = Array.isArray(catalog?.boards) ? catalog.boards : [];
  const posts = Array.isArray(catalog?.posts) ? catalog.posts : [];
  const options = catalog?.options || DEFAULT_ELIGIBILITY_OPTIONS;

  return {
    boards,
    posts,
    options,
    hasPublishedPosts: posts.length > 0,
  };
}

export function createInitialCheckState() {
  return {
    status: "empty_initial",
    results: [],
    activeFilter: "all",
    errorMessage: null,
  };
}

export function createLoadingCheckState(prevState) {
  return {
    ...prevState,
    status: "loading",
    activeFilter: "all",
    errorMessage: null,
  };
}

export function createSuccessCheckState(evaluationResult) {
  const results = evaluationResult ? [evaluationResult] : [];
  return {
    status: results.length > 0 ? "results" : "empty_no_matches",
    results,
    activeFilter: "all",
    errorMessage: null,
  };
}

export function createErrorCheckState(errorMessage) {
  return {
    status: "error",
    results: [],
    activeFilter: "all",
    errorMessage,
  };
}

export function filterEvaluationResults(results, activeFilter) {
  const list = Array.isArray(results) ? results : [];
  if (!activeFilter || activeFilter === "all") return list;
  return list.filter((item) => item.status === activeFilter);
}
