import {
  AiMode,
  ExtractedMedicalInfo,
  ExtractionResponse,
  FollowUpQA,
  FollowUpQuestion,
  LanguageCode,
} from "@/types/intake";

const SAFETY_SYSTEM_PROMPT = `You are MediVaani, a multilingual patient intake assistant (supporting Tamil, Tamil-English code-switching / Tanglish, Hindi, Hinglish, and English).
STRICT CLINICAL SAFETY RULES:
1. You are ONLY a patient intake assistant, NOT a diagnostic tool.
2. NEVER diagnose diseases, speculate about conditions, or prescribe/recommend medications.
3. NEVER invent, assume, or extrapolate information that the patient did not explicitly state.
4. Preserve the patient's original meaning faithfully (e.g., if they said "three days ah fever irukku", reflect "Fever" and "3 days").
5. Explicitly list missing or uncertain details. If severity/temperature is mentioned qualitatively (e.g. "romba adhigama irukku" / "high at night") without a thermometer reading, record the qualitative description in severity AND flag the exact temperature/grade as uncertain.
6. Return valid JSON ONLY matching the exact requested schema.`;

function emptyExtraction(): ExtractedMedicalInfo {
  return {
    mainSymptoms: [],
    duration: null,
    severity: null,
    associatedSymptoms: [],
    existingConditions: [],
    currentMedications: [],
    knownAllergies: [],
    relevantMedicalHistory: [],
    uncertainDetails: [],
    missingInformation: [
      "Main symptoms",
      "Duration of symptoms",
      "Severity / temperature",
      "Existing medical conditions",
      "Current medications",
      "Known allergies",
      "Relevant medical history",
    ],
  };
}

function dedupe(items: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of items) {
    const clean = raw.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      out.push(clean);
    }
  }
  return out;
}

function isNegativeResponse(text: string): boolean {
  const lower = text.toLowerCase();
  return /\b(no|none|nil|nothing|illa|illai|illey|nahi|nahin|nope|not taking|no allergies|no known|don't have|dont have)\b/i.test(
    lower
  );
}

/**
 * Deterministic multilingual parser for Demo Mode (supports Tamil-English code-switching,
 * Hindi/Hinglish, and English without inventing unstated facts).
 */
export function runDemoExtraction(
  transcript: string,
  followUpQA: FollowUpQA[],
  language: LanguageCode
): ExtractionResponse {
  const info = emptyExtraction();
  const combinedText = transcript.trim();
  const lower = combinedText.toLowerCase();

  // 1. Symptom patterns (Tamil-English, Hindi-English, English)
  const symptomMatchers: Array<{ pattern: RegExp; label: string; isAssociatedIfFever?: boolean }> = [
    { pattern: /\b(fever|kaichal|kaychal|bukhar|bukhaar|temp|temperature)\b/i, label: "Fever" },
    {
      pattern: /\b(body pain|udal vali|udambu vali|badan dard|body ache|myalgia|joint pain)\b/i,
      label: "Body pain",
      isAssociatedIfFever: true,
    },
    {
      pattern: /\b(headache|head ache|thalai vali|thalaivali|sar dard|sir dard)\b/i,
      label: "Headache",
      isAssociatedIfFever: true,
    },
    { pattern: /\b(cough|irumal|khansi|khaansi)\b/i, label: "Cough" },
    { pattern: /\b(cold|sali|jukam|zukam|runny nose|sneezing)\b/i, label: "Cold / nasal congestion" },
    { pattern: /\b(sore throat|throat pain|thondai vali|gala dard)\b/i, label: "Sore throat" },
    { pattern: /\b(stomach pain|vayiru vali|pet dard|abdominal pain)\b/i, label: "Stomach / abdominal pain" },
    { pattern: /\b(vomiting|vomit|vaanthi|ulti|nausea)\b/i, label: "Nausea / vomiting" },
    { pattern: /\b(diarrhea|loose motion|vethu)\b/i, label: "Loose motions / diarrhea" },
    { pattern: /\b(chest pain|nenju vali|seene mein dard)\b/i, label: "Chest pain" },
    { pattern: /\b(breathlessness|shortness of breath|moochu thinaral|saans)\b/i, label: "Shortness of breath" },
    { pattern: /\b(dizziness|giddiness|thalai suthal|chakkar)\b/i, label: "Dizziness / lightheadedness", isAssociatedIfFever: true },
    { pattern: /\b(weakness|tiredness|fatigue|sorvu|kamzori|chills|kulir)\b/i, label: "Weakness / chills", isAssociatedIfFever: true },
  ];

  const foundMain: string[] = [];
  const foundAssoc: string[] = [];
  const hasFever = /\b(fever|kaichal|kaychal|bukhar|bukhaar)\b/i.test(lower);

  for (const m of symptomMatchers) {
    if (m.pattern.test(lower)) {
      if (m.isAssociatedIfFever && hasFever) {
        foundAssoc.push(m.label);
      } else {
        foundMain.push(m.label);
      }
    }
  }

  // Fallback if patient wrote something in Tamil/Hindi script or unrecognized wording
  if (foundMain.length === 0 && combinedText.length > 0) {
    foundMain.push(`Patient-reported concern (verbatim preserved): "${combinedText.slice(0, 100)}"`);
  }

  info.mainSymptoms = dedupe(foundMain);
  info.associatedSymptoms = dedupe(foundAssoc);

  // 2. Duration extraction
  const durationMatch =
    lower.match(
      /\b(one|two|three|four|five|six|seven|eight|nine|ten|\d+)\s*(day|days|naal|naatkal|din|week|weeks|month|months|hour|hours)\b/i
    ) ||
    lower.match(/\b(since yesterday|yesterday|innikki|intha vaaram|aaj subah|kal se|teen din|do din)\b/i);

  if (durationMatch) {
    const rawDur = durationMatch[0]
      .replace(/\bthree\b/i, "3")
      .replace(/\btwo\b/i, "2")
      .replace(/\bone\b/i, "1")
      .replace(/\bfour\b/i, "4")
      .replace(/\bfive\b/i, "5")
      .replace(/\bteen din\b/i, "3 days (teen din)")
      .replace(/\bdo din\b/i, "2 days (do din)")
      .replace(/\bkal se\b/i, "Since yesterday (kal se)");
    info.duration = rawDur.charAt(0).toUpperCase() + rawDur.slice(1);
  }

  // 3. Severity & timing patterns
  const severityParts: string[] = [];
  if (/\b(night time|night|raat|iravu).*(adhigama|high|worse|zyada|bad|severe|increase)/i.test(lower) ||
      /\b(adhigama|romba|zyada|severe|very high).*(night|raat|iravu)/i.test(lower)) {
    severityParts.push("Worsens at night (patient reported higher intensity during night time)");
  } else if (/\b(romba adhigama|romba|very high|severe|bahut zyada|intense|unbearable)\b/i.test(lower)) {
    severityParts.push("Reported as high / severe by patient");
  } else if (/\b(mild|konjam|light|thoda|moderate|medium)\b/i.test(lower)) {
    severityParts.push("Reported as mild to moderate by patient");
  }

  const tempMatch = lower.match(/\b(9[6-9]|10[0-6])(\.\d)?\s*(f|°f|c|°c|degree|degrees)?\b/i);
  if (tempMatch) {
    severityParts.push(`Temperature mentioned: ${tempMatch[0].toUpperCase()}`);
  }

  if (severityParts.length > 0) {
    info.severity = severityParts.join("; ");
  }

  // Flag uncertain details carefully without inventing
  const uncertain: string[] = [];
  if (hasFever && !tempMatch) {
    uncertain.push("Exact fever temperature reading (°F/°C) not yet measured or reported");
  }
  if (!info.severity && info.mainSymptoms.length > 0) {
    uncertain.push("Symptom severity scale (mild / moderate / severe) not yet specified");
  }

  // 4. Existing conditions, medications, allergies, medical history from transcript OR follow-up Q&A
  const allTexts = [combinedText, ...followUpQA.map((q) => `[${q.field}] ${q.answer}`)];

  for (const qa of followUpQA) {
    const ans = qa.answer.trim();
    if (!ans) continue;
    const ansLower = ans.toLowerCase();
    const neg = isNegativeResponse(ans);

    if (qa.field === "severity") {
      const qaTemp = ansLower.match(/\b(9[6-9]|10[0-6])(\.\d)?\s*(f|°f|c|°c|degree|degrees)?\b/i);
      if (qaTemp) {
        info.severity = info.severity
          ? `${info.severity}; Measured temperature: ${qaTemp[0].toUpperCase()}`
          : `Measured temperature: ${qaTemp[0].toUpperCase()}`;
        // Remove temperature uncertainty
        const idx = uncertain.findIndex((u) => u.toLowerCase().includes("temperature"));
        if (idx >= 0) uncertain.splice(idx, 1);
      } else {
        info.severity = info.severity ? `${info.severity}; ${ans}` : ans;
        const idx = uncertain.findIndex((u) => u.toLowerCase().includes("severity"));
        if (idx >= 0) uncertain.splice(idx, 1);
      }
    } else if (qa.field === "currentMedications") {
      info.currentMedications.push(neg ? "None reported by patient" : ans);
    } else if (qa.field === "knownAllergies") {
      info.knownAllergies.push(neg ? "No known allergies reported by patient" : ans);
    } else if (qa.field === "existingConditions") {
      info.existingConditions.push(neg ? "None reported by patient" : ans);
    } else if (qa.field === "relevantMedicalHistory") {
      info.relevantMedicalHistory.push(neg ? "No prior relevant history reported" : ans);
    } else if (qa.field === "associatedSymptoms") {
      if (!neg) info.associatedSymptoms.push(ans);
    }
  }

  // Also scan main transcript for inline mentions of conditions/meds/allergies
  const fullJoined = allTexts.join(" ");
  if (/\b(diabetes|sugar|bp|blood pressure|hypertension|asthma|thyroid|heart)\b/i.test(combinedText)) {
    const condMatches = combinedText.match(/\b(diabetes|sugar|bp|blood pressure|hypertension|asthma|thyroid)\b/gi);
    if (condMatches) info.existingConditions.push(...condMatches.map((c) => c));
  }
  if (/\b(paracetamol|dolo|crocin|ibuprofen|antibiotic|tablet|maathirai|dawai|medicine)\b/i.test(combinedText)) {
    info.currentMedications.push("Mentioned taking medication in transcript (see original text)");
  }
  if (/\b(allergy|allergic|penicillin|sulfa|dust allergy)\b/i.test(combinedText)) {
    info.knownAllergies.push("Allergy mentioned in transcript (needs confirmation)");
    uncertain.push("Specific allergen reaction details not specified");
  }

  info.associatedSymptoms = dedupe(info.associatedSymptoms);
  info.existingConditions = dedupe(info.existingConditions);
  info.currentMedications = dedupe(info.currentMedications);
  info.knownAllergies = dedupe(info.knownAllergies);
  info.relevantMedicalHistory = dedupe(info.relevantMedicalHistory);
  info.uncertainDetails = dedupe(uncertain);

  // 5. Determine missing information accurately
  const missing: string[] = [];
  if (info.mainSymptoms.length === 0) missing.push("Main symptoms");
  if (!info.duration) missing.push("Duration of symptoms");
  if (!info.severity) missing.push("Severity level");
  if (info.existingConditions.length === 0) missing.push("Existing medical conditions (e.g. diabetes, BP, asthma)");
  if (info.currentMedications.length === 0) missing.push("Current medications taken");
  if (info.knownAllergies.length === 0) missing.push("Known drug or food allergies");
  if (info.relevantMedicalHistory.length === 0) missing.push("Relevant past medical history / recent travel or sick contacts");
  info.missingInformation = missing;

  const nextFollowUp = selectNextFollowUp(info, followUpQA, language);
  const clinicalSummary = buildClinicalSummary({
    originalTranscript: transcript,
    editedTranscript: transcript,
    extractedInfo: info,
    followUpQA,
  });

  return {
    extractedInfo: info,
    nextFollowUp,
    clinicalSummary,
    aiMode: "demo",
    notice: "Running in Demo Mode (Local Intake Engine) — add GEMINI_API_KEY or OPENAI_API_KEY in .env.local for live LLM extraction.",
  };
}

function selectNextFollowUp(
  info: ExtractedMedicalInfo,
  followUpQA: FollowUpQA[],
  language: LanguageCode
): FollowUpQuestion | null {
  const askedFields = new Set(followUpQA.map((q) => q.field));

  const candidates: Array<{
    condition: boolean;
    field: keyof ExtractedMedicalInfo;
    questions: Record<LanguageCode, { q: string; hint: string; quick: { label: string; value: string }[] }>;
    questionEn: string;
  }> = [
    {
      condition:
        !askedFields.has("severity") &&
        (info.severity === null || info.uncertainDetails.some((u) => u.toLowerCase().includes("temperature"))),
      field: "severity",
      questionEn: "Have you checked your temperature with a thermometer, or how severe does it feel (mild, moderate, or severe)?",
      questions: {
        ta: {
          q: "நீங்கள் காய்ச்சல் (temperature) அளந்து பார்த்தீர்களா, அல்லது சிரமம் எவ்வளவு அதிகமாக உள்ளது?",
          hint: "Thermometer reading irundhaa sollunga, illai na mild / moderate / severe nu sollunga.",
          quick: [
            { label: "101°F - 102°F (High)", value: "Around 101 to 102°F, feels moderate to severe" },
            { label: "Not checked / அளக்கவில்லை", value: "Did not check temperature, feels moderate" },
            { label: "Very severe / ரொம்ப அதிகம்", value: "Feels severe, temperature not measured" },
          ],
        },
        en: {
          q: "Have you checked your temperature with a thermometer, or how severe do your symptoms feel right now?",
          hint: "You can share a thermometer reading or say mild, moderate, or severe.",
          quick: [
            { label: "101°F - 102°F", value: "Temperature around 101 to 102°F" },
            { label: "Not measured (Moderate)", value: "Temperature not measured, feels moderate" },
            { label: "Mild", value: "Feels mild" },
          ],
        },
        hi: {
          q: "क्या आपने थर्मामीटर से बुखार नापा है, या लक्षण कितने तेज़ लग रहे हैं?",
          hint: "तापमान बताएं या हल्का / मध्यम / तेज़ बताएं।",
          quick: [
            { label: "101°F - 102°F", value: "Temperature around 101 to 102°F" },
            { label: "नहीं नापा (Not checked)", value: "Temperature not measured, feels moderate" },
            { label: "बहुत तेज़ (Severe)", value: "Feels severe" },
          ],
        },
      },
    },
    {
      condition: !askedFields.has("currentMedications") && info.currentMedications.length === 0,
      field: "currentMedications",
      questionEn: "Are you currently taking any medicines (like fever tablets or daily prescriptions)?",
      questions: {
        ta: {
          q: "இப்போது ஏதேனும் மாத்திரை அல்லது மருந்து சாப்பிட்டுக் கொண்டிருக்கிறீர்களா?",
          hint: "Fever ku tablet edutheengala, alladhu daily medicines edhuvum irukka?",
          quick: [
            { label: "Paracetamol / Dolo 650", value: "Took Paracetamol / Dolo 650 for fever" },
            { label: "No medicines / இல்லை", value: "No current medications" },
          ],
        },
        en: {
          q: "Are you currently taking any medicines, painkillers, or daily prescriptions?",
          hint: "Please mention any tablets taken for these symptoms or regular medicines.",
          quick: [
            { label: "Took Paracetamol", value: "Took Paracetamol for symptoms" },
            { label: "No medications", value: "No current medications" },
          ],
        },
        hi: {
          q: "क्या आप अभी कोई दवा या बुखार की गोली ले रहे हैं?",
          hint: "कोई भी रोज़ की दवा या अभी ली गई गोली बताएं।",
          quick: [
            { label: "Paracetamol / Dolo ली है", value: "Took Paracetamol" },
            { label: "कोई दवा नहीं (None)", value: "No current medications" },
          ],
        },
      },
    },
    {
      condition: !askedFields.has("knownAllergies") && info.knownAllergies.length === 0,
      field: "knownAllergies",
      questionEn: "Do you have any known allergies to medicines, food, or anything else?",
      questions: {
        ta: {
          q: "உங்களுக்கு ஏதேனும் மருந்து அல்லது உணவு அலர்ஜி (allergy) உள்ளதா?",
          hint: "Example: Penicillin, sulfa, dust, or food allergy.",
          quick: [
            { label: "No allergies / அலர்ஜி இல்லை", value: "No known allergies" },
            { label: "Not sure / தெரியவில்லை", value: "Unsure about allergies" },
          ],
        },
        en: {
          q: "Do you have any known allergies to medicines, foods, or anything else?",
          hint: "This helps the doctor avoid unsafe medicines.",
          quick: [
            { label: "No known allergies", value: "No known allergies" },
            { label: "Not sure", value: "Unsure about allergies" },
          ],
        },
        hi: {
          q: "क्या आपको किसी दवा या खाने की चीज़ से एलर्जी (allergy) है?",
          hint: "डॉक्टर की सुरक्षा के लिए यह जानकारी ज़रूरी है।",
          quick: [
            { label: "कोई एलर्जी नहीं (No allergies)", value: "No known allergies" },
            { label: "पता नहीं (Not sure)", value: "Unsure about allergies" },
          ],
        },
      },
    },
    {
      condition: !askedFields.has("existingConditions") && info.existingConditions.length === 0,
      field: "existingConditions",
      questionEn: "Do you have any existing health conditions like diabetes, high blood pressure, or asthma?",
      questions: {
        ta: {
          q: "உங்களுக்கு சர்க்கரை நோய் (diabetes), ரத்த அழுத்தம் (BP), அல்லது ஆஸ்துமா போன்ற பாதிப்புகள் உள்ளனவா?",
          hint: "Sugar, BP, thyroid, asthma irundhaa sollunga.",
          quick: [
            { label: "None / எதுவும் இல்லை", value: "No existing medical conditions" },
            { label: "Diabetes / Sugar", value: "Existing condition: Diabetes" },
            { label: "High BP", value: "Existing condition: Hypertension (BP)" },
          ],
        },
        en: {
          q: "Do you have any existing medical conditions such as diabetes, high blood pressure, or asthma?",
          hint: "Share any long-term health conditions you manage.",
          quick: [
            { label: "None", value: "No existing medical conditions" },
            { label: "Diabetes", value: "Existing condition: Diabetes" },
            { label: "High Blood Pressure", value: "Existing condition: Hypertension" },
          ],
        },
        hi: {
          q: "क्या आपको शुगर (diabetes), बीपी (BP), या अस्थमा जैसी कोई पुरानी बीमारी है?",
          hint: "कोई भी नियमित स्वास्थ्य समस्या हो तो बताएं।",
          quick: [
            { label: "कोई नहीं (None)", value: "No existing medical conditions" },
            { label: "Diabetes / Sugar", value: "Existing condition: Diabetes" },
            { label: "High BP", value: "Existing condition: Hypertension" },
          ],
        },
      },
    },
    {
      condition: !askedFields.has("relevantMedicalHistory") && info.relevantMedicalHistory.length === 0,
      field: "relevantMedicalHistory",
      questionEn: "Have you had any similar illness recently, recent travel, or contact with anyone who was sick?",
      questions: {
        ta: {
          q: "சமீபத்தில் இதேபோல் உடல்நிலை சரியில்லாமல் இருந்ததா, அல்லது வீட்டில் யாருக்கேனும் காய்ச்சல் உள்ளதா?",
          hint: "Recent travel, past surgeries, or sick contact irundhaa sollunga.",
          quick: [
            { label: "No / இல்லை", value: "No recent similar illness or sick contacts" },
            { label: "Family member has fever", value: "Close contact with family member having fever" },
          ],
        },
        en: {
          q: "Have you had any similar symptoms recently, recent travel, surgeries, or contact with someone who is unwell?",
          hint: "Any context helps the clinician during review.",
          quick: [
            { label: "None", value: "No relevant past medical history or sick contacts" },
            { label: "Contact with unwell person", value: "Recent contact with someone having similar symptoms" },
          ],
        },
        hi: {
          q: "क्या हाल में घर में किसी को ऐसी बीमारी हुई है, या आपने कोई यात्रा की है?",
          hint: "पिछली सर्जरी या हाल की बीमारी के बारे में बताएं।",
          quick: [
            { label: "नहीं (None)", value: "No relevant past history or sick contacts" },
            { label: "परिवार में किसी को बुखार है", value: "Contact with family member having fever" },
          ],
        },
      },
    },
  ];

  const next = candidates.find((c) => c.condition);
  if (!next) return null;

  const localized = next.questions[language] ?? next.questions.en;
  return {
    id: `fq-${next.field}`,
    field: next.field,
    questionEn: next.questionEn,
    questionLocalized: localized.q,
    hint: localized.hint,
    quickReplies: localized.quick,
  };
}

export function buildClinicalSummary(params: {
  originalTranscript: string;
  editedTranscript: string;
  extractedInfo: ExtractedMedicalInfo;
  followUpQA: FollowUpQA[];
}): string {
  const { originalTranscript, editedTranscript, extractedInfo, followUpQA } = params;
  const lines: string[] = [
    "MEDIVAANI PATIENT INTAKE SUMMARY (NON-DIAGNOSTIC — REQUIRES CLINICIAN REVIEW)",
    "",
    `Patient Statement (Original): "${originalTranscript.trim()}"`,
  ];

  if (editedTranscript.trim() !== originalTranscript.trim()) {
    lines.push(`Patient Statement (Edited): "${editedTranscript.trim()}"`);
  }

  lines.push(
    "",
    `Main Symptoms: ${extractedInfo.mainSymptoms.length ? extractedInfo.mainSymptoms.join(", ") : "Not clearly specified"}`,
    `Duration: ${extractedInfo.duration ?? "Not reported"}`,
    `Severity / Pattern: ${extractedInfo.severity ?? "Not specified"}`,
    `Associated Symptoms: ${extractedInfo.associatedSymptoms.length ? extractedInfo.associatedSymptoms.join(", ") : "None reported"}`,
    `Existing Medical Conditions: ${extractedInfo.existingConditions.length ? extractedInfo.existingConditions.join(", ") : "Not reported"}`,
    `Current Medications: ${extractedInfo.currentMedications.length ? extractedInfo.currentMedications.join(", ") : "Not reported"}`,
    `Known Allergies: ${extractedInfo.knownAllergies.length ? extractedInfo.knownAllergies.join(", ") : "Not reported"}`,
    `Relevant Medical History: ${extractedInfo.relevantMedicalHistory.length ? extractedInfo.relevantMedicalHistory.join(", ") : "Not reported"}`
  );

  if (followUpQA.length > 0) {
    lines.push("", "Follow-Up Q&A:");
    for (const qa of followUpQA) {
      lines.push(`- Q: ${qa.question} -> A: ${qa.answer}`);
    }
  }

  if (extractedInfo.uncertainDetails.length > 0) {
    lines.push("", `Uncertain / Needs Clarification: ${extractedInfo.uncertainDetails.join("; ")}`);
  }

  if (extractedInfo.missingInformation.length > 0) {
    lines.push(`Missing Information: ${extractedInfo.missingInformation.join("; ")}`);
  }

  return lines.join("\n");
}

async function callGeminiExtraction(
  transcript: string,
  followUpQA: FollowUpQA[],
  language: LanguageCode
): Promise<ExtractionResponse | null> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;

  const qaBlock =
    followUpQA.length > 0
      ? followUpQA.map((q) => `Q (${q.field}): ${q.question}\nA: ${q.answer}`).join("\n\n")
      : "None yet.";

  const prompt = `Analyze this patient intake transcript (language preference: ${language}, may contain Tamil-English code-switching or Hindi-English code-switching).
Original/Edited Transcript:
"""
${transcript}
"""

Follow-Up Questions & Answers so far:
${qaBlock}

Return JSON with this exact structure:
{
  "extractedInfo": {
    "mainSymptoms": string[],
    "duration": string | null,
    "severity": string | null,
    "associatedSymptoms": string[],
    "existingConditions": string[],
    "currentMedications": string[],
    "knownAllergies": string[],
    "relevantMedicalHistory": string[],
    "uncertainDetails": string[],
    "missingInformation": string[]
  }
}`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SAFETY_SYSTEM_PROMPT }] },
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.1,
          thinkingConfig: { thinkingBudget: 0 },
        },
      }),
    }
  );

  if (!res.ok) return null;
  const data = await res.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) return null;

  const parsed = JSON.parse(rawText) as { extractedInfo?: Partial<ExtractedMedicalInfo> };
  if (!parsed.extractedInfo) return null;

  const normalized = normalizeExtracted(parsed.extractedInfo);
  return {
    extractedInfo: normalized,
    nextFollowUp: selectNextFollowUp(normalized, followUpQA, language),
    clinicalSummary: buildClinicalSummary({
      originalTranscript: transcript,
      editedTranscript: transcript,
      extractedInfo: normalized,
      followUpQA,
    }),
    aiMode: "gemini",
  };
}

async function callOpenAiExtraction(
  transcript: string,
  followUpQA: FollowUpQA[],
  language: LanguageCode
): Promise<ExtractionResponse | null> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) return null;

  const qaBlock =
    followUpQA.length > 0
      ? followUpQA.map((q) => `Q (${q.field}): ${q.question}\nA: ${q.answer}`).join("\n\n")
      : "None yet.";

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    signal: AbortSignal.timeout(8000),
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      temperature: 0.1,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SAFETY_SYSTEM_PROMPT },
        {
          role: "user",
          content: `Language: ${language}\nTranscript:\n${transcript}\n\nFollow-Up Q&A:\n${qaBlock}\n\nReturn JSON with key "extractedInfo" containing mainSymptoms, duration, severity, associatedSymptoms, existingConditions, currentMedications, knownAllergies, relevantMedicalHistory, uncertainDetails, missingInformation.`,
        },
      ],
    }),
  });

  if (!res.ok) return null;
  const data = await res.json();
  const rawText = data?.choices?.[0]?.message?.content;
  if (!rawText) return null;

  const parsed = JSON.parse(rawText) as { extractedInfo?: Partial<ExtractedMedicalInfo> };
  if (!parsed.extractedInfo) return null;

  const normalized = normalizeExtracted(parsed.extractedInfo);
  return {
    extractedInfo: normalized,
    nextFollowUp: selectNextFollowUp(normalized, followUpQA, language),
    clinicalSummary: buildClinicalSummary({
      originalTranscript: transcript,
      editedTranscript: transcript,
      extractedInfo: normalized,
      followUpQA,
    }),
    aiMode: "openai",
  };
}

function normalizeExtracted(raw: Partial<ExtractedMedicalInfo>): ExtractedMedicalInfo {
  const arr = (v: unknown) => (Array.isArray(v) ? v.map((x) => String(x)).filter(Boolean) : []);
  return {
    mainSymptoms: arr(raw.mainSymptoms),
    duration: typeof raw.duration === "string" && raw.duration.trim() ? raw.duration.trim() : null,
    severity: typeof raw.severity === "string" && raw.severity.trim() ? raw.severity.trim() : null,
    associatedSymptoms: arr(raw.associatedSymptoms),
    existingConditions: arr(raw.existingConditions),
    currentMedications: arr(raw.currentMedications),
    knownAllergies: arr(raw.knownAllergies),
    relevantMedicalHistory: arr(raw.relevantMedicalHistory),
    uncertainDetails: arr(raw.uncertainDetails),
    missingInformation: arr(raw.missingInformation),
  };
}

export async function extractMedicalInfo(params: {
  transcript: string;
  followUpQA?: FollowUpQA[];
  language?: LanguageCode;
}): Promise<ExtractionResponse> {
  const transcript = params.transcript.trim();
  const followUpQA = params.followUpQA ?? [];
  const language: LanguageCode = params.language ?? "en";

  try {
    const geminiResult = await callGeminiExtraction(transcript, followUpQA, language);
    if (geminiResult) return geminiResult;

    const openAiResult = await callOpenAiExtraction(transcript, followUpQA, language);
    if (openAiResult) return openAiResult;
  } catch (err) {
    console.warn("External AI extraction failed, falling back to Demo Mode:", err);
  }

  return runDemoExtraction(transcript, followUpQA, language);
}

export function getActiveAiMode(): AiMode {
  if (process.env.GEMINI_API_KEY) return "gemini";
  if (process.env.OPENAI_API_KEY) return "openai";
  return "demo";
}
