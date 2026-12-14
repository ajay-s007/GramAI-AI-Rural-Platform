import { LanguageCode } from "../types";

export interface LanguageMeta {
  code: LanguageCode;
  englishName: string;
  nativeName: string;
  speechLocale: string;
  scheduledIndian: boolean;
}

export interface IndianStateMeta {
  code: string;
  name: string;
  type: "state" | "ut";
  capital: string;
  coords: { lat: number; lng: number };
  languages: LanguageCode[];
}

export const ALL_LANGUAGES: Record<LanguageCode, LanguageMeta> = {
  en: { code: "en", englishName: "English", nativeName: "English", speechLocale: "en-IN", scheduledIndian: false },
  ta: { code: "ta", englishName: "Tamil", nativeName: "தமிழ்", speechLocale: "ta-IN", scheduledIndian: true },
  hi: { code: "hi", englishName: "Hindi", nativeName: "हिन्दी", speechLocale: "hi-IN", scheduledIndian: true },
  ml: { code: "ml", englishName: "Malayalam", nativeName: "മലയാളം", speechLocale: "ml-IN", scheduledIndian: true },
  kn: { code: "kn", englishName: "Kannada", nativeName: "ಕನ್ನಡ", speechLocale: "kn-IN", scheduledIndian: true },
  te: { code: "te", englishName: "Telugu", nativeName: "తెలుగు", speechLocale: "te-IN", scheduledIndian: true },
  mr: { code: "mr", englishName: "Marathi", nativeName: "मराठी", speechLocale: "mr-IN", scheduledIndian: true },
  bn: { code: "bn", englishName: "Bengali", nativeName: "বাংলা", speechLocale: "bn-IN", scheduledIndian: true },
  pa: { code: "pa", englishName: "Punjabi", nativeName: "ਪੰਜਾਬੀ", speechLocale: "pa-IN", scheduledIndian: true },
  gu: { code: "gu", englishName: "Gujarati", nativeName: "ગુજરાતી", speechLocale: "gu-IN", scheduledIndian: true },
  or: { code: "or", englishName: "Odia", nativeName: "ଓଡ଼ିଆ", speechLocale: "or-IN", scheduledIndian: true },
  as: { code: "as", englishName: "Assamese", nativeName: "অসমীয়া", speechLocale: "as-IN", scheduledIndian: true },
  ur: { code: "ur", englishName: "Urdu", nativeName: "اردو", speechLocale: "ur-IN", scheduledIndian: true },
  ks: { code: "ks", englishName: "Kashmiri", nativeName: "कॉशुर / کٲشُر", speechLocale: "ks-IN", scheduledIndian: true },
  doi: { code: "doi", englishName: "Dogri", nativeName: "डोगरी", speechLocale: "hi-IN", scheduledIndian: true },
  kok: { code: "kok", englishName: "Konkani", nativeName: "कोंकणी", speechLocale: "kok-IN", scheduledIndian: true },
  mai: { code: "mai", englishName: "Maithili", nativeName: "मैथिली", speechLocale: "hi-IN", scheduledIndian: true },
  mni: { code: "mni", englishName: "Manipuri", nativeName: "মৈতৈলোন্", speechLocale: "mni-IN", scheduledIndian: true },
  ne: { code: "ne", englishName: "Nepali", nativeName: "नेपाली", speechLocale: "ne-NP", scheduledIndian: true },
  brx: { code: "brx", englishName: "Bodo", nativeName: "बड़ो", speechLocale: "hi-IN", scheduledIndian: true },
  sat: { code: "sat", englishName: "Santali", nativeName: "ᱥᱟᱱᱛᱟᱲᱤ", speechLocale: "sat-IN", scheduledIndian: true },
  sd: { code: "sd", englishName: "Sindhi", nativeName: "सिन्धी / سنڌي", speechLocale: "sd-IN", scheduledIndian: true },
  sa: { code: "sa", englishName: "Sanskrit", nativeName: "संस्कृतम्", speechLocale: "sa-IN", scheduledIndian: true },
};

export const LANGUAGE_LIST: LanguageMeta[] = Object.values(ALL_LANGUAGES);

// All 28 Indian States and 8 Union Territories (36 total)
export const INDIAN_STATES_AND_UTS: IndianStateMeta[] = [
  // 28 States
  { code: "AP", name: "Andhra Pradesh", type: "state", capital: "Vijayawada", coords: { lat: 16.5062, lng: 80.648 }, languages: ["te", "ur", "en"] },
  { code: "AR", name: "Arunachal Pradesh", type: "state", capital: "Itanagar", coords: { lat: 27.0844, lng: 93.6053 }, languages: ["hi", "as", "ne", "en"] },
  { code: "AS", name: "Assam", type: "state", capital: "Guwahati", coords: { lat: 26.1445, lng: 91.7362 }, languages: ["as", "brx", "bn", "hi", "en"] },
  { code: "BR", name: "Bihar", type: "state", capital: "Patna", coords: { lat: 25.5941, lng: 85.1376 }, languages: ["hi", "mai", "ur", "en"] },
  { code: "CG", name: "Chhattisgarh", type: "state", capital: "Raipur", coords: { lat: 21.2514, lng: 81.6296 }, languages: ["hi", "or", "en"] },
  { code: "GA", name: "Goa", type: "state", capital: "Panaji", coords: { lat: 15.4909, lng: 73.8278 }, languages: ["kok", "mr", "kn", "en"] },
  { code: "GJ", name: "Gujarat", type: "state", capital: "Gandhinagar", coords: { lat: 23.2156, lng: 72.6369 }, languages: ["gu", "hi", "sd", "en"] },
  { code: "HR", name: "Haryana", type: "state", capital: "Chandigarh", coords: { lat: 30.7333, lng: 76.7794 }, languages: ["hi", "pa", "ur", "en"] },
  { code: "HP", name: "Himachal Pradesh", type: "state", capital: "Shimla", coords: { lat: 31.1048, lng: 77.1734 }, languages: ["hi", "pa", "sa", "en"] },
  { code: "JH", name: "Jharkhand", type: "state", capital: "Ranchi", coords: { lat: 23.3441, lng: 85.3096 }, languages: ["hi", "sat", "bn", "ur", "mai", "en"] },
  { code: "KA", name: "Karnataka", type: "state", capital: "Bengaluru", coords: { lat: 12.9716, lng: 77.5946 }, languages: ["kn", "ur", "mr", "te", "ta", "en"] },
  { code: "KL", name: "Kerala", type: "state", capital: "Thiruvananthapuram", coords: { lat: 8.5241, lng: 76.9366 }, languages: ["ml", "ta", "kn", "en"] },
  { code: "MP", name: "Madhya Pradesh", type: "state", capital: "Bhopal", coords: { lat: 23.2599, lng: 77.4126 }, languages: ["hi", "mr", "ur", "en"] },
  { code: "MH", name: "Maharashtra", type: "state", capital: "Mumbai", coords: { lat: 19.076, lng: 72.8777 }, languages: ["mr", "hi", "ur", "gu", "en"] },
  { code: "MN", name: "Manipur", type: "state", capital: "Imphal", coords: { lat: 24.817, lng: 93.9368 }, languages: ["mni", "ne", "hi", "en"] },
  { code: "ML", name: "Meghalaya", type: "state", capital: "Shillong", coords: { lat: 25.5788, lng: 91.8933 }, languages: ["bn", "as", "hi", "ne", "en"] },
  { code: "MZ", name: "Mizoram", type: "state", capital: "Aizawl", coords: { lat: 23.7271, lng: 92.7176 }, languages: ["hi", "bn", "mni", "en"] },
  { code: "NL", name: "Nagaland", type: "state", capital: "Kohima", coords: { lat: 25.6751, lng: 94.1086 }, languages: ["hi", "as", "ne", "en"] },
  { code: "OD", name: "Odisha", type: "state", capital: "Bhubaneswar", coords: { lat: 20.2961, lng: 85.8245 }, languages: ["or", "sat", "hi", "te", "bn", "en"] },
  { code: "PB", name: "Punjab", type: "state", capital: "Chandigarh", coords: { lat: 30.901, lng: 75.8573 }, languages: ["pa", "hi", "ur", "en"] },
  { code: "RJ", name: "Rajasthan", type: "state", capital: "Jaipur", coords: { lat: 26.9124, lng: 75.7873 }, languages: ["hi", "pa", "sd", "gu", "en"] },
  { code: "SK", name: "Sikkim", type: "state", capital: "Gangtok", coords: { lat: 27.3314, lng: 88.6138 }, languages: ["ne", "hi", "bn", "en"] },
  { code: "TN", name: "Tamil Nadu", type: "state", capital: "Thanjavur", coords: { lat: 10.787, lng: 79.1378 }, languages: ["ta", "en"] },
  { code: "TS", name: "Telangana", type: "state", capital: "Hyderabad", coords: { lat: 17.385, lng: 78.4867 }, languages: ["te", "ur", "hi", "mr", "en"] },
  { code: "TR", name: "Tripura", type: "state", capital: "Agartala", coords: { lat: 23.8315, lng: 91.2868 }, languages: ["bn", "mni", "hi", "en"] },
  { code: "UP", name: "Uttar Pradesh", type: "state", capital: "Lucknow", coords: { lat: 26.8467, lng: 80.9462 }, languages: ["hi", "ur", "sa", "en"] },
  { code: "UK", name: "Uttarakhand", type: "state", capital: "Dehradun", coords: { lat: 30.3165, lng: 78.0322 }, languages: ["hi", "sa", "ur", "pa", "ne", "en"] },
  { code: "WB", name: "West Bengal", type: "state", capital: "Kolkata", coords: { lat: 22.5726, lng: 88.3639 }, languages: ["bn", "ne", "sat", "hi", "ur", "en"] },
  // 8 Union Territories
  { code: "AN", name: "Andaman & Nicobar Islands", type: "ut", capital: "Port Blair", coords: { lat: 11.6234, lng: 92.7265 }, languages: ["hi", "bn", "ta", "te", "ml", "en"] },
  { code: "CH", name: "Chandigarh", type: "ut", capital: "Chandigarh", coords: { lat: 30.7333, lng: 76.7794 }, languages: ["pa", "hi", "en"] },
  { code: "DN", name: "Dadra & Nagar Haveli and Daman & Diu", type: "ut", capital: "Daman", coords: { lat: 20.3974, lng: 72.8328 }, languages: ["gu", "mr", "hi", "en"] },
  { code: "DL", name: "Delhi (NCT)", type: "ut", capital: "New Delhi", coords: { lat: 28.6139, lng: 77.209 }, languages: ["hi", "pa", "ur", "en"] },
  { code: "JK", name: "Jammu & Kashmir", type: "ut", capital: "Srinagar", coords: { lat: 34.0837, lng: 74.7973 }, languages: ["ks", "ur", "doi", "hi", "pa", "en"] },
  { code: "LA", name: "Ladakh", type: "ut", capital: "Leh", coords: { lat: 34.1526, lng: 77.5771 }, languages: ["hi", "ur", "en"] },
  { code: "LD", name: "Lakshadweep", type: "ut", capital: "Kavaratti", coords: { lat: 10.5593, lng: 72.6358 }, languages: ["ml", "en"] },
  { code: "PY", name: "Puducherry", type: "ut", capital: "Puducherry", coords: { lat: 11.9416, lng: 79.8083 }, languages: ["ta", "ml", "te", "en"] },
];

export function getStateByCode(code: string): IndianStateMeta {
  return (
    INDIAN_STATES_AND_UTS.find((s) => s.code === code) ??
    INDIAN_STATES_AND_UTS.find((s) => s.code === "TN")!
  );
}

export function getLanguagesForState(stateCode: string): LanguageMeta[] {
  const state = getStateByCode(stateCode);
  const codes = state.languages.includes("en")
    ? state.languages
    : [...state.languages, "en" as LanguageCode];
  return codes.map((c) => ALL_LANGUAGES[c]).filter(Boolean);
}
