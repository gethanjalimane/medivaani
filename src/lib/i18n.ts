import { LanguageCode } from "@/types/intake";

export interface LanguageStrings {
  code: LanguageCode;
  nativeName: string;
  englishName: string;
  speechLang: string;
  tagline: string;
  startNew: string;
  startNewDesc: string;
  viewPrevious: string;
  viewPreviousDesc: string;
  selectLanguage: string;
  consentTitle: string;
  consentBody: string;
  consentCheckbox: string;
  consentProceed: string;
  patientNameLabel: string;
  patientNamePlaceholder: string;
  patientAgeLabel: string;
  patientAgePlaceholder: string;
  micPromptTitle: string;
  micPromptSubtitle: string;
  tapToSpeak: string;
  listening: string;
  stopListening: string;
  demoVoiceBtn: string;
  manualEntryLabel: string;
  manualEntryPlaceholder: string;
  analyzeBtn: string;
  analyzing: string;
  editTranscriptHint: string;
  followUpTitle: string;
  followUpSubtitle: string;
  answerPlaceholder: string;
  submitAnswer: string;
  skipQuestion: string;
  summaryTitle: string;
  saveConsultation: string;
  saving: string;
  savedSuccess: string;
  printSummary: string;
  safetyBanner: string;
  sampleStatement: string;
  sampleLabel: string;
}

export const LANGUAGE_OPTIONS: Record<LanguageCode, LanguageStrings> = {
  ta: {
    code: "ta",
    nativeName: "தமிழ் / Tanglish",
    englishName: "Tamil (Code-Switch Supported)",
    speechLang: "en-IN",
    tagline: "உங்கள் உடல்நலப் பிரச்சனைகளை உங்கள் மொழியில் எளிதாகப் பேசுங்கள்",
    startNew: "புதிய ஆலோசனை தொடங்கு (Start New Consultation)",
    startNewDesc: "குரல் அல்லது உரை மூலம் உங்கள் அறிகுறிகளைப் பதிவு செய்யவும்",
    viewPrevious: "முந்தைய ஆலோசனைகள் (Previous Consultations)",
    viewPreviousDesc: "சேமிக்கப்பட்ட சுருக்கங்கள் மற்றும் மருத்துவர் பார்வையைப் பார்க்கவும்",
    selectLanguage: "உங்கள் விருப்ப மொழியைத் தேர்ந்தெடுக்கவும்",
    consentTitle: "பதிவு செய்வதற்கு முன் அனுமதி (Recording Consent)",
    consentBody:
      "MediVaani ஒரு நோயாளி தகவல் சேகரிப்பு உதவியாளர் மட்டுமே. இது நோயைக் கண்டறியவோ மருந்து எழுதவோ செய்யாது. உங்கள் குரல்/உரை மருத்துவருக்கான சுருக்கமாக மாற்றப்படும்.",
    consentCheckbox:
      "மருத்துவ ஆலோசனைக்காக எனது அறிகுறிகளைப் பதிவு செய்ய சம்மதிக்கிறேன் (I consent to record my intake details).",
    consentProceed: "தொடரவும் (Continue)",
    patientNameLabel: "நோயாளியின் பெயர் (Patient Name)",
    patientNamePlaceholder: "எ.கா. கார்த்திக் / Karthik",
    patientAgeLabel: "வயது (Age - Optional)",
    patientAgePlaceholder: "எ.கா. 34",
    micPromptTitle: "உங்கள் அறிகுறிகளைச் சொல்லுங்கள்",
    micPromptSubtitle:
      "தமிழ் அல்லது தமிழ்-ஆங்கிலம் கலந்து இயல்பாகப் பேசலாம் (Tamil-English code-switching supported).",
    tapToSpeak: "பேச அழுத்தவும் (Tap to Speak)",
    listening: "கேட்கிறது... பேசுங்கள் (Listening...)",
    stopListening: "நிறுத்து (Stop)",
    demoVoiceBtn: "மாதிரி குரலை இயக்கு (Demo Tamil-English Voice)",
    manualEntryLabel: "அல்லது இங்கே தட்டச்சு செய்யவும் / திருத்தவும் (Type or Edit Transcript)",
    manualEntryPlaceholder:
      "உங்கள் அறிகுறிகளை இங்கே எழுதவும்... (எ.கா. Doctor, enakku three days ah fever irukku...)",
    analyzeBtn: "தகவலைச் சேகரி (Analyze Symptoms)",
    analyzing: "AI தகவல்களைப் பகுப்பாய்வு செய்கிறது...",
    editTranscriptHint: "தேவைப்பட்டால் மேலே உள்ள உரையை நீங்களே திருத்தலாம்.",
    followUpTitle: "மருத்துவருக்கான கூடுதல் கேள்வி (Follow-up Question)",
    followUpSubtitle: "துல்லியமான சுருக்கத்திற்கு ஒரு நேரத்தில் ஒரு கேள்விக்கு பதிலளிக்கவும்.",
    answerPlaceholder: "குரல் அல்லது உரையில் பதிலளிக்கவும்...",
    submitAnswer: "பதிலைச் சமர்ப்பி (Submit Answer)",
    skipQuestion: "தவிர்க்கவும் (Skip)",
    summaryTitle: "மருத்துவ சுருக்கம் (Clinical Intake Summary)",
    saveConsultation: "சேமிக்கவும் (Save Record)",
    saving: "சேமிக்கிறது...",
    savedSuccess: "மருத்துவர் பார்வைக்காக வெற்றிகரமாக சேமிக்கப்பட்டது!",
    printSummary: "அச்சிடு (Print Summary)",
    safetyBanner:
      "பாதுகாப்பு அறிவிப்பு: இது நோயறிதல் கருவி அல்ல. மருத்துவ நிபுணரின் சரிபார்ப்பு அவசியம்.",
    sampleStatement:
      "Doctor, enakku three days ah fever irukku. Night time la romba adhigama irukku. Body pain um irukku.",
    sampleLabel: "Hackathon Demo Scenario (Tamil-English)",
  },
  en: {
    code: "en",
    nativeName: "English",
    englishName: "English",
    speechLang: "en-IN",
    tagline: "Speak naturally about your health concerns in simple words",
    startNew: "Start New Consultation",
    startNewDesc: "Describe your symptoms using voice or easy text entry",
    viewPrevious: "View Previous Consultations",
    viewPreviousDesc: "Open past intake records and doctor review status",
    selectLanguage: "Choose Your Preferred Language",
    consentTitle: "Patient Consent Before Recording",
    consentBody:
      "MediVaani is a patient intake assistant only — it does not diagnose conditions or prescribe medicines. Your spoken or typed details are organized for a healthcare professional to review.",
    consentCheckbox:
      "I understand and give consent to record my health concerns for clinical intake.",
    consentProceed: "Consent & Start Intake",
    patientNameLabel: "Patient Name",
    patientNamePlaceholder: "e.g. Priya Sharma",
    patientAgeLabel: "Age (Optional)",
    patientAgePlaceholder: "e.g. 32",
    micPromptTitle: "Tell us how you are feeling",
    micPromptSubtitle:
      "Tap the big microphone button and speak naturally at your own pace.",
    tapToSpeak: "Tap Microphone to Speak",
    listening: "Listening... Speak clearly",
    stopListening: "Stop Recording",
    demoVoiceBtn: "Play Hackathon Demo Voice (Tamil-English)",
    manualEntryLabel: "Review, Edit, or Type Symptoms Manually",
    manualEntryPlaceholder:
      "Type or edit what you would like to tell the doctor...",
    analyzeBtn: "Extract Medical Details",
    analyzing: "Analyzing symptoms safely...",
    editTranscriptHint: "You can edit any word above before continuing.",
    followUpTitle: "Quick Follow-Up Question",
    followUpSubtitle: "Answering one question at a time helps your doctor prepare.",
    answerPlaceholder: "Speak or type your answer here...",
    submitAnswer: "Send Answer",
    skipQuestion: "Skip for now",
    summaryTitle: "Structured Clinical Intake Summary",
    saveConsultation: "Save to Doctor Queue",
    saving: "Saving record...",
    savedSuccess: "Consultation saved and ready for doctor review!",
    printSummary: "Print Summary",
    safetyBanner:
      "Intake Assistant Only — Not a diagnostic tool. Requires healthcare professional review.",
    sampleStatement:
      "I have had a sore throat and dry cough for 4 days, with mild fever since yesterday evening.",
    sampleLabel: "English Sample Statement",
  },
  hi: {
    code: "hi",
    nativeName: "हिन्दी / Hinglish",
    englishName: "Hindi",
    speechLang: "hi-IN",
    tagline: "अपनी सेहत की समस्या अपनी भाषा में आसानी से बताएं",
    startNew: "नया परामर्श शुरू करें (Start New Consultation)",
    startNewDesc: "आवाज़ या लिखकर अपने लक्षण आसानी से बताएं",
    viewPrevious: "पिछले परामर्श देखें (Previous Consultations)",
    viewPreviousDesc: "सहेजे गए सारांश और डॉक्टर की समीक्षा देखें",
    selectLanguage: "अपनी पसंदीदा भाषा चुनें",
    consentTitle: "रिकॉर्डिंग से पहले सहमति (Consent)",
    consentBody:
      "MediVaani केवल एक मरीज़ जानकारी सहायक है। यह बीमारी का निदान नहीं करता और न ही दवा लिखता है। आपकी जानकारी डॉक्टर की समीक्षा के लिए व्यवस्थित की जाएगी।",
    consentCheckbox:
      "मैं डॉक्टर को दिखाने के लिए अपने लक्षण रिकॉर्ड करने की सहमति देता/देती हूँ।",
    consentProceed: "आगे बढ़ें (Continue)",
    patientNameLabel: "मरीज़ का नाम (Patient Name)",
    patientNamePlaceholder: "जैसे: रमेश कुमार / Ramesh",
    patientAgeLabel: "उम्र (Age - Optional)",
    patientAgePlaceholder: "जैसे: 42",
    micPromptTitle: "अपने लक्षण बताएं",
    micPromptSubtitle: "माइक बटन दबाएं और हिंदी या हिंग्लिश में आराम से बोलें।",
    tapToSpeak: "बोलने के लिए दबाएं (Tap to Speak)",
    listening: "सुन रहे हैं... बोलिए (Listening...)",
    stopListening: "रोकें (Stop)",
    demoVoiceBtn: "डेमो आवाज़ चलाएं (Demo Tamil-English Voice)",
    manualEntryLabel: "या यहाँ लिखें / सुधारें (Type or Edit Transcript)",
    manualEntryPlaceholder: "अपने लक्षण यहाँ लिखें...",
    analyzeBtn: "जानकारी निकालें (Analyze Symptoms)",
    analyzing: "AI जानकारी का विश्लेषण कर रहा है...",
    editTranscriptHint: "आप ऊपर लिखे शब्दों को कभी भी सुधार सकते हैं।",
    followUpTitle: "डॉक्टर के लिए एक और सवाल (Follow-up Question)",
    followUpSubtitle: "सही सारांश के लिए एक-एक करके सवाल का जवाब दें।",
    answerPlaceholder: "बोलकर या लिखकर जवाब दें...",
    submitAnswer: "जवाब भेजें (Submit Answer)",
    skipQuestion: "छोड़ें (Skip)",
    summaryTitle: "क्लिनिकल सारांश (Clinical Intake Summary)",
    saveConsultation: "सहेजें (Save Record)",
    saving: "सहेजा जा रहा है...",
    savedSuccess: "डॉक्टर की समीक्षा के लिए सफलतापूर्वक सहेजा गया!",
    printSummary: "प्रिंट करें (Print Summary)",
    safetyBanner:
      "सुरक्षा सूचना: यह निदान उपकरण नहीं है। डॉक्टर द्वारा समीक्षा आवश्यक है।",
    sampleStatement:
      "Doctor, mujhe teen din se bukhar aur sar dard hai. Raat ko bukhar zyada ho jata hai.",
    sampleLabel: "Hindi-English Sample Statement",
  },
};
