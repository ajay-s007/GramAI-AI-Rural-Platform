import { AppSection, BilingualText, VerifiedResource } from "../types";

export const OFFICIAL_PORTAL_STRIP = [
  {
    name: "PM-KISAN",
    domain: "pmkisan.gov.in",
    url: "https://pmkisan.gov.in/",
  },
  {
    name: "Farmers' Portal",
    domain: "farmer.gov.in",
    url: "https://farmer.gov.in/",
  },
  {
    name: "myScheme India",
    domain: "myscheme.gov.in",
    url: "https://www.myscheme.gov.in/",
  },
  {
    name: "India.gov.in",
    domain: "india.gov.in",
    url: "https://www.india.gov.in/",
  },
];

export const SAMPLE_AI_PROMPTS: Array<{
  topic: AppSection;
  label: BilingualText;
  prompt: BilingualText;
}> = [
  {
    topic: "agriculture",
    label: { en: "Crops & Soil Health", ta: "பயிர்கள் & மண் வளம்" },
    prompt: {
      en: "How do I get a free Soil Health Card and what are the official paddy MSP guidelines for this season?",
      ta: "இலவச மண் வள அட்டை (Soil Health Card) பெறுவது எப்படி மற்றும் இந்தப் பருவ நெல் குறைந்தபட்ச ஆதார விலை விவரம் என்ன?",
    },
  },
  {
    topic: "schemes",
    label: { en: "PM-KISAN & Crop Insurance", ta: "PM-KISAN & பயிர் காப்பீடு" },
    prompt: {
      en: "What documents are needed for PM-KISAN e-KYC and PMFBY crop insurance registration?",
      ta: "PM-KISAN e-KYC மற்றும் பயிர் காப்பீடு (PMFBY) பதிவு செய்ய என்னென்ன ஆவணங்கள் தேவை?",
    },
  },
  {
    topic: "education",
    label: { en: "Rural Scholarships", ta: "கல்வி உதவித்தொகை" },
    prompt: {
      en: "Which National Scholarship Portal (NSP) and state scholarship programs are open for rural college students?",
      ta: "கிராமப்புற கல்லூரி மாணவர்களுக்கான தேசிய கல்வி உதவித்தொகை (NSP) மற்றும் மாநில கல்வித் திட்டங்கள் எவை?",
    },
  },
  {
    topic: "services",
    label: { en: "State e-Governance & CSC", ta: "மாநில இ-சேவை & CSC" },
    prompt: {
      en: "How can I apply for an income or community certificate through my State e-Governance portal or nearest CSC?",
      ta: "மாநில இ-சேவை தளம் அல்லது அருகிலுள்ள பொது சேவை மையம் மூலம் வருமானம் மற்றும் சாதி சான்றிதழ் பெறுவது எப்படி?",
    },
  },
];

export const SECTION_CATEGORIES: Record<
  "agriculture" | "schemes" | "education" | "services",
  Array<{ id: string; label: BilingualText }>
> = {
  agriculture: [
    { id: "all", label: { en: "All", ta: "அனைத்தும்" } },
    { id: "advisory", label: { en: "Crop & Soil", ta: "பயிர் & மண்" } },
    { id: "market", label: { en: "Market & MSP", ta: "சந்தை & விலை" } },
    { id: "weather", label: { en: "Weather & Insurance", ta: "வானிலை & காப்பீடு" } },
  ],
  schemes: [
    { id: "all", label: { en: "All", ta: "அனைத்தும்" } },
    { id: "farmers", label: { en: "Farmers", ta: "விவசாயிகள்" } },
    { id: "welfare", label: { en: "Health & Housing", ta: "சுகாதாரம் & வீடு" } },
    { id: "livelihood", label: { en: "Work & Women", ta: "வேலை & மகளிர்" } },
  ],
  education: [
    { id: "all", label: { en: "All", ta: "அனைத்தும்" } },
    { id: "scholarships", label: { en: "Scholarships", ta: "உதவித்தொகை" } },
    { id: "skills", label: { en: "Skill Training", ta: "திறன் பயிற்சி" } },
    { id: "learning", label: { en: "School & Jobs", ta: "பள்ளி & வேலை" } },
  ],
  services: [
    { id: "all", label: { en: "All", ta: "அனைத்தும்" } },
    { id: "egov", label: { en: "e-Governance & CSC", ta: "இ-சேவை & CSC" } },
    { id: "health", label: { en: "Health & Emergency", ta: "மருத்துவம் & அவசரம்" } },
    { id: "banking", label: { en: "Banking & Legal", ta: "வங்கி & சட்டம்" } },
  ],
};

export const VERIFIED_RESOURCES: VerifiedResource[] = [
  // ================= AGRICULTURE =================
  {
    id: "agri-tnau",
    section: "agriculture",
    stateCode: "TN",
    category: "advisory",
    categoryLabel: { en: "Crop & Soil", ta: "பயிர் & மண்" },
    title: {
      en: "TNAU Agritech Portal",
      ta: "தமிழ்நாடு வேளாண்மைப் பல்கலைக்கழக இணையதளம்",
    },
    authority: {
      en: "Tamil Nadu Agricultural University",
      ta: "தமிழ்நாடு வேளாண்மைப் பல்கலைக்கழகம் (TNAU)",
    },
    summary: {
      en: "Official bilingual crop production guides, pest and disease management, organic farming methods, and Tamil Nadu state crop advisories.",
      ta: "நெல், கரும்பு, பயறு வகைகளுக்கான சாகுபடி முறைகள், பூச்சி நோய் கட்டுப்பாடு மற்றும் இயற்கை வேளாண் வழிகாட்டிகள்.",
    },
    highlights: {
      en: [
        "Crop-wise package of practices for Tamil Nadu",
        "Integrated Pest Management (IPM) & organic inputs",
        "Dedicated Tamil crop & horticulture guides",
      ],
      ta: [
        "தமிழ்நாடு பருவங்களுக்கு ஏற்ப பயிர் சாகுபடி வழிகாட்டி",
        "ஒருங்கிணைந்த பூச்சி நோய் மேலாண்மை ஆலோசனைகள்",
        "தமிழிலேயே விரிவான வேளாண் தொழில்நுட்ப தகவல்கள்",
      ],
    },
    officialUrl: "https://agritech.tnau.ac.in/",
    sourceLabel: "agritech.tnau.ac.in",
    aiPrompt: {
      en: "Give me TNAU-recommended best practices for paddy cultivation and pest control in Tamil Nadu.",
      ta: "தமிழ்நாட்டில் நெல் சாகுபடி மற்றும் பூச்சி கட்டுப்பாட்டிற்கான TNAU பரிந்துரைகளைத் தமிழில் விளக்கவும்.",
    },
  },
  {
    id: "agri-kcc",
    section: "agriculture",
    category: "advisory",
    categoryLabel: { en: "Crop & Soil", ta: "பயிர் & மண்" },
    title: {
      en: "Kisan Call Centre & Soil Health Card",
      ta: "கிசான் அழைப்பு மையம் & மண் வள அட்டை",
    },
    authority: {
      en: "Ministry of Agriculture & Farmers Welfare",
      ta: "மத்திய வேளாண்மை மற்றும் விவசாயிகள் நல அமைச்சகம்",
    },
    summary: {
      en: "Free toll-free agricultural expert consultation in local languages (including Tamil) from 6 AM to 10 PM daily, alongside soil nutrient testing portals.",
      ta: "தினமும் காலை 6 மணி முதல் இரவு 10 மணி வரை தமிழ் உள்ளிட்ட உள்ளூர் மொழிகளில் இலவச வேளாண் நிபுணர் ஆலோசனை மற்றும் மண் பரிசோதனை விவரம்.",
    },
    highlights: {
      en: [
        "Toll-free expert support: 1800-180-1551",
        "Soil nutrient status & fertilizer dose recommendations",
        "Available across all Indian States & UTs",
      ],
      ta: [
        "கட்டணமில்லா வேளாண் ஆலோசனை எண்: 1800-180-1551",
        "மண் பரிசோதனை அடிப்படையில் உர அளவு பரிந்துரை",
        "இந்தியாவின் அனைத்து மாநில விவசாயிகளுக்கும் இலவச சேவை",
      ],
    },
    helpline: "1800-180-1551",
    officialUrl: "https://soilhealth.dac.gov.in/",
    sourceLabel: "soilhealth.dac.gov.in",
    aiPrompt: {
      en: "Explain how a farmer can test soil samples and obtain a Soil Health Card in India.",
      ta: "விவசாயிகள் மண் பரிசோதனை செய்து மண் வள அட்டை (Soil Health Card) பெறுவது எப்படி என்பதை விளக்கவும்.",
    },
  },
  {
    id: "agri-enam",
    section: "agriculture",
    category: "market",
    categoryLabel: { en: "Market & MSP", ta: "சந்தை & விலை" },
    title: {
      en: "e-NAM National Agriculture Market & Uzhavar",
      ta: "இ-நாம் (e-NAM) மின்னணு வேளாண் சந்தை",
    },
    authority: {
      en: "Small Farmers Agribusiness Consortium (SFAC)",
      ta: "மத்திய வேளாண் சந்தைப்படுத்தல் வாரியம்",
    },
    summary: {
      en: "Pan-India electronic trading portal connecting APMCs and regulated markets for transparent mandi prices and direct digital payments.",
      ta: "நாடு முழுவதும் உள்ள ஒழுங்குமுறை விற்பனைக் கூடங்களை இணைக்கும் மின்னணு சந்தை மற்றும் வெளிப்படையான விளைபொருள் விலை விவரங்கள்.",
    },
    highlights: {
      en: [
        "Live mandi price discovery across states",
        "Direct bank settlement for registered farmers",
        "Quality assaying and transparent bidding",
      ],
      ta: [
        "நாள்தோறும் வேளாண் விளைபொருட்களின் சந்தை விலை நிலவரம்",
        "விவசாயிகளின் வங்கிக் கணக்கிற்கு நேரடி பணப் பரிவர்த்தனை",
        "தரப் பரிசோதனை மற்றும் வெளிப்படையான மின்னணு ஏலம்",
      ],
    },
    helpline: "1800-270-0224",
    officialUrl: "https://www.enam.gov.in/web/",
    sourceLabel: "enam.gov.in",
    aiPrompt: {
      en: "How do farmers register on e-NAM and check current Minimum Support Price (MSP) crops?",
      ta: "e-NAM தளத்தில் விவசாயிகள் பதிவு செய்வது எப்படி மற்றும் தற்போதைய குறைந்தபட்ச ஆதார விலை (MSP) விவரங்களைத் தரவும்.",
    },
  },
  {
    id: "agri-imd",
    section: "agriculture",
    category: "weather",
    categoryLabel: { en: "Weather & Insurance", ta: "வானிலை & காப்பீடு" },
    title: {
      en: "IMD Agromet Advisories & Mausam",
      ta: "இந்திய வானிலை ஆய்வு மைய வேளாண் எச்சரிக்கை",
    },
    authority: {
      en: "India Meteorological Department",
      ta: "இந்திய வானிலை ஆய்வு மையம் (IMD)",
    },
    summary: {
      en: "State & local rainfall forecasts, cyclone warnings, heatwave alerts, and bi-weekly Gramin Krishi Mausam Sewa crop advisories.",
      ta: "மழை முன்னறிவிப்பு, புயல் எச்சரிக்கை மற்றும் வாரம் இருமுறை வெளியிடப்படும் கிராமின் கிருஷி மௌசம் வேளாண் ஆலோசனைகள்.",
    },
    highlights: {
      en: [
        "5-day regional rainfall & wind forecasts",
        "Sowing & irrigation timing guidance",
        "Official IMD weather warnings",
      ],
      ta: [
        "5 நாட்கள் மழை மற்றும் காற்று முன்னறிவிப்பு",
        "விதைப்பு மற்றும் நீர்ப்பாசன நேர வழிகாட்டுதல்",
        "அதிகாரப்பூர்வ புயல் மற்றும் கனமழை எச்சரிக்கைகள்",
      ],
    },
    officialUrl: "https://mausam.imd.gov.in/",
    sourceLabel: "mausam.imd.gov.in",
    aiPrompt: {
      en: "What are the current IMD weather advisory resources and monsoon safety steps for farmers in my state?",
      ta: "எனது மாநில விவசாயிகளுக்கான தற்போதைய வானிலை முன்னறிவிப்பு மற்றும் மழைக்கால பயிர் பாதுகாப்பு வழிமுறைகள் என்ன?",
    },
  },

  // ================= GOVERNMENT SCHEMES =================
  {
    id: "scheme-pmkisan",
    section: "schemes",
    category: "farmers",
    categoryLabel: { en: "Farmers", ta: "விவசாயிகள்" },
    title: {
      en: "PM-KISAN Samman Nidhi",
      ta: "பிரதம மந்திரி கிசான் சம்மான் நிதி (PM-KISAN)",
    },
    authority: {
      en: "Ministry of Agriculture & Farmers Welfare",
      ta: "மத்திய வேளாண்மை அமைச்சகம்",
    },
    summary: {
      en: "Income support of Rs. 6,000 per year in three equal installments directly transferred to eligible landholding farmer families via DBT.",
      ta: "தகுதியுள்ள நிலம் வைத்திருக்கும் விவசாயக் குடும்பங்களுக்கு ஆண்டுக்கு ரூ.6,000 மூன்று தவணைகளாக நேரடியாக வங்கிக் கணக்கில் வழங்கும் திட்டம்.",
    },
    highlights: {
      en: [
        "Aadhaar e-KYC & land seeding mandatory",
        "Check beneficiary status online with mobile/Aadhaar",
        "PM-KISAN Helpline: 155261 / 011-24300606",
      ],
      ta: [
        "ஆதார் e-KYC மற்றும் நில ஆவண இணைப்பு அவசியம்",
        "இணையதளத்தில் பயனாளர் நிலையைச் சரிபார்க்கலாம்",
        "உதவி எண்: 155261 / 011-24300606",
      ],
    },
    helpline: "155261",
    officialUrl: "https://pmkisan.gov.in/",
    sourceLabel: "pmkisan.gov.in",
    aiPrompt: {
      en: "Explain PM-KISAN eligibility, e-KYC steps, and how to fix pending installment issues.",
      ta: "PM-KISAN திட்டத்தின் தகுதி, e-KYC செய்வது எப்படி மற்றும் நிலுவைத் தவணைச் சிக்கல்களைத் தீர்க்கும் வழி என்ன?",
    },
  },
  {
    id: "scheme-pmfby",
    section: "schemes",
    category: "farmers",
    categoryLabel: { en: "Farmers", ta: "விவசாயிகள்" },
    title: {
      en: "Pradhan Mantri Fasal Bima Yojana (PMFBY)",
      ta: "பிரதம மந்திரி பயிர் காப்பீட்டுத் திட்டம் (PMFBY)",
    },
    authority: {
      en: "Department of Agriculture & Farmers Welfare",
      ta: "மத்திய வேளாண்மைத் துறை",
    },
    summary: {
      en: "Subsidized crop insurance protecting farmers against yield loss from drought, floods, cyclones, pests, and post-harvest calamities.",
      ta: "வறட்சி, வெள்ளம், புயல் மற்றும் பூச்சித் தாக்குதலால் ஏற்படும் பயிர் இழப்புகளிலிருந்து விவசாயிகளைப் பாதுகாக்கும் குறைந்த கட்டண பயிர் காப்பீட்டுத் திட்டம்.",
    },
    highlights: {
      en: [
        "Low farmer premium share: 2% Kharif, 1.5% Rabi",
        "Crop loss reporting within 72 hours via portal or Krishi Rakshak",
        "Krishi Rakshak Helpline: 14447",
      ],
      ta: [
        "குறைந்த பிரிமியம்: கரீப் 2%, ரபி 1.5%",
        "பயிர் சேதத்தை 72 மணி நேரத்திற்குள் 14447 எண்ணில் தெரிவிக்கலாம்",
        "வங்கி மற்றும் பொது சேவை மையம் மூலம் பதிவு செய்யலாம்",
      ],
    },
    helpline: "14447",
    officialUrl: "https://pmfby.gov.in/",
    sourceLabel: "pmfby.gov.in",
    aiPrompt: {
      en: "How do I enroll in PMFBY crop insurance and report localized crop damage within 72 hours?",
      ta: "PMFBY பயிர் காப்பீட்டில் பதிவு செய்வது எப்படி மற்றும் பயிர் சேதம் ஏற்பட்டால் 72 மணி நேரத்தில் புகார் அளிப்பது எப்படி?",
    },
  },
  {
    id: "scheme-pmjay",
    section: "schemes",
    category: "welfare",
    categoryLabel: { en: "Health & Housing", ta: "சுகாதாரம் & வீடு" },
    title: {
      en: "Ayushman Bharat PM-JAY National Health Protection",
      ta: "ஆயுஷ்மான் பாரத் (PM-JAY) தேசிய மருத்துவக் காப்பீடு",
    },
    authority: {
      en: "National Health Authority (Government of India)",
      ta: "தேசிய சுகாதார ஆணையம் (இந்திய அரசு)",
    },
    summary: {
      en: "Cashless secondary and tertiary hospital treatment coverage up to Rs. 5 lakh per family per year at empanelled public and private hospitals across India.",
      ta: "தகுதியுள்ள குடும்பங்களுக்கு ஆண்டுக்கு ரூ.5 லட்சம் வரை அரசு மற்றும் அங்கீகரிக்கப்பட்ட தனியார் மருத்துவமனைகளில் கட்டணமில்லா சிகிச்சை.",
    },
    highlights: {
      en: [
        "Covers pre-existing conditions from day one",
        "Check eligibility online via Aadhaar/Ration Card",
        "PM-JAY Helpline: 14555",
      ],
      ta: [
        "அங்கீகரிக்கப்பட்ட மருத்துவமனைகளில் கட்டணமில்லா அறுவை சிகிச்சை",
        "ஆதார் மற்றும் குடும்ப அட்டை மூலம் தகுதியைச் சரிபார்க்கலாம்",
        "கட்டணமில்லா உதவி எண்: 14555",
      ],
    },
    helpline: "14555",
    officialUrl: "https://beneficiary.nha.gov.in/",
    sourceLabel: "beneficiary.nha.gov.in",
    aiPrompt: {
      en: "How can rural families check Ayushman Bharat PM-JAY eligibility and download the health card?",
      ta: "ஆயுஷ்மான் பாரத் (PM-JAY) திட்டத்தில் தகுதி சரிபார்ப்பது மற்றும் அட்டை பெறுவது எப்படி?",
    },
  },
  {
    id: "scheme-myscheme",
    section: "schemes",
    category: "livelihood",
    categoryLabel: { en: "Work & Women", ta: "வேலை & மகளிர்" },
    title: {
      en: "myScheme, MGNREGA & Rural Welfare Portals",
      ta: "மை-ஸ்கீம் (myScheme), 100 நாள் வேலை & ஊரக நலத்திட்டங்கள்",
    },
    authority: {
      en: "Ministry of Electronics & IT / Rural Development",
      ta: "இந்திய அரசு நலத்துறைகள்",
    },
    summary: {
      en: "Unified national discovery portal for central and state schemes including MGNREGA rural wage guarantee, PMAY-G housing, and women self-help schemes.",
      ta: "மத்திய, மாநில அரசுகளின் அனைத்து நலத்திட்டங்கள், 100 நாள் வேலைத் திட்டம் (MGNREGA) மற்றும் மகளிர் திட்டங்களைக் கண்டறியும் ஒரே இணையதளம்.",
    },
    highlights: {
      en: [
        "Filter schemes by state, age, income, and occupation",
        "Verified eligibility and document checklists",
        "Links to official application portals",
      ],
      ta: [
        "மாநிலம், வயது, வருமானம் அடிப்படையில் திட்டங்களைத் தேடலாம்",
        "சரிபார்க்கப்பட்ட தகுதி மற்றும் ஆவணப் பட்டியல்",
        "அதிகாரப்பூர்வ விண்ணப்ப இணையதள இணைப்புகள்",
      ],
    },
    officialUrl: "https://www.myscheme.gov.in/",
    sourceLabel: "myscheme.gov.in",
    aiPrompt: {
      en: "List major rural housing (PMAY-G), MGNREGA job card, and state welfare schemes available through myScheme.",
      ta: "கிராமப்புற வீடு கட்டும் திட்டம் (PMAY-G), 100 நாள் வேலை அட்டை மற்றும் மாநில நலத் திட்டங்கள் குறித்து விளக்கவும்.",
    },
  },

  // ================= EDUCATION & EMPLOYMENT =================
  {
    id: "edu-nsp",
    section: "education",
    category: "scholarships",
    categoryLabel: { en: "Scholarships", ta: "உதவித்தொகை" },
    title: {
      en: "National Scholarship Portal (NSP)",
      ta: "தேசிய கல்வி உதவித்தொகை இணையதளம் (NSP)",
    },
    authority: {
      en: "Government of India",
      ta: "இந்திய அரசு",
    },
    summary: {
      en: "Centralized portal for pre-matric, post-matric, merit-cum-means, and higher education scholarships for school and college students.",
      ta: "பள்ளி மற்றும் கல்லூரி மாணவர்களுக்கான மத்திய மற்றும் மாநில அரசு கல்வி உதவித்தொகைகளுக்கு விண்ணப்பிக்கும் ஒரே அதிகாரப்பூர்வ தளம்.",
    },
    highlights: {
      en: [
        "One-Time Registration (OTR) with Aadhaar",
        "Direct Benefit Transfer to student bank account",
        "NSP Helpdesk: 0120-6619540",
      ],
      ta: [
        "ஆதார் மூலம் ஒருமுறை பதிவு (OTR) வசதி",
        "மாணவர்களின் வங்கிக் கணக்கிற்கு நேரடி உதவித்தொகை",
        "உதவி எண்: 0120-6619540",
      ],
    },
    helpline: "0120-6619540",
    officialUrl: "https://scholarships.gov.in/",
    sourceLabel: "scholarships.gov.in",
    aiPrompt: {
      en: "Walk me through National Scholarship Portal (NSP) OTR registration and required documents for rural students.",
      ta: "தேசிய கல்வி உதவித்தொகை தளத்தில் (NSP) OTR பதிவு செய்வது மற்றும் தேவையான ஆவணங்கள் குறித்து விளக்கவும்.",
    },
  },
  {
    id: "edu-skillindia",
    section: "education",
    category: "skills",
    categoryLabel: { en: "Skill Training", ta: "திறன் பயிற்சி" },
    title: {
      en: "Skill India Digital Hub & DDU-GKY",
      ta: "ஸ்கில் இந்தியா டிஜிட்டல் & கிராமப்புற இளைஞர் திறன் பயிற்சி",
    },
    authority: {
      en: "Ministry of Skill Development & Entrepreneurship",
      ta: "மத்திய திறன் மேம்பாடு மற்றும் தொழில்முனைவோர் அமைச்சகம்",
    },
    summary: {
      en: "Free certified vocational training, PMKVY short-term courses, apprenticeship listings, and rural youth placement programs.",
      ta: "கிராமப்புற இளைஞர்களுக்கான இலவச தொழிற்கல்வி, சான்றிதழ் பயிற்சிகள் (PMKVY), அப்ரண்டிஸ் வாய்ப்புகள் மற்றும் வேலைவாய்ப்பு வழிகாட்டல்.",
    },
      highlights: {
      en: [
        "Free online & in-person certified courses",
        "Training centers across Indian States & UTs",
        "Skill India Helpline: 88000-55555",
      ],
      ta: [
        "இலவச சான்றிதழ் பெற்ற தொழில்நுட்ப மற்றும் கைத்தொழில் பயிற்சிகள்",
        "மாநிலம் முழுவதும் உள்ள பயிற்சி மையங்களின் விவரம்",
        "உதவி எண்: 88000-55555",
      ],
    },
    helpline: "88000-55555",
    officialUrl: "https://www.skillindiadigital.gov.in/",
    sourceLabel: "skillindiadigital.gov.in",
    aiPrompt: {
      en: "What free vocational courses and rural youth placement programs are available via Skill India Digital and DDU-GKY?",
      ta: "ஸ்கில் இந்தியா மற்றும் DDU-GKY மூலம் கிராமப்புற இளைஞர்களுக்குக் கிடைக்கும் இலவச திறன் பயிற்சிகள் மற்றும் வேலைவாய்ப்புகள் என்ன?",
    },
  },
  {
    id: "edu-naan-mudhalvan",
    section: "education",
    stateCode: "TN",
    category: "skills",
    categoryLabel: { en: "Skill Training", ta: "திறன் பயிற்சி" },
    title: {
      en: "Naan Mudhalvan & Tamil Nadu Employment Portal",
      ta: "நான் முதல்வன் & தமிழ்நாடு வேலைவாய்ப்புத் தளம்",
    },
    authority: {
      en: "Tamil Nadu Skill Development Corporation",
      ta: "தமிழ்நாடு திறன் மேம்பாட்டுக் கழகம்",
    },
    summary: {
      en: "State-wide career guidance, industry skill modules, competitive exam support, and college-to-career placement programs for Tamil Nadu youth.",
      ta: "தமிழ்நாடு மாணவர்கள் மற்றும் இளைஞர்களுக்கான தொழில் திறன் பயிற்சி, போட்டித் தேர்வு வழிகாட்டுதல் மற்றும் வேலைவாய்ப்புத் திட்டம்.",
    },
    highlights: {
      en: [
        "Free courses for arts, science, engineering & polytechnic students",
        "TNPSC & competitive exam coaching links",
        "Official TN employment registration info",
      ],
      ta: [
        "கல்லூரி மாணவர்களுக்கான இலவச தொழில்நுட்பப் பயிற்சிகள்",
        "TNPSC மற்றும் போட்டித் தேர்வுகளுக்கான வழிகாட்டுதல்",
        "அதிகாரப்பூர்வ திறன் மற்றும் வேலைவாய்ப்பு இணைப்புகள்",
      ],
    },
    officialUrl: "https://naanmudhalvan.tn.gov.in/",
    sourceLabel: "naanmudhalvan.tn.gov.in",
    aiPrompt: {
      en: "How can rural students in Tamil Nadu access Naan Mudhalvan courses and Tamil Nadu government job portals?",
      ta: "தமிழ்நாட்டில் உள்ள கிராமப்புற மாணவர்கள் நான் முதல்வன் பயிற்சிகள் மற்றும் அரசு வேலைவாய்ப்புத் தளங்களை எவ்வாறு பயன்படுத்தலாம்?",
    },
  },
  {
    id: "edu-diksha-ncs",
    section: "education",
    category: "learning",
    categoryLabel: { en: "School & Jobs", ta: "பள்ளி & வேலை" },
    title: {
      en: "DIKSHA Digital Textbooks & National Career Service",
      ta: "தீக்ஷா (DIKSHA) பாடநூல்கள் & தேசிய வேலைவாய்ப்பு சேவை",
    },
    authority: {
      en: "NCERT / Ministry of Labour & Employment",
      ta: "NCERT & மத்திய தொழிலாளர் நல அமைச்சகம்",
    },
    summary: {
      en: "Free Tamil and English school textbooks, video lessons, and teacher resources on DIKSHA, paired with verified job openings on National Career Service (NCS).",
      ta: "தமிழ் மற்றும் ஆங்கில வழியில் இலவச பள்ளிப் பாடநூல்கள், வீடியோ பாடங்கள் (DIKSHA) மற்றும் சரிபார்க்கப்பட்ட வேலைவாய்ப்புத் தகவல்கள் (NCS).",
    },
    highlights: {
      en: [
        "QR-code synced state & NCERT school lessons",
        "Verified job fairs & career counselling via NCS",
        "NCS Toll-Free Helpline: 1514",
      ],
      ta: [
        "மாநில மற்றும் NCERT பாடத்திட்ட இலவச மின்-பாடநூல்கள்",
        "NCS மூலம் வேலைவாய்ப்பு முகாம் மற்றும் தொழில் ஆலோசனை",
        "NCS கட்டணமில்லா எண்: 1514",
      ],
    },
    helpline: "1514",
    officialUrl: "https://www.ncs.gov.in/",
    sourceLabel: "ncs.gov.in",
    aiPrompt: {
      en: "Explain how students can study free Tamil-medium lessons on DIKSHA and find verified jobs on National Career Service (NCS).",
      ta: "DIKSHA தளத்தில் தமிழ் வழிப் பாடங்களைப் படிப்பது மற்றும் National Career Service (NCS) மூலம் வேலை தேடுவது எப்படி?",
    },
  },

  // ================= LOCAL SERVICES DIRECTORY =================
  {
    id: "srv-esevai",
    section: "services",
    stateCode: "TN",
    category: "egov",
    categoryLabel: { en: "e-Governance & CSC", ta: "இ-சேவை & CSC" },
    title: {
      en: "TN e-Sevai & Common Service Centres (CSC)",
      ta: "தமிழ்நாடு இ-சேவை & பொது சேவை மையங்கள் (CSC)",
    },
    authority: {
      en: "TNeGA & CSC e-Governance Services India",
      ta: "தமிழ்நாடு மின்-ஆளுமை முகமை & CSC",
    },
    summary: {
      en: "Official village and block-level service kiosks for birth, income, community, nativity certificates, patta/chitta extracts, and Aadhaar/ration services.",
      ta: "வருமானம், சாதி, இருப்பிடச் சான்றிதழ்கள், பட்டா/சிட்டா, குடும்ப அட்டை மற்றும் ஆதார் சேவைகளுக்கான கிராம அளவிலான அரசு மையங்கள்.",
    },
    highlights: {
      en: [
        "Official CSC Locator across every gram panchayat",
        "Transparent fee structure for citizen certificates",
        "TN e-Sevai Helpline: 1800-425-6000",
      ],
      ta: [
        "அருகிலுள்ள பொது சேவை மையத்தைக் கண்டறியும் வசதி",
        "சான்றிதழ்களுக்கான அரசு நிர்ணயித்த கட்டண விவரம்",
        "தமிழ்நாடு இ-சேவை உதவி எண்: 1800-425-6000",
      ],
    },
    helpline: "1800-425-6000",
    officialUrl: "https://www.tnesevai.tn.gov.in/",
    sourceLabel: "tnesevai.tn.gov.in",
    aiPrompt: {
      en: "How can citizens locate their nearest CSC / e-Sevai centre and track certificate application status online?",
      ta: "அருகிலுள்ள இ-சேவை / CSC மையத்தைக் கண்டறிவது மற்றும் சான்றிதழ் விண்ணப்ப நிலையை இணையத்தில் பார்ப்பது எப்படி?",
    },
  },
  {
    id: "srv-health-emergency",
    section: "services",
    category: "health",
    categoryLabel: { en: "Health & Emergency", ta: "மருத்துவம் & அவசரம்" },
    title: {
      en: "108 Emergency Ambulance & 104 Health Helpline",
      ta: "108 அவசர ஆம்புலன்ஸ் & 104 மருத்துவ ஆலோசனை மையம்",
    },
    authority: {
      en: "National Health Mission / State Emergency Services",
      ta: "தேசிய நல்வாழ்வுத் திட்டம் & மாநில அவசர சேவைகள்",
    },
    summary: {
      en: "24x7 toll-free emergency ambulance dispatch (108), medical advice & PHC referral helpline (104), and national single emergency helpline (112).",
      ta: "24 மணி நேரமும் செயல்படும் இலவச அவசர ஆம்புலன்ஸ் (108), மருத்துவ ஆலோசனை (104) மற்றும் ஒருங்கிணைந்த அவசர உதவி எண் (112).",
    },
    highlights: {
      en: [
        "108: Free 24x7 emergency ambulance & trauma care",
        "104: Free doctor medical guidance & maternal support",
        "112: Police, Fire & Emergency | 1098: Childline | 181: Women",
      ],
      ta: [
        "108: 24 மணி நேர இலவச அவசர ஆம்புலன்ஸ் சேவை",
        "104: இலவச மருத்துவர் ஆலோசனை & தாய்-சேய் உதவி",
        "112: காவல்/தீயணைப்பு | 1098: குழந்தைகள் | 181: மகளிர் உதவி",
      ],
    },
    helpline: "108 / 104 / 112",
    officialUrl: "https://nhm.gov.in/",
    sourceLabel: "nhm.gov.in",
    aiPrompt: {
      en: "What free maternal, child health, and emergency healthcare services are available at rural Primary Health Centres (PHCs) and via 104/108?",
      ta: "கிராமப்புற ஆரம்ப சுகாதார நிலையங்கள் (PHC) மற்றும் 104/108 சேவைகள் மூலம் கிடைக்கும் இலவச மருத்துவ வசதிகள் என்ன?",
    },
  },
  {
    id: "srv-ippb",
    section: "services",
    category: "banking",
    categoryLabel: { en: "Banking & Legal", ta: "வங்கி & சட்டம்" },
    title: {
      en: "India Post Payments Bank & Gramin Dak Sevak",
      ta: "இந்தியா போஸ்ட் பேமெண்ட்ஸ் வங்கி (IPPB) & தபால் சேவைகள்",
    },
    authority: {
      en: "Department of Posts, Government of India",
      ta: "இந்திய அஞ்சல் துறை",
    },
    summary: {
      en: "Doorstep banking, Aadhaar Enabled Payment System (AePS) cash withdrawal, DBT subsidy receipt, and postal life insurance at village post offices.",
      ta: "கிராம அஞ்சல் நிலையங்கள் மூலம் வீட்டு வாசலிலேயே வங்கி சேவை, ஆதார் மூலம் பணம் எடுத்தல் (AePS) மற்றும் அரசு மானியப் பணம் பெறுதல்.",
    },
    highlights: {
      en: [
        "Zero-balance digital savings accounts at village post offices",
        "Doorstep Aadhaar biometric cash withdrawal & pension life certificate",
        "IPPB Customer Care: 155299",
      ],
      ta: [
        "கிராம அஞ்சல் நிலையத்தில் எளிய சேமிப்புக் கணக்கு",
        "ஆதார் கைரேகை மூலம் பணம் எடுத்தல் & ஓய்வூதிய உயிர்ச் சான்றிதழ்",
        "உதவி எண்: 155299",
      ],
    },
    helpline: "155299",
    officialUrl: "https://www.ippbonline.com/",
    sourceLabel: "ippbonline.com",
    aiPrompt: {
      en: "How can rural citizens use India Post Payments Bank (IPPB) at village post offices for DBT subsidies and Aadhaar cash withdrawal?",
      ta: "கிராம அஞ்சல் நிலையங்களில் IPPB மூலம் அரசு மானியம் மற்றும் ஆதார் பணப் பரிவர்த்தனை பெறுவது எப்படி?",
    },
  },
  {
    id: "srv-telelaw",
    section: "services",
    category: "banking",
    categoryLabel: { en: "Banking & Legal", ta: "வங்கி & சட்டம்" },
    title: {
      en: "Tele-Law & NALSA Free Legal Aid",
      ta: "டெலி-லா (Tele-Law) & இலவச சட்ட உதவி சேவை",
    },
    authority: {
      en: "Department of Justice & NALSA",
      ta: "மத்திய நீதித் துறை & தேசிய சட்ட சேவைகள் ஆணையம்",
    },
    summary: {
      en: "Free pre-litigation legal advice from panel lawyers via video/phone at Village Level CSCs, plus NALSA legal aid for eligible rural citizens.",
      ta: "கிராம பொது சேவை மையங்கள் (CSC) மூலம் வழக்கறிஞர்களிடம் இலவச சட்ட ஆலோசனை மற்றும் தகுதியானவர்களுக்கு இலவச சட்ட உதவி.",
    },
    highlights: {
      en: [
        "Land, family, labour & welfare dispute guidance",
        "Accessible directly through local CSC centres",
        "NALSA Legal Aid Helpline: 15100",
      ],
      ta: [
        "நிலம், குடும்பம், தொழிலாளர் மற்றும் நலத்திட்ட சட்ட ஆலோசனைகள்",
        "அருகிலுள்ள CSC மையம் வழியாகவே இணைப்பு",
        "NALSA இலவச சட்ட உதவி எண்: 15100",
      ],
    },
    helpline: "15100",
    officialUrl: "https://www.tele-law.in/",
    sourceLabel: "tele-law.in",
    aiPrompt: {
      en: "How does Tele-Law work at rural CSC centres and who qualifies for free legal aid under NALSA (15100)?",
      ta: "கிராம CSC மையங்களில் Tele-Law சட்ட ஆலோசனை எவ்வாறு செயல்படுகிறது மற்றும் NALSA (15100) இலவச சட்ட உதவி யாருக்கெல்லாம் கிடைக்கும்?",
    },
  },
];

export interface MspReferenceEntry {
  crop: string;
  season: "Kharif 2024-25" | "Rabi 2025-26";
  mspInrPerQuintal: number;
  sourceUrl: string;
}

// Verified Government of India CACP / Cabinet Committee on Economic Affairs MSP Notifications
export const OFFICIAL_MSP_REFERENCE: MspReferenceEntry[] = [
  { crop: "Paddy (Common)", season: "Kharif 2024-25", mspInrPerQuintal: 2300, sourceUrl: "https://cacp.dacnet.nic.in/" },
  { crop: "Paddy (Grade A)", season: "Kharif 2024-25", mspInrPerQuintal: 2320, sourceUrl: "https://cacp.dacnet.nic.in/" },
  { crop: "Jowar (Hybrid)", season: "Kharif 2024-25", mspInrPerQuintal: 3371, sourceUrl: "https://cacp.dacnet.nic.in/" },
  { crop: "Bajra", season: "Kharif 2024-25", mspInrPerQuintal: 2625, sourceUrl: "https://cacp.dacnet.nic.in/" },
  { crop: "Ragi", season: "Kharif 2024-25", mspInrPerQuintal: 4290, sourceUrl: "https://cacp.dacnet.nic.in/" },
  { crop: "Maize", season: "Kharif 2024-25", mspInrPerQuintal: 2225, sourceUrl: "https://cacp.dacnet.nic.in/" },
  { crop: "Tur / Arhar (Red Gram)", season: "Kharif 2024-25", mspInrPerQuintal: 7550, sourceUrl: "https://cacp.dacnet.nic.in/" },
  { crop: "Moong (Green Gram)", season: "Kharif 2024-25", mspInrPerQuintal: 8682, sourceUrl: "https://cacp.dacnet.nic.in/" },
  { crop: "Urad (Black Gram)", season: "Kharif 2024-25", mspInrPerQuintal: 7400, sourceUrl: "https://cacp.dacnet.nic.in/" },
  { crop: "Groundnut", season: "Kharif 2024-25", mspInrPerQuintal: 6783, sourceUrl: "https://cacp.dacnet.nic.in/" },
  { crop: "Cotton (Medium Staple)", season: "Kharif 2024-25", mspInrPerQuintal: 7121, sourceUrl: "https://cacp.dacnet.nic.in/" },
  { crop: "Wheat", season: "Rabi 2025-26", mspInrPerQuintal: 2425, sourceUrl: "https://cacp.dacnet.nic.in/" },
  { crop: "Gram (Chana)", season: "Rabi 2025-26", mspInrPerQuintal: 5650, sourceUrl: "https://cacp.dacnet.nic.in/" },
  { crop: "Rapeseed & Mustard", season: "Rabi 2025-26", mspInrPerQuintal: 5950, sourceUrl: "https://cacp.dacnet.nic.in/" },
];

export interface SchemeEligibilityRule {
  id: string;
  name: string;
  ministry: string;
  benefit: string;
  officialUrl: string;
  helpline?: string;
  occupations: Array<"farmer" | "labourer" | "student" | "woman" | "enterprise">;
  requiresLand?: boolean;
  maxIncomeTier: "bpl_low" | "middle" | "any";
  documents: string[];
}

export const ELIGIBLE_SCHEME_CATALOG: SchemeEligibilityRule[] = [
  {
    id: "pm-kisan",
    name: "PM-KISAN Samman Nidhi",
    ministry: "Ministry of Agriculture & Farmers Welfare",
    benefit: "Rs. 6,000/year in three installments via DBT to cultivable landholding farmer families.",
    officialUrl: "https://pmkisan.gov.in/",
    helpline: "155261",
    occupations: ["farmer"],
    requiresLand: true,
    maxIncomeTier: "any",
    documents: ["Aadhaar Card (e-KYC)", "Land Ownership / Patta Record", "Bank Account linked to Aadhaar"],
  },
  {
    id: "pmfby",
    name: "Pradhan Mantri Fasal Bima Yojana (PMFBY)",
    ministry: "Department of Agriculture & Farmers Welfare",
    benefit: "Subsidized crop insurance (2% Kharif, 1.5% Rabi farmer share) against natural calamities.",
    officialUrl: "https://pmfby.gov.in/",
    helpline: "14447",
    occupations: ["farmer", "labourer"],
    maxIncomeTier: "any",
    documents: ["Aadhaar Card", "Land Record / Tenant Sowing Certificate", "Bank Passbook"],
  },
  {
    id: "kcc",
    name: "Kisan Credit Card (KCC)",
    ministry: "Ministry of Agriculture / NABARD",
    benefit: "Short-term crop and allied agriculture credit with interest subvention for timely repayment.",
    officialUrl: "https://www.myscheme.gov.in/schemes/kcc",
    helpline: "1800-180-1551",
    occupations: ["farmer"],
    maxIncomeTier: "any",
    documents: ["Aadhaar Card", "Land Record / Lease Agreement", "Passport Photo & Bank KYC"],
  },
  {
    id: "mgnrega",
    name: "Mahatma Gandhi NREGA (100-Day Wage Guarantee)",
    ministry: "Ministry of Rural Development",
    benefit: "At least 100 days of guaranteed unskilled wage employment per rural household each financial year.",
    officialUrl: "https://nrega.nic.in/",
    occupations: ["farmer", "labourer", "woman"],
    maxIncomeTier: "middle",
    documents: ["Ration Card / Residence Proof", "Aadhaar Card", "Bank / Post Office Account"],
  },
  {
    id: "pmjay",
    name: "Ayushman Bharat PM-JAY",
    ministry: "National Health Authority",
    benefit: "Up to Rs. 5 lakh/year cashless hospital cover per eligible family at empanelled hospitals.",
    officialUrl: "https://beneficiary.nha.gov.in/",
    helpline: "14555",
    occupations: ["farmer", "labourer", "student", "woman", "enterprise"],
    maxIncomeTier: "bpl_low",
    documents: ["Aadhaar Card", "Ration Card / SECC Eligibility Verification"],
  },
  {
    id: "pmay-g",
    name: "Pradhan Mantri Awas Yojana – Gramin (PMAY-G)",
    ministry: "Ministry of Rural Development",
    benefit: "Financial assistance for construction of pucca rural houses for houseless/kutcha-house families.",
    officialUrl: "https://pmayg.nic.in/",
    occupations: ["farmer", "labourer", "woman"],
    maxIncomeTier: "bpl_low",
    documents: ["Aadhaar Card", "SECC / Gram Sabha Beneficiary Verification", "Bank Account"],
  },
  {
    id: "nsp",
    name: "National Scholarship Portal (NSP) Schemes",
    ministry: "Government of India",
    benefit: "Pre-matric, post-matric, and merit scholarships transferred directly to student bank accounts.",
    officialUrl: "https://scholarships.gov.in/",
    helpline: "0120-6619540",
    occupations: ["student"],
    maxIncomeTier: "middle",
    documents: ["One-Time Registration (OTR) & Aadhaar", "Income & Community Certificate", "Bonafide / Marksheet"],
  },
  {
    id: "mudra",
    name: "Pradhan Mantri Mudra Yojana (PMMY)",
    ministry: "Department of Financial Services",
    benefit: "Collateral-free micro-enterprise loans (Shishu, Kishor, Tarun) for rural non-farm shops & trades.",
    officialUrl: "https://www.mudra.org.in/",
    occupations: ["enterprise", "woman"],
    maxIncomeTier: "any",
    documents: ["Identity & Address Proof", "Simple Business Plan / Quotation", "Bank Account"],
  },
];

