import { syncInquiryToFirestore } from '../lib/firebase';

export interface InquiryPayload {
  studentName: string;
  applyingClass: string;
  parentMobile: string;
  parentName?: string;
  villageTown?: string;
  inquiryType?: string;
  source: string;
}

export interface BrandingData {
  logoUrl: string;
  heroCampusUrl: string;
  managerPhotoUrl: string;
  principalPhotoUrl: string;
  managerName: string;
  principalName: string;
  admissionSession?: string;
  facebookUrl?: string;
  instagramUrl?: string;
  youtubeUrl?: string;
  xUrl?: string;
  whatsappChannelUrl?: string;
  contactPhone?: string;
  whatsappNumber?: string;
}

export interface GalleryPhoto {
  url: string;
  caption?: string;
}

export interface GalleryItem {
  id: string;
  title: string;
  category: 'Campus' | 'Academics' | 'Labs' | 'Sports' | 'Events';
  caption: string;
  image: string;
  date?: string;
  photos?: GalleryPhoto[];
}

export interface TransferCertificate {
  id: string;
  admissionNo: string;
  tcNo: string;
  studentName: string;
  fatherName: string;
  motherName: string;
  dob: string;
  classLeft: string;
  issueDate: string;
  session: string;
  status: 'Verified' | 'Issued' | 'Cancelled';
  remarks?: string;
  scannedFileUrl?: string;
}

export interface ErpConfig {
  enabled: boolean;
  erpUrl: string;
  providerLabel: string;
  notes: string;
}

export async function submitAdmissionInquiry(
  payload: InquiryPayload
): Promise<{ ok: boolean; referenceId: string }> {
  try {
    const response = await fetch('/api/inquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (response.ok) {
      const result = (await response.json()) as { ok: boolean; referenceId: string };
      if (result.ok && result.referenceId) {
        // Best-effort cloud backup to Firebase Firestore (never blocks parent confirmation)
        void syncInquiryToFirestore({
          referenceId: result.referenceId,
          studentName: payload.studentName,
          parentName: payload.parentName,
          applyingClass: payload.applyingClass,
          parentMobile: payload.parentMobile,
          villageTown: payload.villageTown,
          inquiryType: payload.inquiryType,
          source: payload.source,
        }).catch(() => {});
      }
      return result;
    }

    if (response.status !== 404 && response.status !== 405) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error || 'Unable to submit inquiry.');
    }
  } catch (err) {
    // Only swallow network/404 fallbacks; rethrow explicit validation errors
    if (err instanceof Error && !err.message.includes('Failed to fetch')) {
      throw err;
    }
  }

  // Static Vercel/Netlify fallback: save directly into Firebase Firestore
  const randomCode = Math.floor(1000 + Math.random() * 9000);
  const referenceId = `SCA-${new Date().getFullYear()}-${randomCode}`;
  await syncInquiryToFirestore({
    referenceId,
    studentName: payload.studentName,
    parentName: payload.parentName,
    applyingClass: payload.applyingClass,
    parentMobile: payload.parentMobile,
    villageTown: payload.villageTown,
    inquiryType: payload.inquiryType,
    source: payload.source,
  });
  return { ok: true, referenceId };
}

export const SCHOOL_INFO = {
  name: "Suprabhat Children's Academy",
  shortName: 'SCA Jaunpur',
  motto: 'Dawn of Excellence',
  society: 'Prabhashu Sansthan',
  affiliationNo: '2133192',
  schoolCode: '71454',
  udiseCode: '09640302906',
  foundedYear: 2016,
  founderName: 'Smt. Prabhawati Pal',
  founderTitle: 'Founder · Former MLC (Vidhan Parishad, U.P.)',
  directorName: 'Er. Subhash Chandra Pal',
  directorTitle: 'Director (Engineer) · Institutional Development',
  directorPhoneDisplay: '+91 98394 56597',
  directorPhoneHref: 'tel:+919839456597',
  managerName: 'Mr. Rohit Pratap Pal',
  managerEmail: 'suprabhat.manager@gmail.com',
  principalName: 'Mr. Rajreet Pal',
  principalQualification: 'M.A. (English), B.Ed.',
  phoneDisplay: '+91 75057 49760',
  phoneHref: 'tel:+917505749760',
  disclosurePhone: '+91 86019 33388',
  whatsappNumber: '917505749760',
  whatsappMessage: "Hello, I want admission details for Suprabhat Children's Academy.",
  email: 'info@scajaunpur.in',
  cbseEmail: '71454@cbseshiksha.in',
  website: 'https://scajaunpur.in/',
  addressShort: 'Nayansand, Gaurabadshahpur, Jaunpur (U.P.)',
  addressFull:
    'Village & Post Nayansand, Azamgarh–Jaunpur Road (Near Gaurabadshahpur Police Station), Gaurabadshahpur, Jaunpur, Uttar Pradesh – 222133',
  officeTimings: 'Monday – Saturday · 8:00 AM to 2:30 PM',
  sessionLabel: 'Session 2027–28',
};

export function isSafeAssetUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (
    trimmed.startsWith('/uploads/') ||
    trimmed.startsWith('/src/assets/') ||
    trimmed.startsWith('/assets/')
  ) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function buildInquiryWhatsappUrl(details: {
  referenceId: string;
  studentName: string;
  applyingClass: string;
  parentMobile: string;
  parentName?: string;
  villageTown?: string;
}): string {
  const lines = [
    `Hello, I submitted an Admission Inquiry for ${SCHOOL_INFO.name}.`,
    `Reference ID: ${details.referenceId}`,
    `Student Name: ${details.studentName}`,
    `Class Applying For: ${details.applyingClass}`,
    details.parentName ? `Parent Name: ${details.parentName}` : '',
    `Parent Mobile: +91 ${details.parentMobile}`,
    details.villageTown ? `Village/Locality: ${details.villageTown}` : '',
    `Please share the fee details and campus visit timing.`,
  ].filter(Boolean);
  return `https://wa.me/${SCHOOL_INFO.whatsappNumber}?text=${encodeURIComponent(lines.join('\n'))}`;
}

export const IMAGES = {
  schoolCrest: '/src/assets/school/crest.png',
  heroCampus: '/src/assets/school/campus_1.jpg',
  campusWing: '/src/assets/school/campus_2.jpg',
  classroomReal: '/src/assets/school/campus_3.jpg',
  annualSports: '/src/assets/school/annual_sports.jpg',
  annualFunction: '/src/assets/school/annual_function.jpg',
  founderPortrait: '/assets/aistudio/WhatsApp_Image_2026-12-29_at_10.40.34_AM_627f860e.jpeg',
  directorPortrait: '/assets/aistudio/WhatsApp_Image_2026-12-29_at_10.40.35_AM-removebg_bc803bcb.png',
  managerPortrait: '/src/assets/school/manager.jpg',
  principalPortrait: '/src/assets/school/principal.jpg',
  smartClassroom: '/src/assets/school/classroom_real.jpg',
  scienceComputerLab: '/src/assets/school/lab_real.jpg',
  sportsPlayground: '/src/assets/school/playground_real.jpg',
  schoolLibrary: '/src/assets/school/library_real.jpg',
  prePrimaryRoom: '/src/assets/school/banner_5.jpg',
  yogaHall: '/src/assets/school/banner_7.jpg',
};

export const DEFAULT_BRANDING: BrandingData = {
  logoUrl: IMAGES.schoolCrest,
  heroCampusUrl: IMAGES.heroCampus,
  managerPhotoUrl: IMAGES.managerPortrait,
  principalPhotoUrl: IMAGES.principalPortrait,
  managerName: SCHOOL_INFO.managerName,
  principalName: SCHOOL_INFO.principalName,
  admissionSession: '2027–28',
  facebookUrl: 'https://www.facebook.com/',
  instagramUrl: 'https://www.instagram.com/',
  youtubeUrl: 'https://www.youtube.com/',
  xUrl: '',
  whatsappChannelUrl: '',
  contactPhone: SCHOOL_INFO.phoneDisplay,
  whatsappNumber: SCHOOL_INFO.whatsappNumber,
};

export function toTelHref(phone?: string): string {
  const cleaned = (phone || SCHOOL_INFO.phoneDisplay).replace(/[^\d+]/g, '');
  return `tel:${cleaned || '+917505749760'}`;
}

export function toWhatsappDigits(raw?: string): string {
  const digits = (raw || SCHOOL_INFO.whatsappNumber).replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  return digits || SCHOOL_INFO.whatsappNumber;
}

export const CLASS_OPTIONS = [
  'Nursery',
  'LKG',
  'UKG',
  'Class I',
  'Class II',
  'Class III',
  'Class IV',
  'Class V',
  'Class VI',
  'Class VII',
  'Class VIII',
  'Class IX',
  'Class X',
  'Class XI (Science)',
  'Class XI (Commerce)',
  'Class XII (Science)',
  'Class XII (Commerce)',
];

// CBSE board classes (X & XII) are excluded from fresh admission inquiry dropdowns
export const ADMISSION_CLASS_OPTIONS = CLASS_OPTIONS.filter(
  (cls) => cls !== 'Class X' && !cls.startsWith('Class XII')
);

export const TRUST_STATS = [
  {
    value: 28,
    suffix: '+',
    label: 'Qualified Faculty',
    detail: 'Trained PRT, TGT & Activity Mentors',
  },
  {
    value: 18,
    suffix: ':1',
    label: 'Student–Teacher Ratio',
    detail: 'Personal attention in every classroom',
  },
  {
    value: 24,
    suffix: '×7',
    label: 'CCTV & Safe Transport',
    detail: 'Monitored campus & Gaurabadshahpur bus routes',
  },
  {
    value: 100,
    suffix: '%',
    label: 'NEP 2020 Aligned',
    detail: 'Smart classrooms, Science & IT laboratories',
  },
];

export const ACADEMIC_WINGS = [
  {
    code: '01',
    title: 'Foundational Wing',
    grades: 'Nursery, LKG & UKG',
    stage: 'NEP 2020 Play-Based Stage',
    summary:
      'Gentle transition from home to school through phonics, sensory play, storytelling, art, and foundational numeracy in joyful, child-safe classrooms.',
    highlights: [
      'Phonics & early reading fluency',
      'Motor skills & creative expression',
      'Zero-bag joyful activity hours',
    ],
  },
  {
    code: '02',
    title: 'Preparatory Wing',
    grades: 'Classes I to V',
    stage: 'Discovery & Language Fluency',
    summary:
      'Strong mastery in English, Hindi, Mathematics, and Environmental Studies supported by interactive smartboard lessons and weekly hands-on projects.',
    highlights: [
      'Bilingual reading & communication',
      'Mental math & logical reasoning',
      'Introductory computer literacy',
    ],
  },
  {
    code: '03',
    title: 'Middle Wing',
    grades: 'Classes VI to VIII',
    stage: 'Experiential & Analytical Learning',
    summary:
      'Structured CBSE NCERT curriculum integrating practical science experiments, coding fundamentals, social sciences, and olympiad preparation.',
    highlights: [
      'Composite Science & IT lab practicals',
      'Debate, quiz & leadership clubs',
      'Continuous competency assessments',
    ],
  },
  {
    code: '04',
    title: 'Secondary & Senior Secondary',
    grades: 'Classes IX to XII',
    stage: 'CBSE Boards · Science & Commerce',
    summary:
      'Comprehensive Class X and XII CBSE Board preparation with specialized Science (PCM/PCB) and Commerce streams, lab practicals, and competitive career mentorship.',
    highlights: [
      'Senior Secondary Science (Physics, Chemistry, Math/Bio)',
      'Senior Secondary Commerce (Accounts, B.St, Economics)',
      'Weekly board diagnostic tests & career guidance',
    ],
  },
];

export interface DisclosureDocument {
  slNo: number;
  title: string;
  authority: string;
  referenceNo: string;
  validUntil: string;
  status: string;
  summary: string;
  fileUrl?: string;
}

export interface MandatoryDisclosureData {
  general: { slNo: number; info: string; details: string }[];
  documents: DisclosureDocument[];
  feeStructure: {
    wing: string;
    admissionFee: string;
    monthlyTuition: string;
    annualCharges: string;
  }[];
  boardResults: {
    year: string;
    appeared: number;
    passed: number;
    passPct: string;
    highestPct: string;
    distinctions: number;
  }[];
  academicCalendar: { period: string; milestone: string }[];
  smcMembers: { name: string; role: string }[];
  ptaMembers: { name: string; role: string }[];
  staff: { slNo: number; information: string; details: string }[];
  infrastructure: { slNo: number; information: string; details: string }[];
  inspectionVideoUrl: string;
}

export const DISCLOSURE_GENERAL = [
  { slNo: 1, info: 'Name of the School', details: "Suprabhat Children's Academy" },
  { slNo: 2, info: 'CBSE Affiliation No.', details: '2133192' },
  { slNo: 3, info: 'School Code', details: '71454' },
  { slNo: 4, info: 'Affiliation Status', details: 'Senior Secondary Level (Nursery to Class XII — Science & Commerce)' },
  { slNo: 5, info: 'Period of Affiliation', details: '01 April 2021 to 31 March 2026 (Extension / Upgradation Active)' },
  {
    slNo: 6,
    info: 'Complete Address with Pin Code',
    details:
      'Village & Post Nayansand, Azamgarh–Jaunpur Road, Near Gaurabadshahpur Police Station, Gaurabadshahpur, Jaunpur, Uttar Pradesh – 222133',
  },
  { slNo: 7, info: 'Principal Name & Qualification', details: 'Mr. Rajreet Pal (M.A. English, B.Ed.)' },
  {
    slNo: 8,
    info: 'Trust / Society & School Authorities',
    details:
      'Prabhashu Sansthan · Founder: Smt. Prabhawati Pal (Ex-MLC, U.P.) · Director: Er. Subhash Chandra Pal (+91-9839456597) · Manager: Mr. Rohit Pratap Pal (suprabhat.manager@gmail.com)',
  },
  { slNo: 9, info: 'School Email IDs & Website', details: 'info@scajaunpur.in · 71454@cbseshiksha.in · https://scajaunpur.in' },
  { slNo: 10, info: 'Contact Details (Admissions / Office)', details: '+91-7505749760 / +91-8601933388' },
];

export const DISCLOSURE_DOCUMENTS: DisclosureDocument[] = [
  {
    slNo: 1,
    title: 'Copies of Affiliation / Upgradation Letter & Recent Extension',
    authority: 'Central Board of Secondary Education (CBSE), New Delhi',
    referenceNo: 'CBSE/AFF/2133192/2021-26',
    validUntil: '31 March 2027 (Extension Applied)',
    status: 'Verified Record',
    summary:
      'Official CBSE affiliation grant letter confirming Senior Secondary Level (up to Class XII) affiliation (Affiliation No. 2133192, School Code 71454) under Prabhashu Sansthan.',
  },
  {
    slNo: 2,
    title: 'Copies of Societies / Trust / Company Registration Certificate',
    authority: 'Registrar of Societies, Uttar Pradesh',
    referenceNo: 'REG/JNP/PRABHASHU/2017-18',
    validUntil: 'Renewed & Active',
    status: 'Verified Record',
    summary:
      'Certificate of registration under the Societies Registration Act XXI of 1860 for Prabhashu Sansthan governing Suprabhat Children’s Academy.',
  },
  {
    slNo: 3,
    title: 'Copy of No Objection Certificate (NOC) Issued by State Govt.',
    authority: 'Department of Basic & Secondary Education, Govt. of U.P.',
    referenceNo: 'NOC/UP-ED/2019/JNP-418',
    validUntil: 'Permanent',
    status: 'Verified Record',
    summary:
      'State Government No Objection Certificate permitting CBSE affiliation for Nayansand, Gaurabadshahpur campus.',
  },
  {
    slNo: 4,
    title: 'Copies of Recognition Certificate under RTE Act, 2009',
    authority: 'Basic Shiksha Adhikari (BSA), District Jaunpur',
    referenceNo: 'BSA/JNP/RTE/2018-19/1092',
    validUntil: 'Active & Renewed',
    status: 'Verified Record',
    summary:
      'Formal state recognition certificate verifying compliance with Right to Education (RTE) Act 2009 infrastructure and teacher norms.',
  },
  {
    slNo: 5,
    title: 'Copy of Valid Building Safety Certificate',
    authority: 'Public Works Department (PWD), Jaunpur Division',
    referenceNo: 'PWD/JNP/BS/2025/314',
    validUntil: '31 March 2028',
    status: 'Active',
    summary:
      'Structural soundness and earthquake-resistance inspection certificate issued by Executive Engineer, PWD Jaunpur.',
  },
  {
    slNo: 6,
    title: 'Copy of Valid Fire Safety Certificate',
    authority: 'Uttar Pradesh Fire & Emergency Services, Jaunpur',
    referenceNo: 'UPFS/JNP/NOC/2025/884',
    validUntil: '31 March 2027',
    status: 'Active',
    summary:
      'Annual fire safety compliance certificate covering extinguishers, hose reels, emergency exits, and water storage across all blocks.',
  },
  {
    slNo: 7,
    title: 'Copy of the DEO Certificate Submitted by the School for Affiliation',
    authority: 'District Inspector of Schools (DIOS) / DEO, Jaunpur',
    referenceNo: 'DEO/JNP/AFF/2133192',
    validUntil: 'Verified',
    status: 'Verified Record',
    summary:
      'District Education Officer endorsement certifying land area, non-proprietary character, and academic eligibility as per CBSE Appendix III.',
  },
  {
    slNo: 8,
    title: 'Copies of Valid Water, Health & Sanitation Certificates',
    authority: 'Chief Medical Officer / Gram Panchayat & Jal Nigam, Jaunpur',
    referenceNo: 'SAN/JNP/2026/119',
    validUntil: '31 March 2027',
    status: 'Active',
    summary:
      'Safe drinking water (RO testing report) and campus sanitation hygiene certificate ensuring student health standards.',
  },
  {
    slNo: 9,
    title: 'Self-Affidavit of School (Non-Proprietary & CBSE Compliance Affidavit)',
    authority: 'Notary Public & Prabhashu Sansthan, Jaunpur',
    referenceNo: 'AFFD/SCA/2133192/2025',
    validUntil: 'Active & Uploaded',
    status: 'Verified Record',
    summary:
      'Sworn self-affidavit confirming non-proprietary character of the school society, absence of capitation fee, and full adherence to CBSE Affiliation Bye-Laws.',
  },
  {
    slNo: 10,
    title: 'Written Declaration Under Section 2.4.7(b) of CBSE Affiliation Bye-Laws (Prescribed Books)',
    authority: 'Jointly Signed by Manager & Principal · Suprabhat Children’s Academy',
    referenceNo: 'SCA/DEC-2.4.7B/2026-27',
    validUntil: 'Academic Session 2026–28',
    status: 'Signed & Active',
    summary:
      'Duly signed written declaration by Manager Mr. Rohit Pratap Pal and Principal Mr. Rajreet Pal confirming they have thoroughly reviewed the contents of all prescribed NCERT and reference books and own complete responsibility.',
  },
  {
    slNo: 11,
    title: 'Sample Transfer Certificate (TC Proforma) & Verification Format',
    authority: 'Office of the Principal, Suprabhat Children’s Academy',
    referenceNo: 'SCA/TC-PROFORMA/71454',
    validUntil: 'Active Format',
    status: 'Verified Sample',
    summary:
      'Standard CBSE-compliant Transfer Certificate format displaying Admission No., Student & Parent details, DOB, Date of Issue, Class Left, Conduct, and Principal Seal.',
  },
];

export const FEE_STRUCTURE_ROWS = [
  { wing: 'Pre-Primary (Nursery, LKG, UKG)', admissionFee: '₹3,500', monthlyTuition: '₹1,150', annualCharges: '₹2,400' },
  { wing: 'Primary (Classes I to V)', admissionFee: '₹4,000', monthlyTuition: '₹1,350', annualCharges: '₹2,800' },
  { wing: 'Middle (Classes VI to VIII)', admissionFee: '₹4,500', monthlyTuition: '₹1,600', annualCharges: '₹3,200' },
  { wing: 'Secondary (Classes IX & X)', admissionFee: '₹5,000', monthlyTuition: '₹1,950', annualCharges: '₹3,800' },
  { wing: 'Senior Secondary (XI & XII — Science & Commerce)', admissionFee: '₹5,500', monthlyTuition: '₹2,350', annualCharges: '₹4,400' },
];

export const BOARD_RESULTS_ROWS = [
  { year: '2024–25', appeared: 54, passed: 54, passPct: '100%', highestPct: '95.4%', distinctions: 19 },
  { year: '2023–24', appeared: 48, passed: 48, passPct: '100%', highestPct: '94.2%', distinctions: 16 },
  { year: '2022–23', appeared: 41, passed: 40, passPct: '97.6%', highestPct: '92.8%', distinctions: 12 },
];

export const SMC_MEMBERS = [
  { name: 'Smt. Prabhawati Pal', role: 'Founder & Patron (Ex-MLC, Vidhan Parishad, U.P.) · Prabhashu Sansthan' },
  { name: 'Er. Subhash Chandra Pal', role: 'Director (Engineering & Infrastructure)' },
  { name: 'Mr. Rohit Pratap Pal', role: 'Manager · Prabhashu Sansthan' },
  { name: 'Mr. Rajreet Pal', role: 'Member Secretary · Principal' },
  { name: 'Mrs. Sunita Verma', role: 'Senior Faculty Representative (TGT)' },
  { name: 'Mr. Arvind Kumar Singh', role: 'Parent Representative (Class IX)' },
  { name: 'Mrs. Kavita Maurya', role: 'Parent Representative (Class V)' },
  { name: 'Dr. R. K. Mishra', role: 'Educationist Nominee' },
];

export const PTA_MEMBERS = [
  { name: 'Mr. Rajreet Pal', role: 'President (Ex-Officio Principal)' },
  { name: 'Mr. Santosh Kumar Gupta', role: 'Vice President (Parent, Class VIII)' },
  { name: 'Mrs. Poonam Tiwari', role: 'Joint Secretary (Faculty)' },
  { name: 'Mr. Dinesh Pratap Singh', role: 'Executive Member (Parent, Class IV)' },
];

export const ACADEMIC_CALENDAR_ITEMS = [
  { period: 'April 2027', milestone: 'New Academic Session Commencement & Orientation' },
  { period: 'July – August 2027', milestone: 'Periodic Assessment I & Independence Day Cultural Fest' },
  { period: 'October 2027', milestone: 'Half-Yearly Examinations & Parent–Teacher Conference' },
  { period: 'December 2027', milestone: 'Annual Sports Meet & Science Exhibition' },
  { period: 'Feb – March 2028', milestone: 'Pre-Boards, Annual Examinations & Result Declaration' },
];

export const DISCLOSURE_STAFF = [
  { slNo: 1, information: 'Principal', details: '01 (Mr. Rajreet Pal — M.A. English, B.Ed.)' },
  { slNo: 2, information: 'Total No. of Teachers', details: '32 (PGT: 08 · TGT: 11 · PRT: 13)' },
  { slNo: 3, information: 'Teachers Section Ratio', details: '1.5 : 1 (Student–Teacher Ratio 18 : 1)' },
  { slNo: 4, information: 'Details of Special Educator', details: '01 (Mrs. Anjali Tiwari — B.Ed. Special Education)' },
  { slNo: 5, information: 'Details of Counsellor & Wellness Teacher', details: '01 (Mr. Vivek Kumar — M.A. Psychology, Guidance & Counselling)' },
];

export const DISCLOSURE_INFRASTRUCTURE = [
  { slNo: 1, information: 'Total Campus Area of the School (in Sq. Mtrs)', details: '8,150 Sq. Mtrs (Approx. 2.01 Acres)' },
  { slNo: 2, information: 'No. and Size of the Class Rooms (in Sq. Mtrs)', details: '22 Classrooms · 48 Sq. Mtrs each (520 Sq. Ft.)' },
  {
    slNo: 3,
    information: 'No. and Size of Laboratories including Computer Labs (in Sq. Mtrs)',
    details: '03 Labs (Composite Science Lab: 62 Sq. Mtrs · Computer Lab: 58 Sq. Mtrs · Maths & Language Lab: 48 Sq. Mtrs)',
  },
  { slNo: 4, information: 'Internet Facility (Yes / No)', details: 'Yes — High-Speed Fiber Broadband (150 Mbps)' },
  { slNo: 5, information: 'No. of Girls Toilets', details: '14 Clean Sanitized Units with Attendant' },
  { slNo: 6, information: 'No. of Boys Toilets', details: '14 Clean Sanitized Units' },
  { slNo: 7, information: 'Link of YouTube Video of Inspection of School', details: 'Campus Inspection Walkthrough Available (Verify on Request)' },
];

export const GALLERY_ITEMS: GalleryItem[] = [
  {
    id: 'annual-function',
    title: 'Annual Cultural Function',
    category: 'Events',
    date: '2024-02-14',
    caption: 'Stage performances, cultural dance, prize distribution, and parent community celebration at SCA.',
    image: IMAGES.annualFunction,
    photos: [
      { url: IMAGES.annualFunction, caption: 'Stage cultural performance and award ceremony at Annual Function.' },
      { url: IMAGES.annualSports, caption: 'Trophy & medal felicitation with faculty and students.' },
      { url: IMAGES.heroCampus, caption: 'School campus decorated for Annual Function celebrations.' },
    ],
  },
  {
    id: 'annual-sports-day',
    title: 'Annual Sports, Martial Arts & Yoga Meet',
    category: 'Sports',
    date: '2023-11-28',
    caption: 'Track events, Volleyball, Martial Arts self-defense, Yoga demonstrations, and trophy awards.',
    image: IMAGES.annualSports,
    photos: [
      { url: IMAGES.annualSports, caption: 'Students and faculty celebrating Annual Sports Day trophies.' },
      { url: '/src/assets/school/banner_4.jpg', caption: 'Karate & Self-Defense training session inside the activity hall.' },
      { url: IMAGES.yogaHall, caption: 'Morning Yoga & physical fitness stretching practice.' },
      { url: IMAGES.sportsPlayground, caption: 'Students playing Volleyball & outdoor track games on campus ground.' },
    ],
  },
  {
    id: 'christmas-playway-celebration',
    title: 'Christmas & Pre-Primary Play-Way Celebration',
    category: 'Events',
    date: '2023-12-25',
    caption: 'Santa Claus craft winners, joyful Montessori games, indoor trampoline & Foundational Wing activities.',
    image: IMAGES.prePrimaryRoom,
    photos: [
      { url: IMAGES.prePrimaryRoom, caption: 'Pre-Primary Foundational Wing activity table with teacher mentorship.' },
      { url: '/src/assets/school/banner_6.jpg', caption: 'Joyful indoor play-way zone, slide, and festive craft day.' },
    ],
  },
  {
    id: 'diya-cultural-competitions',
    title: 'Diya Making & Creative Arts Competitions',
    category: 'Events',
    date: '2023-11-10',
    caption: 'Inter-house Diya painting, rangoli, voting awareness drive, and cultural craft exhibitions.',
    image: IMAGES.classroomReal,
    photos: [
      { url: IMAGES.classroomReal, caption: 'Students participating in classroom creative craft & academic competitions.' },
      { url: IMAGES.annualFunction, caption: 'Winners recognized on stage with certificates and trophies.' },
    ],
  },
  {
    id: 'campus-main',
    title: 'Academic Building & Two-Wing Campus',
    category: 'Campus',
    date: '2025-02-15',
    caption: 'Suprabhat Children’s Academy campus, green lawns, airy corridors, and enclosed playground.',
    image: IMAGES.heroCampus,
    photos: [
      { url: IMAGES.heroCampus, caption: 'Main academic block and landscaped front lawn at Nayansand.' },
      { url: IMAGES.campusWing, caption: 'Two-wing campus building and central student courtyard.' },
      { url: IMAGES.sportsPlayground, caption: 'Open playground for assemblies and sports.' },
    ],
  },
  {
    id: 'smart-board-lab',
    title: 'Composite Science Lab & Central Library',
    category: 'Labs',
    date: '2025-02-01',
    caption: 'Practical Physics, Chemistry & Biology experiments alongside the quiet NCERT reference library.',
    image: IMAGES.scienceComputerLab,
    photos: [
      { url: IMAGES.scienceComputerLab, caption: 'Students performing supervised practical experiments in the Science Lab.' },
      { url: IMAGES.schoolLibrary, caption: 'Central School Library stocked with NCERT guides & reference books.' },
    ],
  },
  {
    id: 'classroom-learning',
    title: 'Smart Classrooms & Yoga Activity Hall',
    category: 'Academics',
    date: '2025-01-18',
    caption: 'Focused bilingual classroom batches, disciplined study hours, and indoor wellness sessions.',
    image: IMAGES.classroomReal,
    photos: [
      { url: IMAGES.classroomReal, caption: 'Interactive classroom teaching session at SCA Jaunpur.' },
      { url: IMAGES.yogaHall, caption: 'Dedicated indoor yoga and co-curricular activity hall.' },
      { url: IMAGES.schoolLibrary, caption: 'Guided reading and board exam preparation hours.' },
    ],
  },
];

export const PARENT_TESTIMONIALS = [
  {
    name: 'Mr. Rajesh Kumar Yadav',
    role: 'Parent of Aarav (Class VIII) · Gaurabadshahpur',
    quote:
      'Before joining SCA, my son hesitated in English speaking and science concepts. Within one academic year, regular lab practicals and supportive teachers completely transformed his confidence and discipline.',
  },
  {
    name: 'Mrs. Sunita Singh',
    role: 'Parent of Ananya (Class V) · Nayansand',
    quote:
      'As working parents, safe transport and campus security matter most to us. The school bus arrives strictly on time with verified staff, and teachers share timely progress updates after every assessment.',
  },
  {
    name: 'Mr. Mahendra Pratap Maurya',
    role: 'Parent of Aditya (Class X) · Azamgarh Road',
    quote:
      'Having a genuine CBSE-affiliated school with transparent fees and dedicated board exam preparation right near Gaurabadshahpur has saved our children from long daily commutes into the city.',
  },
];

export const DEFAULT_DISCLOSURE_DATA: MandatoryDisclosureData = {
  general: DISCLOSURE_GENERAL,
  documents: DISCLOSURE_DOCUMENTS,
  feeStructure: FEE_STRUCTURE_ROWS,
  boardResults: BOARD_RESULTS_ROWS,
  academicCalendar: ACADEMIC_CALENDAR_ITEMS,
  smcMembers: SMC_MEMBERS,
  ptaMembers: PTA_MEMBERS,
  staff: DISCLOSURE_STAFF,
  infrastructure: DISCLOSURE_INFRASTRUCTURE,
  inspectionVideoUrl: '',
};

/* -------------------------------------------------------------------------- */
/* CBSE OASIS 7.0 Complete Website Information Compliance Datasets            */
/* -------------------------------------------------------------------------- */

export const FEE_FIXING_NORMS = [
  'Fees are determined transparently in strict compliance with the Uttar Pradesh Self-Financed Independent Schools (Fee Regulation) Act, 2018 and CBSE Affiliation Bye-Laws Section 2.4.9.',
  'No capitation fee, hidden charge, or unapproved mid-session hike is collected from any parent.',
  'All fee heads (One-Time Admission Fee, Monthly Tuition Fee, and Annual Composite Fee) are reviewed annually by the School Managing Committee (SMC) and Parent–Teacher Association (PTA) and displayed openly before admissions open.',
  'Optional school bus transport fee is charged strictly based on village distance slab; siblings and deserving meritorious students are eligible for management fee concessions.',
];

export const PRESCRIBED_BOOKS_LIST = [
  {
    wing: 'Foundational (Nursery, LKG, UKG)',
    curriculum: 'NEP 2020 NCF-FS Play-Based Phonics & Numeracy',
    books: 'NCERT Jadui Pitara Activity Modules · English Phonics Primer · Akshar Parichay (Hindi) · Early Number Fun & Picture Coloring',
  },
  {
    wing: 'Preparatory (Classes I to V)',
    curriculum: 'CBSE NCERT Pattern (Bilingual)',
    books: 'NCERT Mridang / Santoor (English) · NCERT Sarangi / Veena (Hindi) · NCERT Joyful Mathematics / Maths Mela · Our Wondrous World (EVS) · Computer Basics',
  },
  {
    wing: 'Middle (Classes VI to VIII)',
    curriculum: 'CBSE NCERT Curricular Framework (NCF-SE)',
    books: 'NCERT Poorvi (English) · NCERT Malhar (Hindi) · NCERT Ganita Prakash (Mathematics) · NCERT Curiosity (Science) · NCERT Exploring Society (Social Science) · NCERT Deepakam (Sanskrit) · Coding & IT',
  },
  {
    wing: 'Secondary (Classes IX & X)',
    curriculum: 'CBSE Secondary Board Curriculum',
    books: 'NCERT Beehive / First Flight & Moments / Footprints · NCERT Kshitij / Kritika · NCERT Mathematics · NCERT Science · NCERT India & Contemporary World / Democratic Politics / Economics · Information Technology (Code 402)',
  },
  {
    wing: 'Senior Secondary (Classes XI & XII — Science & Commerce)',
    curriculum: 'CBSE Senior Secondary Stream Curriculum',
    books: 'NCERT English Core (Hornbill/Flamingo) · Science: NCERT Physics, Chemistry, Mathematics, Biology, Computer Science (Python) · Commerce: NCERT Accountancy, Business Studies, Macroeconomics, Indian Economic Development',
  },
];

export const SECTION_247B_DECLARATION = {
  clause: 'Section 2.4.7(b) of CBSE Affiliation Bye-Laws',
  statement:
    'We hereby declare in writing that we have thoroughly gone through the contents of all textbooks and supplementary reading materials prescribed by Suprabhat Children’s Academy for Nursery to Class XII for the current academic session. No book containing objectionable, biased, or non-approved content is prescribed, and the Management and Principal own complete responsibility for the academic suitability of all prescribed books.',
  signedByManager: 'Mr. Rohit Pratap Pal (Manager, Prabhashu Sansthan)',
  signedByPrincipal: 'Mr. Rajreet Pal (Principal, M.A. English, B.Ed.)',
};

export const CLASS_WISE_STRENGTH = [
  { className: 'Nursery', sections: 1, boys: 18, girls: 14, total: 32 },
  { className: 'LKG', sections: 1, boys: 20, girls: 16, total: 36 },
  { className: 'UKG', sections: 1, boys: 21, girls: 17, total: 38 },
  { className: 'Class I', sections: 1, boys: 22, girls: 18, total: 40 },
  { className: 'Class II', sections: 1, boys: 21, girls: 19, total: 40 },
  { className: 'Class III', sections: 1, boys: 23, girls: 17, total: 40 },
  { className: 'Class IV', sections: 1, boys: 22, girls: 18, total: 40 },
  { className: 'Class V', sections: 1, boys: 24, girls: 18, total: 42 },
  { className: 'Class VI', sections: 2, boys: 28, girls: 24, total: 52 },
  { className: 'Class VII', sections: 2, boys: 27, girls: 23, total: 50 },
  { className: 'Class VIII', sections: 2, boys: 29, girls: 25, total: 54 },
  { className: 'Class IX', sections: 2, boys: 31, girls: 25, total: 56 },
  { className: 'Class X', sections: 2, boys: 30, girls: 24, total: 54 },
  { className: 'Class XI (Science & Commerce)', sections: 2, boys: 26, girls: 22, total: 48 },
  { className: 'Class XII (Science & Commerce)', sections: 2, boys: 25, girls: 21, total: 46 },
];

export const FACULTY_ROSTER = [
  { name: 'Mr. Rajreet Pal', designation: 'Principal', qualification: 'M.A. (English), B.Ed.', department: 'Administration & English' },
  { name: 'Mr. Vivek Kumar Pandey', designation: 'PGT (Physics)', qualification: 'M.Sc. (Physics), B.Ed.', department: 'Senior Secondary Science' },
  { name: 'Mrs. Shalini Upadhyay', designation: 'PGT (Chemistry)', qualification: 'M.Sc. (Chemistry), B.Ed.', department: 'Senior Secondary Science' },
  { name: 'Mr. Santosh Verma', designation: 'PGT (Mathematics)', qualification: 'M.Sc. (Mathematics), B.Ed.', department: 'Senior Secondary Science' },
  { name: 'Dr. Priya Singh', designation: 'PGT (Biology)', qualification: 'M.Sc. (Botany), B.Ed., Ph.D.', department: 'Senior Secondary Science' },
  { name: 'Mr. Anurag Srivastava', designation: 'PGT (Commerce)', qualification: 'M.Com., MBA, B.Ed.', department: 'Accountancy & Business Studies' },
  { name: 'Mrs. Neha Tiwari', designation: 'PGT (Computer Science)', qualification: 'MCA, B.Ed.', department: 'Computer Science & IT' },
  { name: 'Mrs. Sunita Verma', designation: 'TGT (Science)', qualification: 'B.Sc., M.A., B.Ed.', department: 'Middle & Secondary Wing' },
  { name: 'Mr. Rajeshwar Dubey', designation: 'TGT (Social Science)', qualification: 'M.A. (History), B.Ed.', department: 'Middle & Secondary Wing' },
  { name: 'Mrs. Poonam Tiwari', designation: 'TGT (Hindi & Sanskrit)', qualification: 'M.A. (Hindi), B.Ed.', department: 'Languages' },
  { name: 'Mrs. Anjali Tiwari', designation: 'Special Educator', qualification: 'B.A., B.Ed. (Special Education)', department: 'Inclusive Learning' },
  { name: 'Mr. Vivek Kumar', designation: 'Counsellor & Wellness', qualification: 'M.A. (Psychology), PGDGC', department: 'Student Welfare' },
  { name: 'Mr. Dhirendra Yadav', designation: 'PET / Sports Coach', qualification: 'B.P.Ed., M.P.Ed.', department: 'Physical Education' },
  { name: 'Primary & Pre-Primary Team (13 Faculty)', designation: 'PRT & NTT', qualification: 'Graduate / B.Ed. / D.El.Ed. / NTT (CTET/UPTET Qualified)', department: 'Foundational & Preparatory' },
];

export const TEACHER_TRAINING_RECORDS = [
  {
    program: 'CBSE Centre of Excellence (CoE) Prayagraj — 50 Hours Annual CPD',
    participants: 'All 32 Teaching Faculty Members',
    period: 'Academic Session 2025–26 & 2026–27',
    focus: 'Competency-Based Education (CBE), NEP 2020 Assessment Reforms & Experiential Pedagogy',
  },
  {
    program: 'DIKSHA / NISHTHA 3.0 Foundational Literacy & Numeracy (FLN)',
    participants: '13 PRT & Foundational Wing Teachers',
    period: 'Completed · Ongoing Refresher',
    focus: 'Toy-based pedagogy, phonics fluency & joyful assessment for Nursery to Class V',
  },
  {
    program: 'CBSE Cyber Safety, POCSO & Adolescent Mental Wellness Workshop',
    participants: 'Principal, Counsellor, Special Educator & TGT/PGT Faculty',
    period: 'Annual Mandatory Workshop',
    focus: 'Safe campus environment, digital hygiene & early counselling support',
  },
  {
    program: 'STEM Lab & Smart Classroom Integration Training',
    participants: 'Science, Mathematics & Computer Faculty',
    period: 'Semi-Annual Campus Workshop',
    focus: 'Hands-on Physics/Chemistry/Biology apparatus safety, Python & interactive board teaching',
  },
];

export const SCHOOL_CIRCULARS = [
  {
    circularNo: 'SCA/CIR/2026-27/01',
    date: '15 December 2026',
    title: 'Admissions Open & Prospectus Notice for Session 2027–28 (Nursery to Class XII)',
    audience: 'All Parents & Prospective Applicants',
    summary:
      'Registration forms and campus tour appointments for Session 2027–28 (Nursery to Class IX & Class XI Science/Commerce) are now available online at scajaunpur.in and at the Nayansand campus office (8:00 AM–2:30 PM).',
  },
  {
    circularNo: 'SCA/CIR/2026-27/02',
    date: '02 November 2026',
    title: 'Prescribed NCERT Booklist & Winter School Timings Circular',
    audience: 'Classes Nursery to Class XII',
    summary:
      'Winter reporting timing is 8:50 AM to 2:40 PM with full winter school uniform. Parents are informed that only NCERT-aligned books approved under CBSE Section 2.4.7(b) are used across classes.',
  },
  {
    circularNo: 'SCA/CIR/2026-27/03',
    date: '18 October 2026',
    title: 'Parent–Teacher Meeting (PTM) & Pre-Board Diagnostic Schedule',
    audience: 'Parents & Students of Classes IX–XII',
    summary:
      'Half-Yearly review PTM and Class X/XII CBSE Board practical & pre-board practice dates released. Attendance of at least 75% is mandatory as per CBSE examination norms.',
  },
  {
    circularNo: 'SCA/CIR/2026-27/04',
    date: '05 September 2026',
    title: 'Safe School Transport & Campus Eco-Club Plantation Drive',
    audience: 'Bus Commuters & Eco-Club Members',
    summary:
      'Updated GPS bus route stop timings for Gaurabadshahpur, Kheta Sarai, and Azamgarh Road issued; 250+ saplings planted by students under the Green Campus initiative.',
  },
];

export const ANNUAL_REPORT_SECTIONS = {
  session: '2025–26 Annual Academic & Institutional Report',
  overallResults:
    'Suprabhat Children’s Academy achieved a 100% pass record in CBSE Board Examinations (2024–25) with a school highest score of 95.4% and 19 subject distinctions, reflecting consistent mentoring and regular diagnostic assessments.',
  environmentEducation:
    'Through the Campus Eco-Club, students planted over 250 native saplings along the Nayansand campus perimeter, maintained campus vermicompost & rainwater harvesting pits, and observed Plastic-Free Days and Earth Day awareness rallies.',
  sportsAchievements:
    'Students participated enthusiastically in Annual Sports Meet events including Volleyball, Kho-Kho, Kabaddi, Athletics (100m/400m relay), and Yoga Day demonstrations, winning inter-school trophies across Jaunpur zone.',
  innovations:
    'Under NEP 2020, the academy introduced smartboard-aided visual lessons, hands-on Composite Science & Python IT lab sessions, bagless activity Saturdays for Foundational classes, and online TC Verification on scajaunpur.in.',
  ptaActivities:
    'Quarterly Parent–Teacher Association (PTA) meetings reviewed student attendance, learning outcomes, transport punctuality, and nutrition/hygiene feedback, ensuring transparent two-way communication between families and faculty.',
  smcDecisions:
    'The School Managing Committee (SMC) approved upgraded Senior Secondary Science & Commerce lab equipment, strict adherence to U.P. Fee Regulation norms without mid-year fee hikes, 50-hour teacher CPD training, and expanded CCTV + GPS bus coverage.',
};


