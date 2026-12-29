import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

const DATA_DIR = path.resolve(__dirname, 'data');
const CMS_FILE = path.resolve(DATA_DIR, 'school_cms.json');
const AUTH_FILE = path.resolve(DATA_DIR, 'admin_auth.json');
const UPLOADS_DIR = path.resolve(__dirname, 'public', 'uploads');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// Session signing key kept in memory if SESSION_SECRET is unset
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const TOKEN_TTL_MS = 1000 * 60 * 60 * 8; // 8 hours

export interface GalleryPhotoRecord {
  url: string;
  caption?: string;
}

export interface GalleryItemRecord {
  id: string;
  title: string;
  category: 'Campus' | 'Academics' | 'Labs' | 'Sports' | 'Events';
  caption: string;
  image: string;
  date?: string;
  photos?: GalleryPhotoRecord[];
}

export interface TransferCertificateRecord {
  id: string;
  admissionNo: string;
  tcNo: string;
  studentName: string;
  fatherName: string;
  motherName: string;
  dob: string;
  classLeft: string;
  issueDate: string; // YYYY-MM-DD
  session: string;
  status: 'Verified' | 'Issued' | 'Cancelled';
  remarks?: string;
  scannedFileUrl?: string;
}

export interface AdmissionInquiryRecord {
  id: string;
  referenceId: string;
  studentName: string;
  parentName?: string;
  applyingClass: string;
  parentMobile: string;
  villageTown?: string;
  inquiryType?: string;
  source: string;
  submittedAt: string;
}

export interface SchoolBrandingRecord {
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

export interface ErpPortalConfig {
  enabled: boolean;
  erpUrl: string;
  providerLabel: string;
  notes: string;
}

export interface DisclosureGeneralRow {
  slNo: number;
  info: string;
  details: string;
}

export interface DisclosureDocumentRow {
  slNo: number;
  title: string;
  authority: string;
  referenceNo: string;
  validUntil: string;
  status: string;
  summary: string;
  fileUrl?: string;
}

export interface FeeStructureRow {
  wing: string;
  admissionFee: string;
  monthlyTuition: string;
  annualCharges: string;
}

export interface BoardResultRow {
  year: string;
  appeared: number;
  passed: number;
  passPct: string;
  highestPct: string;
  distinctions: number;
}

export interface CalendarRow {
  period: string;
  milestone: string;
}

export interface CommitteeMemberRow {
  name: string;
  role: string;
}

export interface DisclosureInfoRow {
  slNo: number;
  information: string;
  details: string;
}

export interface MandatoryDisclosureRecord {
  general: DisclosureGeneralRow[];
  documents: DisclosureDocumentRow[];
  feeStructure: FeeStructureRow[];
  boardResults: BoardResultRow[];
  academicCalendar: CalendarRow[];
  smcMembers: CommitteeMemberRow[];
  ptaMembers: CommitteeMemberRow[];
  staff: DisclosureInfoRow[];
  infrastructure: DisclosureInfoRow[];
  inspectionVideoUrl: string;
}

export interface SchoolCmsDatabase {
  branding: SchoolBrandingRecord;
  gallery: GalleryItemRecord[];
  transferCertificates: TransferCertificateRecord[];
  disclosure: MandatoryDisclosureRecord;
  inquiries: AdmissionInquiryRecord[];
  googleAppsScriptUrl: string;
  notificationEmail: string;
  driveArchiveFolderUrl: string;
  maxUploadSizeKb: 500 | 1024;
  erpConfig: ErpPortalConfig;
  updatedAt: string;
}

const DEFAULT_CMS_DATA: SchoolCmsDatabase = {
  branding: {
    logoUrl: '/src/assets/school/crest.png',
    heroCampusUrl: '/src/assets/school/campus_1.jpg',
    managerPhotoUrl: '/src/assets/school/manager.jpg',
    principalPhotoUrl: '/src/assets/school/principal.jpg',
    managerName: 'Mr. Rohit Pratap Pal',
    principalName: 'Mr. Rajreet Pal',
    admissionSession: '2027–28',
    facebookUrl: 'https://www.facebook.com/',
    instagramUrl: 'https://www.instagram.com/',
    youtubeUrl: 'https://www.youtube.com/',
    xUrl: '',
    whatsappChannelUrl: '',
    contactPhone: '+91 75057 49760',
    whatsappNumber: '917505749760',
  },
  gallery: [
    {
      id: 'annual-function',
      title: 'Annual Cultural Function',
      category: 'Events',
      caption: 'Stage performances, cultural dance, prize distribution, and parent community celebration at SCA.',
      image: '/src/assets/school/annual_function.jpg',
      date: '2024-02-14',
      photos: [
        { url: '/src/assets/school/annual_function.jpg', caption: 'Stage cultural performance and award ceremony at Annual Function.' },
        { url: '/src/assets/school/annual_sports.jpg', caption: 'Trophy & medal felicitation with faculty and students.' },
        { url: '/src/assets/school/campus_1.jpg', caption: 'School campus decorated for Annual Function celebrations.' },
      ],
    },
    {
      id: 'annual-sports-day',
      title: 'Annual Sports, Martial Arts & Yoga Meet',
      category: 'Sports',
      caption: 'Track events, Volleyball, Martial Arts self-defense, Yoga demonstrations, and trophy awards.',
      image: '/src/assets/school/annual_sports.jpg',
      date: '2023-11-28',
      photos: [
        { url: '/src/assets/school/annual_sports.jpg', caption: 'Students and faculty celebrating Annual Sports Day trophies.' },
        { url: '/src/assets/school/banner_4.jpg', caption: 'Karate & Self-Defense training session inside the activity hall.' },
        { url: '/src/assets/school/banner_7.jpg', caption: 'Morning Yoga & physical fitness stretching practice.' },
        { url: '/src/assets/school/playground_real.jpg', caption: 'Students playing Volleyball & outdoor track games on campus ground.' },
      ],
    },
    {
      id: 'christmas-playway-celebration',
      title: 'Christmas & Pre-Primary Play-Way Celebration',
      category: 'Events',
      caption: 'Santa Claus craft winners, joyful Montessori games, indoor trampoline & Foundational Wing activities.',
      image: '/src/assets/school/banner_5.jpg',
      date: '2023-12-25',
      photos: [
        { url: '/src/assets/school/banner_5.jpg', caption: 'Pre-Primary Foundational Wing activity table with teacher mentorship.' },
        { url: '/src/assets/school/banner_6.jpg', caption: 'Joyful indoor play-way zone, slide, and festive craft day.' },
      ],
    },
    {
      id: 'diya-cultural-competitions',
      title: 'Diya Making & Creative Arts Competitions',
      category: 'Events',
      caption: 'Inter-house Diya painting, rangoli, voting awareness drive, and cultural craft exhibitions.',
      image: '/src/assets/school/campus_3.jpg',
      date: '2023-11-10',
      photos: [
        { url: '/src/assets/school/campus_3.jpg', caption: 'Students participating in classroom creative craft & academic competitions.' },
        { url: '/src/assets/school/annual_function.jpg', caption: 'Winners recognized on stage with certificates and trophies.' },
      ],
    },
    {
      id: 'campus-main',
      title: 'Academic Building & Two-Wing Campus',
      category: 'Campus',
      caption: 'Suprabhat Children’s Academy campus, green lawns, airy corridors, and enclosed playground.',
      image: '/src/assets/school/campus_1.jpg',
      date: '2025-02-15',
      photos: [
        { url: '/src/assets/school/campus_1.jpg', caption: 'Main academic block and landscaped front lawn at Nayansand.' },
        { url: '/src/assets/school/campus_2.jpg', caption: 'Two-wing campus building and central student courtyard.' },
        { url: '/src/assets/school/playground_real.jpg', caption: 'Open playground for assemblies and sports.' },
      ],
    },
    {
      id: 'smart-board-lab',
      title: 'Composite Science Lab & Central Library',
      category: 'Labs',
      caption: 'Practical Physics, Chemistry & Biology experiments alongside the quiet NCERT reference library.',
      image: '/src/assets/school/lab_real.jpg',
      date: '2025-02-01',
      photos: [
        { url: '/src/assets/school/lab_real.jpg', caption: 'Students performing supervised practical experiments in the Science Lab.' },
        { url: '/src/assets/school/library_real.jpg', caption: 'Central School Library stocked with NCERT guides & reference books.' },
      ],
    },
    {
      id: 'classroom-learning',
      title: 'Smart Classrooms & Yoga Activity Hall',
      category: 'Academics',
      caption: 'Focused bilingual classroom batches, disciplined study hours, and indoor wellness sessions.',
      image: '/src/assets/school/campus_3.jpg',
      date: '2025-01-18',
      photos: [
        { url: '/src/assets/school/campus_3.jpg', caption: 'Interactive classroom teaching session at SCA Jaunpur.' },
        { url: '/src/assets/school/banner_7.jpg', caption: 'Dedicated indoor yoga and co-curricular activity hall.' },
        { url: '/src/assets/school/library_real.jpg', caption: 'Guided reading and board exam preparation hours.' },
      ],
    },
  ],
  transferCertificates: [
    {
      id: 'tc-1',
      admissionNo: 'SCA-1042',
      tcNo: 'TC/2025-26/042',
      studentName: 'Utkarsh Yadav',
      fatherName: 'Mr. Rajesh Yadav',
      motherName: 'Mrs. Sunita Yadav',
      dob: '2011-07-14',
      classLeft: 'Class VIII',
      issueDate: '2026-04-08',
      session: '2025-26',
      status: 'Verified',
      remarks: 'Passed & Promoted to Class IX. All dues cleared.',
    },
    {
      id: 'tc-2',
      admissionNo: 'SCA-0918',
      tcNo: 'TC/2024-25/118',
      studentName: 'Shreya Singh',
      fatherName: 'Mr. Arvind Kumar Singh',
      motherName: 'Mrs. Rekha Singh',
      dob: '2009-03-22',
      classLeft: 'Class X',
      issueDate: '2025-05-24',
      session: '2024-25',
      status: 'Verified',
      remarks: 'Completed CBSE Secondary Board Examination.',
    },
    {
      id: 'tc-3',
      admissionNo: 'SCA-1105',
      tcNo: 'TC/2025-26/089',
      studentName: 'Anshuman Maurya',
      fatherName: 'Mr. Dinesh Maurya',
      motherName: 'Mrs. Kavita Maurya',
      dob: '2014-11-05',
      classLeft: 'Class V',
      issueDate: '2026-04-15',
      session: '2025-26',
      status: 'Verified',
      remarks: 'Good conduct and regular attendance.',
    },
  ],
  inquiries: [],
  disclosure: {
    general: [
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
    ],
    documents: [
      {
        slNo: 1,
        title: 'Copies of Affiliation / Upgradation Letter & Recent Extension',
        authority: 'Central Board of Secondary Education (CBSE), New Delhi',
        referenceNo: 'CBSE/AFF/2133192/2021-26',
        validUntil: '31 March 2027 (Extension Applied)',
        status: 'Verified Record',
        summary:
          'Official CBSE affiliation grant letter confirming Senior Secondary Level (up to Class XII) affiliation (Affiliation No. 2133192, School Code 71454) under Prabhashu Sansthan.',
        fileUrl: '',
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
        fileUrl: '',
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
        fileUrl: '',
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
        fileUrl: '',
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
        fileUrl: '',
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
        fileUrl: '',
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
        fileUrl: '',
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
        fileUrl: '',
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
        fileUrl: '',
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
        fileUrl: '',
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
        fileUrl: '',
      },
    ],
    feeStructure: [
      { wing: 'Pre-Primary (Nursery, LKG, UKG)', admissionFee: '₹3,500', monthlyTuition: '₹1,150', annualCharges: '₹2,400' },
      { wing: 'Primary (Classes I to V)', admissionFee: '₹4,000', monthlyTuition: '₹1,350', annualCharges: '₹2,800' },
      { wing: 'Middle (Classes VI to VIII)', admissionFee: '₹4,500', monthlyTuition: '₹1,600', annualCharges: '₹3,200' },
      { wing: 'Secondary (Classes IX & X)', admissionFee: '₹5,000', monthlyTuition: '₹1,950', annualCharges: '₹3,800' },
      { wing: 'Senior Secondary (XI & XII — Science & Commerce)', admissionFee: '₹5,500', monthlyTuition: '₹2,350', annualCharges: '₹4,400' },
    ],
    boardResults: [
      { year: '2024–25', appeared: 54, passed: 54, passPct: '100%', highestPct: '95.4%', distinctions: 19 },
      { year: '2023–24', appeared: 48, passed: 48, passPct: '100%', highestPct: '94.2%', distinctions: 16 },
      { year: '2022–23', appeared: 41, passed: 40, passPct: '97.6%', highestPct: '92.8%', distinctions: 12 },
    ],
    academicCalendar: [
      { period: 'April 2027', milestone: 'New Academic Session Commencement & Orientation' },
      { period: 'July – August 2027', milestone: 'Periodic Assessment I & Independence Day Cultural Fest' },
      { period: 'October 2027', milestone: 'Half-Yearly Examinations & Parent–Teacher Conference' },
      { period: 'December 2027', milestone: 'Annual Sports Meet & Science Exhibition' },
      { period: 'Feb – March 2028', milestone: 'Pre-Boards, Annual Examinations & Result Declaration' },
    ],
    smcMembers: [
      { name: 'Smt. Prabhawati Pal', role: 'Founder & Patron (Ex-MLC, Vidhan Parishad, U.P.) · Prabhashu Sansthan' },
      { name: 'Er. Subhash Chandra Pal', role: 'Director (Engineering & Infrastructure)' },
      { name: 'Mr. Rohit Pratap Pal', role: 'Manager · Prabhashu Sansthan' },
      { name: 'Mr. Rajreet Pal', role: 'Member Secretary · Principal' },
      { name: 'Mrs. Sunita Verma', role: 'Senior Faculty Representative (TGT)' },
      { name: 'Mr. Arvind Kumar Singh', role: 'Parent Representative (Class IX)' },
      { name: 'Mrs. Kavita Maurya', role: 'Parent Representative (Class V)' },
      { name: 'Dr. R. K. Mishra', role: 'Educationist Nominee' },
    ],
    ptaMembers: [
      { name: 'Mr. Rajreet Pal', role: 'President (Ex-Officio Principal)' },
      { name: 'Mr. Santosh Kumar Gupta', role: 'Vice President (Parent, Class VIII)' },
      { name: 'Mrs. Poonam Tiwari', role: 'Joint Secretary (Faculty)' },
      { name: 'Mr. Dinesh Pratap Singh', role: 'Executive Member (Parent, Class IV)' },
    ],
    staff: [
      { slNo: 1, information: 'Principal', details: '01 (Mr. Rajreet Pal — M.A. English, B.Ed.)' },
      { slNo: 2, information: 'Total No. of Teachers', details: '32 (PGT: 08 · TGT: 11 · PRT: 13)' },
      { slNo: 3, information: 'Teachers Section Ratio', details: '1.5 : 1 (Student–Teacher Ratio 18 : 1)' },
      { slNo: 4, information: 'Details of Special Educator', details: '01 (Mrs. Anjali Tiwari — B.Ed. Special Education)' },
      { slNo: 5, information: 'Details of Counsellor & Wellness Teacher', details: '01 (Mr. Vivek Kumar — M.A. Psychology, Guidance & Counselling)' },
    ],
    infrastructure: [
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
    ],
    inspectionVideoUrl: '',
  },
  googleAppsScriptUrl: '',
  notificationEmail: 'info@scajaunpur.in',
  driveArchiveFolderUrl: '',
  maxUploadSizeKb: 1024,
  erpConfig: {
    enabled: false,
    erpUrl: '',
    providerLabel: 'SCA Jaunpur School ERP',
    notes: 'Connect your school ERP URL here once student/staff ERP modules go live.',
  },
  updatedAt: new Date().toISOString(),
};

function mergeMissingOasisDefaults(saved: Partial<MandatoryDisclosureRecord>): MandatoryDisclosureRecord {
  const base = DEFAULT_CMS_DATA.disclosure;
  const general = Array.isArray(saved.general) ? [...saved.general] : [...base.general];
  const existingGeneralInfos = new Set(general.map((g) => g.info.toLowerCase()));
  for (const row of base.general) {
    if (!existingGeneralInfos.has(row.info.toLowerCase())) {
      general.push({ ...row, slNo: general.length + 1 });
    }
  }
  for (let i = 0; i < general.length; i++) {
    const g = general[i];
    if (g.info.toLowerCase().includes('school code') && g.details.trim() === '7154') {
      general[i] = { ...g, details: '71454' };
    } else if (g.info.toLowerCase().includes('authorities')) {
      let nextDetails = g.details;
      if (nextDetails.includes('Smt. Prabhawati Pal') && !nextDetails.includes('Ex-MLC')) {
        nextDetails = nextDetails.replace('Smt. Prabhawati Pal', 'Smt. Prabhawati Pal (Ex-MLC, U.P.)');
      }
      if (nextDetails.includes('Er. Subhash Chandra Pal') && !nextDetails.includes('9839456597')) {
        nextDetails = nextDetails.replace('Er. Subhash Chandra Pal', 'Er. Subhash Chandra Pal (+91-9839456597)');
      }
      if (nextDetails !== g.details) {
        general[i] = { ...g, details: nextDetails };
      }
    }
  }

  const documents = Array.isArray(saved.documents)
    ? saved.documents.map((d) => ({
        ...d,
        referenceNo:
          d.referenceNo === 'SCA/TC-PROFORMA/7154' ? 'SCA/TC-PROFORMA/71454' : d.referenceNo,
        summary: d.summary ? d.summary.replace(/School Code 7154/g, 'School Code 71454') : d.summary,
      }))
    : [...base.documents];
  const existingDocTitles = documents.map((d) => d.title.toLowerCase());
  for (const doc of base.documents) {
    const key = doc.title.toLowerCase();
    const isPresent = existingDocTitles.some(
      (t) =>
        t === key ||
        (key.includes('self-affidavit') && t.includes('affidavit')) ||
        (key.includes('2.4.7(b)') && t.includes('2.4.7')) ||
        (key.includes('sample transfer certificate') && t.includes('transfer certificate'))
    );
    if (!isPresent) {
      documents.push({ ...doc, slNo: documents.length + 1 });
    }
  }

  const smcMembers = (Array.isArray(saved.smcMembers) ? [...saved.smcMembers] : [...base.smcMembers]).map(
    (m) =>
      m.name.toLowerCase().includes('prabhawati pal') && !m.role.includes('Ex-MLC')
        ? { ...m, role: 'Founder & Patron (Ex-MLC, Vidhan Parishad, U.P.) · Prabhashu Sansthan' }
        : m
  );
  const existingSmcNames = new Set(smcMembers.map((m) => m.name.toLowerCase()));
  const missingSmc = base.smcMembers.filter((m) => !existingSmcNames.has(m.name.toLowerCase()));
  const mergedSmc = [...missingSmc, ...smcMembers];

  return {
    ...base,
    ...saved,
    general: general.map((r, i) => ({ ...r, slNo: i + 1 })),
    documents: documents.map((d, i) => ({ ...d, slNo: i + 1 })),
    smcMembers: mergedSmc,
  };
}

function mergeGalleryAlbums(savedGallery?: GalleryItemRecord[]): GalleryItemRecord[] {
  if (!Array.isArray(savedGallery) || savedGallery.length === 0) {
    return structuredClone(DEFAULT_CMS_DATA.gallery);
  }
  const defaultsById = new Map(DEFAULT_CMS_DATA.gallery.map((g) => [g.id, g]));
  const normalized = savedGallery.map((item) => {
    const def = defaultsById.get(item.id);
    if ((!Array.isArray(item.photos) || item.photos.length === 0) && def?.photos) {
      return { ...item, photos: structuredClone(def.photos) };
    }
    return item;
  });
  const existingIds = new Set(normalized.map((g) => g.id));
  for (const defEvent of DEFAULT_CMS_DATA.gallery) {
    if (defEvent.category === 'Events' && !existingIds.has(defEvent.id)) {
      normalized.push(structuredClone(defEvent));
    }
  }
  return normalized;
}

function readCmsData(): SchoolCmsDatabase {
  try {
    if (!fs.existsSync(CMS_FILE)) {
      fs.writeFileSync(CMS_FILE, JSON.stringify(DEFAULT_CMS_DATA, null, 2), 'utf-8');
      return structuredClone(DEFAULT_CMS_DATA);
    }
    const raw = fs.readFileSync(CMS_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<SchoolCmsDatabase>;
    return {
      branding: { ...DEFAULT_CMS_DATA.branding, ...(parsed.branding || {}) },
      gallery: mergeGalleryAlbums(parsed.gallery),
      transferCertificates: Array.isArray(parsed.transferCertificates)
        ? parsed.transferCertificates
        : DEFAULT_CMS_DATA.transferCertificates,
      disclosure: mergeMissingOasisDefaults(parsed.disclosure || {}),
      inquiries: Array.isArray(parsed.inquiries) ? parsed.inquiries : [],
      googleAppsScriptUrl:
        typeof parsed.googleAppsScriptUrl === 'string' ? parsed.googleAppsScriptUrl : '',
      notificationEmail:
        typeof parsed.notificationEmail === 'string' && parsed.notificationEmail.trim()
          ? parsed.notificationEmail.trim()
          : DEFAULT_CMS_DATA.notificationEmail,
      driveArchiveFolderUrl:
        typeof parsed.driveArchiveFolderUrl === 'string' ? parsed.driveArchiveFolderUrl : '',
      maxUploadSizeKb: parsed.maxUploadSizeKb === 500 ? 500 : 1024,
      erpConfig: { ...DEFAULT_CMS_DATA.erpConfig, ...(parsed.erpConfig || {}) },
      updatedAt: parsed.updatedAt || new Date().toISOString(),
    };
  } catch {
    return structuredClone(DEFAULT_CMS_DATA);
  }
}

function writeCmsData(data: SchoolCmsDatabase): void {
  data.updatedAt = new Date().toISOString();
  fs.writeFileSync(CMS_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

interface AuthStoreRecord {
  salt: string;
  hash: string;
  claimedAt: string;
  recoverySalt?: string;
  recoveryHash?: string;
  recoveryCreatedAt?: string;
}

function readAuthStore(): AuthStoreRecord | null {
  try {
    if (!fs.existsSync(AUTH_FILE)) return null;
    const raw = fs.readFileSync(AUTH_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as AuthStoreRecord;
    if (parsed && typeof parsed.salt === 'string' && typeof parsed.hash === 'string') {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function hashPassword(password: string): AuthStoreRecord {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash, claimedAt: new Date().toISOString() };
}

function verifyScryptPassword(password: string, record: AuthStoreRecord): boolean {
  const computed = crypto.scryptSync(password, record.salt, 64);
  const stored = Buffer.from(record.hash, 'hex');
  if (computed.length !== stored.length) return false;
  return crypto.timingSafeEqual(computed, stored);
}

function verifyEnvPasscode(input: string, envPasscode: string): boolean {
  const a = crypto.createHash('sha256').update(input).digest();
  const b = crypto.createHash('sha256').update(envPasscode).digest();
  return crypto.timingSafeEqual(a, b);
}

function signToken(role: 'admin'): string {
  const payload = Buffer.from(
    JSON.stringify({ role, exp: Date.now() + TOKEN_TTL_MS })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string): { role: string; exp: number } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payload)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      role: string;
      exp: number;
    };
    if (!decoded || typeof decoded.exp !== 'number' || Date.now() > decoded.exp) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

function isSafeImageReference(value: string): boolean {
  if (!value || typeof value !== 'string') return false;
  const trimmed = value.trim();
  if (trimmed.startsWith('/src/assets/') || trimmed.startsWith('/uploads/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function isSafeAppsScriptUrl(value: string): boolean {
  if (!value) return true;
  try {
    const parsed = new URL(value.trim());
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'script.google.com' ||
        parsed.hostname === 'script.googleusercontent.com')
    );
  } catch {
    return false;
  }
}

function isSafeHttpUrl(value: string): boolean {
  if (!value) return true;
  try {
    const parsed = new URL(value.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function isSafeDriveFolderUrl(value: string): boolean {
  if (!value) return true;
  try {
    const parsed = new URL(value.trim());
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'drive.google.com' || parsed.hostname === 'docs.google.com')
    );
  } catch {
    return false;
  }
}

function isSafeEmailAddress(value: string): boolean {
  if (!value) return true;
  const parts = value
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length === 0 || parts.length > 3) return false;
  return parts.every(
    (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 160
  );
}

function isSafeDocumentReference(value: string): boolean {
  if (!value) return true;
  const trimmed = value.trim();
  if (trimmed.startsWith('/uploads/') || trimmed.startsWith('/src/assets/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function generateRecoveryCode(): string {
  const raw = crypto.randomBytes(6).toString('hex').toUpperCase();
  return `SCA-${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`;
}

function verifyScryptSecret(secret: string, salt: string, hashHex: string): boolean {
  const computed = crypto.scryptSync(secret, salt, 64);
  const stored = Buffer.from(hashHex, 'hex');
  if (computed.length !== stored.length) return false;
  return crypto.timingSafeEqual(computed, stored);
}

function saveBase64Upload(dataUrl: string, prefix: string, maxSizeKb: 500 | 1024): string {
  const match = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) {
    throw new Error('Only PNG, JPEG, or WebP images are permitted.');
  }
  const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
  const buffer = Buffer.from(match[2], 'base64');
  const limitBytes = maxSizeKb * 1024;
  if (buffer.byteLength > limitBytes) {
    const label = maxSizeKb === 500 ? '500 KB' : '1 MB';
    throw new Error(`Image size exceeds the active admin limit (${label}).`);
  }
  const safePrefix = prefix.replace(/[^a-z0-9_-]/gi, '').slice(0, 24) || 'asset';
  const filename = `${safePrefix}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.${ext}`;
  const resolved = path.resolve(UPLOADS_DIR, filename);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    throw new Error('Invalid upload path.');
  }
  fs.writeFileSync(resolved, buffer);
  return `/uploads/${filename}`;
}

function saveBase64PdfUpload(dataUrl: string, prefix: string, maxSizeKb: 500 | 1024): string {
  const match = /^data:application\/pdf;base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) {
    throw new Error('Only PDF documents (.pdf) are permitted.');
  }
  const buffer = Buffer.from(match[1], 'base64');
  const limitBytes = maxSizeKb * 1024;
  if (buffer.byteLength > limitBytes) {
    const label = maxSizeKb === 500 ? '500 KB' : '1 MB';
    throw new Error(`PDF file size exceeds the active admin limit (${label}).`);
  }
  // Verify %PDF header magic bytes
  if (buffer.subarray(0, 4).toString('ascii') !== '%PDF') {
    throw new Error('Invalid PDF file format.');
  }
  const safePrefix = prefix.replace(/[^a-z0-9_-]/gi, '').slice(0, 24) || 'cbse_doc';
  const filename = `${safePrefix}_${Date.now()}_${crypto.randomBytes(4).toString('hex')}.pdf`;
  const resolved = path.resolve(UPLOADS_DIR, filename);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    throw new Error('Invalid upload path.');
  }
  fs.writeFileSync(resolved, buffer);
  return `/uploads/${filename}`;
}

interface AppsScriptResult {
  ok: boolean;
  status?: number;
  emailSentTo?: string;
  emailError?: string;
  message?: string;
  error?: string;
}

async function forwardToAppsScript(
  webhookUrl: string,
  eventType: string,
  payload: unknown,
  notificationEmail?: string
): Promise<AppsScriptResult> {
  if (!webhookUrl || !isSafeAppsScriptUrl(webhookUrl)) {
    return { ok: false, error: 'Google Apps Script Web App URL is not configured.' };
  }
  try {
    const res = await fetch(webhookUrl, {
      method: 'POST',
      redirect: 'follow',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        school: "Suprabhat Children's Academy",
        affiliationNo: '2133192',
        eventType,
        notificationEmail: notificationEmail || '',
        timestamp: new Date().toISOString(),
        payload,
      }),
    });
    const text = await res.text();
    const trimmed = text.trim();
    if (trimmed.startsWith('<')) {
      return {
        ok: false,
        status: res.status,
        error:
          'Google returned a login/HTML page instead of JSON. In Apps Script Deploy settings, set "Who has access" to "Anyone" and create a New Version.',
      };
    }
    try {
      const parsed = JSON.parse(trimmed) as {
        ok?: boolean;
        emailSentTo?: string;
        emailError?: string;
        message?: string;
      };
      return {
        ok: Boolean(res.ok && parsed.ok !== false),
        status: res.status,
        emailSentTo: parsed.emailSentTo,
        emailError: parsed.emailError,
        message: parsed.message,
      };
    } catch {
      return {
        ok: res.ok,
        status: res.status,
        message: trimmed.slice(0, 200),
      };
    }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Network error calling Google Apps Script.',
    };
  }
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = header.slice(7).trim();
  const decoded = verifyToken(token);
  if (!decoded || decoded.role !== 'admin') {
    res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    return;
  }
  next();
}

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '12mb' }));
app.use('/uploads', express.static(UPLOADS_DIR));

// Auth status check
app.get('/api/auth/status', (req: Request, res: Response) => {
  const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
  const authRecord = readAuthStore();
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  const sessionValid = token ? verifyToken(token) !== null : false;

  res.json({
    hasConfiguredEnvPasscode: envPasscode.length > 0,
    hasClaimedPassword: authRecord !== null,
    hasRecoveryCode: Boolean(authRecord?.recoveryHash),
    requiresFirstRunSetup: envPasscode.length === 0 && authRecord === null,
    authenticated: sessionValid,
  });
});

// First-run admin password setup (atomic claim, locked once configured)
app.post('/api/auth/claim', (req: Request, res: Response) => {
  const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
  if (envPasscode.length > 0) {
    res.status(403).json({ error: 'Admin passcode is already managed via environment settings.' });
    return;
  }
  if (readAuthStore() !== null) {
    res.status(403).json({ error: 'Admin password has already been claimed.' });
    return;
  }
  const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
  if (password.length < 6) {
    res.status(400).json({ error: 'Password must be at least 6 characters.' });
    return;
  }

  const record = hashPassword(password);
  fs.writeFileSync(AUTH_FILE, JSON.stringify(record, null, 2), { encoding: 'utf-8', flag: 'wx' });
  const token = signToken('admin');
  res.json({ token, role: 'admin' });
});

// Admin Login
app.post('/api/auth/login', (req: Request, res: Response) => {
  const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
  if (!password) {
    res.status(400).json({ error: 'Please enter the admin password.' });
    return;
  }

  const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
  if (envPasscode.length > 0) {
    if (!verifyEnvPasscode(password, envPasscode)) {
      res.status(401).json({ error: 'Incorrect admin passcode.' });
      return;
    }
    res.json({ token: signToken('admin'), role: 'admin' });
    return;
  }

  const authRecord = readAuthStore();
  if (!authRecord) {
    res.status(400).json({ error: 'Admin password is not set yet. Complete first-run setup.' });
    return;
  }

  if (!verifyScryptPassword(password, authRecord)) {
    res.status(401).json({ error: 'Incorrect admin password.' });
    return;
  }

  res.json({ token: signToken('admin'), role: 'admin' });
});

// Admin: Change password while signed in
app.post('/api/auth/change-password', requireAdmin, (req: Request, res: Response) => {
  const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
  if (envPasscode.length > 0) {
    res.status(403).json({
      error: 'Admin passcode is managed via ADMIN_PASSCODE in server environment secrets.',
    });
    return;
  }
  const currentPassword =
    typeof req.body?.currentPassword === 'string' ? req.body.currentPassword.trim() : '';
  const newPassword =
    typeof req.body?.newPassword === 'string' ? req.body.newPassword.trim() : '';

  if (!currentPassword || newPassword.length < 6) {
    res.status(400).json({ error: 'Enter current password and a new password (min 6 characters).' });
    return;
  }
  const authRecord = readAuthStore();
  if (!authRecord || !verifyScryptPassword(currentPassword, authRecord)) {
    res.status(401).json({ error: 'Current admin password is incorrect.' });
    return;
  }

  const nextHash = hashPassword(newPassword);
  const updated: AuthStoreRecord = {
    ...authRecord,
    salt: nextHash.salt,
    hash: nextHash.hash,
    claimedAt: nextHash.claimedAt,
  };
  fs.writeFileSync(AUTH_FILE, JSON.stringify(updated, null, 2), 'utf-8');
  res.json({ ok: true });
});

// Admin: Generate a one-time recovery code (stored hashed; returned once)
app.post('/api/auth/recovery-code', requireAdmin, (_req: Request, res: Response) => {
  const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
  if (envPasscode.length > 0) {
    res.status(403).json({
      error: 'Recovery codes are disabled while ADMIN_PASSCODE environment secret is active.',
    });
    return;
  }
  const authRecord = readAuthStore();
  if (!authRecord) {
    res.status(400).json({ error: 'Admin password has not been set up yet.' });
    return;
  }
  const code = generateRecoveryCode();
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(code, salt, 64).toString('hex');
  const updated: AuthStoreRecord = {
    ...authRecord,
    recoverySalt: salt,
    recoveryHash: hash,
    recoveryCreatedAt: new Date().toISOString(),
  };
  fs.writeFileSync(AUTH_FILE, JSON.stringify(updated, null, 2), 'utf-8');
  res.json({ recoveryCode: code, createdAt: updated.recoveryCreatedAt });
});

// Public: Reset forgotten password using the single-use recovery code
app.post('/api/auth/reset-password', (req: Request, res: Response) => {
  const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
  if (envPasscode.length > 0) {
    res.status(403).json({
      error: 'Admin passcode is managed via ADMIN_PASSCODE environment secret.',
    });
    return;
  }
  const recoveryCode =
    typeof req.body?.recoveryCode === 'string'
      ? req.body.recoveryCode.trim().toUpperCase()
      : '';
  const newPassword =
    typeof req.body?.newPassword === 'string' ? req.body.newPassword.trim() : '';

  if (!recoveryCode || newPassword.length < 6) {
    res.status(400).json({
      error: 'Enter your recovery code and a new password (at least 6 characters).',
    });
    return;
  }
  const authRecord = readAuthStore();
  if (!authRecord?.recoverySalt || !authRecord?.recoveryHash) {
    res.status(400).json({
      error: 'No recovery code has been generated yet. Contact your server administrator.',
    });
    return;
  }
  if (!verifyScryptSecret(recoveryCode, authRecord.recoverySalt, authRecord.recoveryHash)) {
    res.status(401).json({ error: 'Invalid recovery code.' });
    return;
  }

  const nextHash = hashPassword(newPassword);
  const updated: AuthStoreRecord = {
    salt: nextHash.salt,
    hash: nextHash.hash,
    claimedAt: nextHash.claimedAt,
  };
  fs.writeFileSync(AUTH_FILE, JSON.stringify(updated, null, 2), 'utf-8');
  res.json({ ok: true, token: signToken('admin'), role: 'admin' });
});

// Public site data (branding, gallery, disclosure, public ERP status)
app.get('/api/site-data', (_req: Request, res: Response) => {
  const cms = readCmsData();
  res.json({
    branding: cms.branding,
    gallery: cms.gallery,
    disclosure: cms.disclosure,
    erpConfig: cms.erpConfig,
    maxUploadSizeKb: cms.maxUploadSizeKb,
    tcCount: cms.transferCertificates.length,
    updatedAt: cms.updatedAt,
  });
});

// Public Transfer Certificate Search
app.get('/api/tc/search', (req: Request, res: Response) => {
  const query = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
  const issueDate =
    typeof req.query.issueDate === 'string' ? req.query.issueDate.trim() : '';

  if (!query) {
    res.status(400).json({ error: 'Please enter an Admission No. or Student Name.' });
    return;
  }

  const cms = readCmsData();
  const matches = cms.transferCertificates.filter((tc) => {
    const admMatch = tc.admissionNo.toLowerCase() === query;
    const tcMatch = tc.tcNo.toLowerCase() === query;
    const nameMatch = tc.studentName.toLowerCase().includes(query);
    const dateMatch = issueDate ? tc.issueDate === issueDate : true;
    return (admMatch || tcMatch || nameMatch) && dateMatch;
  });

  res.json({ records: matches });
});

// Public Admission Inquiry submission
app.post('/api/inquiries', async (req: Request, res: Response) => {
  const studentName =
    typeof req.body?.studentName === 'string' ? req.body.studentName.trim() : '';
  const applyingClass =
    typeof req.body?.applyingClass === 'string' ? req.body.applyingClass.trim() : 'Nursery';
  const parentMobile =
    typeof req.body?.parentMobile === 'string'
      ? req.body.parentMobile.replace(/\D/g, '')
      : '';

  if (studentName.length < 2) {
    res.status(400).json({ error: "Please enter the student's full name." });
    return;
  }
  if (!/^[6-9]\d{9}$/.test(parentMobile)) {
    res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number.' });
    return;
  }

  const suffix = Math.floor(1000 + Math.random() * 9000);
  const referenceId = `SCA-2027-${suffix}`;
  const record: AdmissionInquiryRecord = {
    id: crypto.randomUUID(),
    referenceId,
    studentName,
    parentName:
      typeof req.body?.parentName === 'string' ? req.body.parentName.trim().slice(0, 120) : '',
    applyingClass,
    parentMobile,
    villageTown:
      typeof req.body?.villageTown === 'string' ? req.body.villageTown.trim().slice(0, 120) : '',
    inquiryType:
      typeof req.body?.inquiryType === 'string'
        ? req.body.inquiryType.trim().slice(0, 120)
        : 'Admission Inquiry',
    source:
      typeof req.body?.source === 'string' ? req.body.source.trim().slice(0, 60) : 'website',
    submittedAt: new Date().toISOString(),
  };

  const cms = readCmsData();
  cms.inquiries.unshift(record);
  writeCmsData(cms);

  await forwardToAppsScript(
    cms.googleAppsScriptUrl,
    'ADMISSION_INQUIRY',
    record,
    cms.notificationEmail
  );

  res.json({ ok: true, referenceId });
});

// Admin: full CMS state
app.get('/api/admin/cms', requireAdmin, (_req: Request, res: Response) => {
  const cms = readCmsData();
  res.json(cms);
});

async function tryUploadToGoogleDrive(
  cms: SchoolCmsDatabase,
  opts: { dataUrl: string; prefix: string; isPdf: boolean; category: string }
): Promise<{ url: string; viewUrl?: string; fileId?: string } | { warning: string } | null> {
  if (!cms.googleAppsScriptUrl || !isSafeAppsScriptUrl(cms.googleAppsScriptUrl)) {
    return null;
  }
  const regex = opts.isPdf
    ? /^data:(application\/pdf);base64,([A-Za-z0-9+/=]+)$/
    : /^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=]+)$/;
  const match = regex.exec(opts.dataUrl);
  if (!match) return null;

  const mimeType = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
  const base64 = match[2];
  const ext = opts.isPdf
    ? 'pdf'
    : mimeType === 'image/png'
    ? 'png'
    : mimeType === 'image/webp'
    ? 'webp'
    : 'jpg';
  const safePrefix = opts.prefix.replace(/[^a-z0-9_-]/gi, '').slice(0, 28) || 'sca_file';
  const fileName = `${safePrefix}_${Date.now()}.${ext}`;

  try {
    const res = await fetch(cms.googleAppsScriptUrl, {
      method: 'POST',
      redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({
        school: "Suprabhat Children's Academy",
        affiliationNo: '2133192',
        eventType: 'UPLOAD_DRIVE_FILE',
        driveArchiveFolderUrl: cms.driveArchiveFolderUrl || '',
        payload: {
          fileName,
          mimeType,
          base64,
          category: opts.category,
        },
      }),
    });
    const text = (await res.text()).trim();
    if (text.startsWith('<')) {
      return {
        warning:
          'Google Drive bridge returned HTML instead of JSON. Deploy latest Code.gs as Web App (Anyone, New Version).',
      };
    }
    const parsed = JSON.parse(text) as {
      ok?: boolean;
      url?: string;
      viewUrl?: string;
      fileId?: string;
      error?: string;
    };
    if (parsed.ok && parsed.url) {
      return { url: parsed.url, viewUrl: parsed.viewUrl, fileId: parsed.fileId };
    }
    return {
      warning:
        parsed.error ||
        'Saved locally because Apps Script does not have the latest Google Drive upload code yet.',
    };
  } catch (err) {
    return {
      warning:
        err instanceof Error
          ? `Google Drive upload skipped (${err.message}); saved locally.`
          : 'Google Drive upload unavailable; saved locally.',
    };
  }
}

// Admin: upload photo binary (uploads to Google Drive folder when Apps Script is connected; enforces 500 KB / 1 MB limit)
app.post('/api/admin/upload', requireAdmin, async (req: Request, res: Response) => {
  try {
    const cms = readCmsData();
    const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
    const prefix = typeof req.body?.prefix === 'string' ? req.body.prefix : 'school';
    const category = typeof req.body?.category === 'string' ? req.body.category : 'gallery';

    // Validate size & mime before sending to Google Drive
    const match = /^data:image\/(png|jpeg|jpg|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) {
      throw new Error('Only PNG, JPEG, or WebP images are permitted.');
    }
    const bytes = Buffer.from(match[2], 'base64').byteLength;
    if (bytes > cms.maxUploadSizeKb * 1024) {
      const label = cms.maxUploadSizeKb === 500 ? '500 KB' : '1 MB';
      throw new Error(`Image size exceeds the active admin limit (${label}).`);
    }

    const driveRes = await tryUploadToGoogleDrive(cms, {
      dataUrl,
      prefix,
      isPdf: false,
      category,
    });
    if (driveRes && 'url' in driveRes) {
      res.json({
        url: driveRes.url,
        viewUrl: driveRes.viewUrl,
        fileId: driveRes.fileId,
        storage: 'google_drive',
        maxUploadSizeKb: cms.maxUploadSizeKb,
      });
      return;
    }

    const url = saveBase64Upload(dataUrl, prefix, cms.maxUploadSizeKb);
    res.json({
      url,
      storage: 'local',
      warning: driveRes && 'warning' in driveRes ? driveRes.warning : undefined,
      maxUploadSizeKb: cms.maxUploadSizeKb,
    });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'Upload failed.' });
  }
});

// Admin: upload official PDF document (uploads to Google Drive folder when Apps Script is connected; enforces 500 KB / 1 MB limit)
app.post('/api/admin/upload-pdf', requireAdmin, async (req: Request, res: Response) => {
  try {
    const cms = readCmsData();
    const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
    const prefix = typeof req.body?.prefix === 'string' ? req.body.prefix : 'cbse_doc';
    const category = typeof req.body?.category === 'string' ? req.body.category : 'disclosure_pdf';

    const match = /^data:application\/pdf;base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
    if (!match) {
      throw new Error('Only PDF documents (.pdf) are permitted.');
    }
    const buf = Buffer.from(match[1], 'base64');
    if (buf.byteLength > cms.maxUploadSizeKb * 1024) {
      const label = cms.maxUploadSizeKb === 500 ? '500 KB' : '1 MB';
      throw new Error(`PDF file size exceeds the active admin limit (${label}).`);
    }
    if (buf.subarray(0, 4).toString('ascii') !== '%PDF') {
      throw new Error('Invalid PDF file format.');
    }

    const driveRes = await tryUploadToGoogleDrive(cms, {
      dataUrl,
      prefix,
      isPdf: true,
      category,
    });
    if (driveRes && 'url' in driveRes) {
      res.json({
        url: driveRes.url,
        viewUrl: driveRes.viewUrl,
        fileId: driveRes.fileId,
        storage: 'google_drive',
        maxUploadSizeKb: cms.maxUploadSizeKb,
      });
      return;
    }

    const url = saveBase64PdfUpload(dataUrl, prefix, cms.maxUploadSizeKb);
    res.json({
      url,
      storage: 'local',
      warning: driveRes && 'warning' in driveRes ? driveRes.warning : undefined,
      maxUploadSizeKb: cms.maxUploadSizeKb,
    });
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : 'PDF upload failed.' });
  }
});

// Admin: update max upload file size limit (500 KB or 1 MB)
app.put('/api/admin/settings', requireAdmin, (req: Request, res: Response) => {
  const raw = Number(req.body?.maxUploadSizeKb);
  if (raw !== 500 && raw !== 1024) {
    res.status(400).json({ error: 'Upload limit must be either 500 KB or 1 MB (1024 KB).' });
    return;
  }
  const cms = readCmsData();
  cms.maxUploadSizeKb = raw;
  writeCmsData(cms);
  res.json({ maxUploadSizeKb: cms.maxUploadSizeKb });
});

// Admin: Update CBSE Mandatory Public Disclosure (Sections A, B, C, D, E)
app.put('/api/admin/disclosure', requireAdmin, async (req: Request, res: Response) => {
  const incoming = req.body as Partial<MandatoryDisclosureRecord> | undefined;
  if (!incoming || typeof incoming !== 'object') {
    res.status(400).json({ error: 'Invalid disclosure payload.' });
    return;
  }

  const cms = readCmsData();
  const prev = cms.disclosure;

  const sanitizePdfRef = (url?: string): string => {
    if (!url || typeof url !== 'string') return '';
    const trimmed = url.trim();
    if (trimmed.startsWith('/uploads/')) return trimmed;
    return isSafeHttpUrl(trimmed) ? trimmed : '';
  };

  const nextDisclosure: MandatoryDisclosureRecord = {
    general: Array.isArray(incoming.general)
      ? incoming.general.map((r, idx) => ({
          slNo: idx + 1,
          info: String(r.info || '').trim().slice(0, 140),
          details: String(r.details || '').trim().slice(0, 300),
        }))
      : prev.general,
    documents: Array.isArray(incoming.documents)
      ? incoming.documents.map((d, idx) => ({
          slNo: idx + 1,
          title: String(d.title || '').trim().slice(0, 220),
          authority: String(d.authority || '').trim().slice(0, 180),
          referenceNo: String(d.referenceNo || '').trim().slice(0, 100),
          validUntil: String(d.validUntil || '').trim().slice(0, 80),
          status: String(d.status || 'Verified Record').trim().slice(0, 50),
          summary: String(d.summary || '').trim().slice(0, 400),
          fileUrl: sanitizePdfRef(d.fileUrl),
        }))
      : prev.documents,
    feeStructure: Array.isArray(incoming.feeStructure)
      ? incoming.feeStructure.map((f) => ({
          wing: String(f.wing || '').trim().slice(0, 120),
          admissionFee: String(f.admissionFee || '').trim().slice(0, 40),
          monthlyTuition: String(f.monthlyTuition || '').trim().slice(0, 40),
          annualCharges: String(f.annualCharges || '').trim().slice(0, 40),
        }))
      : prev.feeStructure,
    boardResults: Array.isArray(incoming.boardResults)
      ? incoming.boardResults.map((b) => ({
          year: String(b.year || '').trim().slice(0, 24),
          appeared: Number(b.appeared) || 0,
          passed: Number(b.passed) || 0,
          passPct: String(b.passPct || '').trim().slice(0, 16),
          highestPct: String(b.highestPct || '').trim().slice(0, 16),
          distinctions: Number(b.distinctions) || 0,
        }))
      : prev.boardResults,
    academicCalendar: Array.isArray(incoming.academicCalendar)
      ? incoming.academicCalendar.map((c) => ({
          period: String(c.period || '').trim().slice(0, 80),
          milestone: String(c.milestone || '').trim().slice(0, 200),
        }))
      : prev.academicCalendar,
    smcMembers: Array.isArray(incoming.smcMembers)
      ? incoming.smcMembers.map((m) => ({
          name: String(m.name || '').trim().slice(0, 100),
          role: String(m.role || '').trim().slice(0, 140),
        }))
      : prev.smcMembers,
    ptaMembers: Array.isArray(incoming.ptaMembers)
      ? incoming.ptaMembers.map((m) => ({
          name: String(m.name || '').trim().slice(0, 100),
          role: String(m.role || '').trim().slice(0, 140),
        }))
      : prev.ptaMembers,
    staff: Array.isArray(incoming.staff)
      ? incoming.staff.map((s, idx) => ({
          slNo: idx + 1,
          information: String(s.information || '').trim().slice(0, 160),
          details: String(s.details || '').trim().slice(0, 240),
        }))
      : prev.staff,
    infrastructure: Array.isArray(incoming.infrastructure)
      ? incoming.infrastructure.map((inf, idx) => ({
          slNo: idx + 1,
          information: String(inf.information || '').trim().slice(0, 180),
          details: String(inf.details || '').trim().slice(0, 280),
        }))
      : prev.infrastructure,
    inspectionVideoUrl:
      typeof incoming.inspectionVideoUrl === 'string' &&
      isSafeHttpUrl(incoming.inspectionVideoUrl)
        ? incoming.inspectionVideoUrl.trim()
        : prev.inspectionVideoUrl,
  };

  cms.disclosure = nextDisclosure;
  writeCmsData(cms);
  await forwardToAppsScript(cms.googleAppsScriptUrl, 'DISCLOSURE_UPDATED', cms.disclosure);
  res.json({ disclosure: cms.disclosure });
});

// Admin: Update branding (Logo, Manager Photo, Principal Photo, Hero Campus Photo)
app.put('/api/admin/branding', requireAdmin, async (req: Request, res: Response) => {
  const cms = readCmsData();
  const body = req.body || {};

  const fields: (keyof SchoolBrandingRecord)[] = [
    'logoUrl',
    'heroCampusUrl',
    'managerPhotoUrl',
    'principalPhotoUrl',
  ];

  for (const field of fields) {
    if (typeof body[field] === 'string' && body[field].trim()) {
      const val = body[field].trim();
      if (!isSafeImageReference(val)) {
        res.status(400).json({ error: `Invalid image URL for ${field}.` });
        return;
      }
      cms.branding[field] = val;
    }
  }

  if (typeof body.managerName === 'string' && body.managerName.trim()) {
    cms.branding.managerName = body.managerName.trim().slice(0, 100);
  }
  if (typeof body.principalName === 'string' && body.principalName.trim()) {
    cms.branding.principalName = body.principalName.trim().slice(0, 100);
  }
  if (typeof body.admissionSession === 'string' && body.admissionSession.trim()) {
    cms.branding.admissionSession = body.admissionSession.trim().slice(0, 30);
  }
  const socialFields: (
    | 'facebookUrl'
    | 'instagramUrl'
    | 'youtubeUrl'
    | 'xUrl'
    | 'whatsappChannelUrl'
  )[] = ['facebookUrl', 'instagramUrl', 'youtubeUrl', 'xUrl', 'whatsappChannelUrl'];
  for (const field of socialFields) {
    if (typeof body[field] === 'string') {
      const val = body[field].trim();
      if (val && !isSafeHttpUrl(val)) {
        res.status(400).json({ error: `Invalid link URL for ${field}. Use https://...` });
        return;
      }
      cms.branding[field] = val.slice(0, 500);
    }
  }
  if (typeof body.contactPhone === 'string') {
    const cleaned = body.contactPhone.trim().slice(0, 30);
    if (cleaned && !/^[+\d\s()-]{7,30}$/.test(cleaned)) {
      res.status(400).json({ error: 'Invalid contact phone number format.' });
      return;
    }
    cms.branding.contactPhone = cleaned;
  }
  if (typeof body.whatsappNumber === 'string') {
    const digits = body.whatsappNumber.replace(/\D/g, '').slice(0, 15);
    if (body.whatsappNumber.trim() && (digits.length < 10 || digits.length > 15)) {
      res.status(400).json({ error: 'WhatsApp number must contain 10 to 15 digits.' });
      return;
    }
    cms.branding.whatsappNumber = digits;
  }

  writeCmsData(cms);
  await forwardToAppsScript(cms.googleAppsScriptUrl, 'BRANDING_UPDATED', cms.branding);
  res.json({ branding: cms.branding });
});

// Admin: Add Gallery Event / Album (supports multi-photo events)
app.post('/api/admin/gallery', requireAdmin, async (req: Request, res: Response) => {
  const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
  const caption = typeof req.body?.caption === 'string' ? req.body.caption.trim() : '';
  const category = req.body?.category;
  const rawImage = typeof req.body?.image === 'string' ? req.body.image.trim() : '';
  const rawDate = typeof req.body?.date === 'string' ? req.body.date.trim().slice(0, 20) : '';
  const rawPhotos = Array.isArray(req.body?.photos) ? req.body.photos : [];

  const sanitizedPhotos: GalleryPhotoRecord[] = [];
  for (const p of rawPhotos.slice(0, 30)) {
    const url = typeof p?.url === 'string' ? p.url.trim() : '';
    const pCap = typeof p?.caption === 'string' ? p.caption.trim().slice(0, 200) : '';
    if (isSafeImageReference(url)) {
      sanitizedPhotos.push({ url, ...(pCap ? { caption: pCap } : {}) });
    }
  }

  const coverImage = isSafeImageReference(rawImage)
    ? rawImage
    : sanitizedPhotos[0]?.url || '';

  const allowedCategories = ['Campus', 'Academics', 'Labs', 'Sports', 'Events'];
  if (!title || !allowedCategories.includes(category) || !coverImage) {
    res.status(400).json({ error: 'Please provide a valid title, category, and cover photo.' });
    return;
  }

  const finalPhotos =
    sanitizedPhotos.length > 0
      ? sanitizedPhotos
      : [{ url: coverImage, caption: caption.slice(0, 200) || undefined }];

  const item: GalleryItemRecord = {
    id: `gal-${Date.now()}`,
    title: title.slice(0, 120),
    category,
    caption: caption.slice(0, 240) || "Suprabhat Children's Academy campus highlight.",
    image: coverImage,
    date: rawDate || new Date().toISOString().slice(0, 10),
    photos: finalPhotos,
  };

  const cms = readCmsData();
  cms.gallery.unshift(item);
  writeCmsData(cms);

  await forwardToAppsScript(cms.googleAppsScriptUrl, 'GALLERY_ADDED', item);
  res.json({ item, gallery: cms.gallery });
});

// Admin: Add another photo into an existing Event / Album
app.post('/api/admin/gallery/:id/photos', requireAdmin, async (req: Request, res: Response) => {
  const url = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
  const photoCaption = typeof req.body?.caption === 'string' ? req.body.caption.trim().slice(0, 200) : '';
  if (!isSafeImageReference(url)) {
    res.status(400).json({ error: 'Please provide a valid uploaded photo or HTTPS image URL.' });
    return;
  }

  const cms = readCmsData();
  const idx = cms.gallery.findIndex((g) => g.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Gallery event not found.' });
    return;
  }

  const target = cms.gallery[idx];
  const existingPhotos =
    Array.isArray(target.photos) && target.photos.length > 0
      ? [...target.photos]
      : [{ url: target.image, caption: target.caption }];
  if (existingPhotos.length >= 30) {
    res.status(400).json({ error: 'Maximum 30 photos per event album reached.' });
    return;
  }
  existingPhotos.push({ url, ...(photoCaption ? { caption: photoCaption } : {}) });
  cms.gallery[idx] = { ...target, photos: existingPhotos };
  writeCmsData(cms);

  res.json({ item: cms.gallery[idx], gallery: cms.gallery });
});

// Admin: Remove one photo from an Event Album
app.delete('/api/admin/gallery/:id/photos/:photoIndex', requireAdmin, (req: Request, res: Response) => {
  const pIndex = Number(req.params.photoIndex);
  const cms = readCmsData();
  const idx = cms.gallery.findIndex((g) => g.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Gallery event not found.' });
    return;
  }
  const target = cms.gallery[idx];
  const existingPhotos = Array.isArray(target.photos) ? [...target.photos] : [];
  if (!Number.isInteger(pIndex) || pIndex < 0 || pIndex >= existingPhotos.length || existingPhotos.length <= 1) {
    res.status(400).json({ error: 'An event album must keep at least 1 photo.' });
    return;
  }
  existingPhotos.splice(pIndex, 1);
  cms.gallery[idx] = {
    ...target,
    image: existingPhotos[0].url,
    photos: existingPhotos,
  };
  writeCmsData(cms);
  res.json({ item: cms.gallery[idx], gallery: cms.gallery });
});

// Admin: Delete Gallery item
app.delete('/api/admin/gallery/:id', requireAdmin, (req: Request, res: Response) => {
  const cms = readCmsData();
  cms.gallery = cms.gallery.filter((g) => g.id !== req.params.id);
  writeCmsData(cms);
  res.json({ gallery: cms.gallery });
});

// Admin: Add or Update Transfer Certificate (TC)
app.post('/api/admin/tc', requireAdmin, async (req: Request, res: Response) => {
  const admissionNo =
    typeof req.body?.admissionNo === 'string' ? req.body.admissionNo.trim() : '';
  const tcNo = typeof req.body?.tcNo === 'string' ? req.body.tcNo.trim() : '';
  const studentName =
    typeof req.body?.studentName === 'string' ? req.body.studentName.trim() : '';
  const fatherName =
    typeof req.body?.fatherName === 'string' ? req.body.fatherName.trim() : '';
  const motherName =
    typeof req.body?.motherName === 'string' ? req.body.motherName.trim() : '';
  const dob = typeof req.body?.dob === 'string' ? req.body.dob.trim() : '';
  const classLeft =
    typeof req.body?.classLeft === 'string' ? req.body.classLeft.trim() : '';
  const issueDate =
    typeof req.body?.issueDate === 'string' ? req.body.issueDate.trim() : '';
  const session =
    typeof req.body?.session === 'string' ? req.body.session.trim() : '2026-27';
  const status = req.body?.status === 'Cancelled' ? 'Cancelled' : 'Verified';
  const remarks =
    typeof req.body?.remarks === 'string' ? req.body.remarks.trim().slice(0, 200) : '';
  const scannedFileUrl =
    typeof req.body?.scannedFileUrl === 'string' ? req.body.scannedFileUrl.trim() : '';

  if (!isSafeDocumentReference(scannedFileUrl)) {
    res.status(400).json({ error: 'Invalid scanned TC file URL.' });
    return;
  }

  if (!admissionNo || !tcNo || !studentName || !classLeft || !issueDate) {
    res
      .status(400)
      .json({ error: 'Admission No., TC No., Student Name, Class Left, and Issue Date are required.' });
    return;
  }

  const cms = readCmsData();
  const existingIdx = cms.transferCertificates.findIndex(
    (t) =>
      t.id === req.body?.id ||
      t.admissionNo.toLowerCase() === admissionNo.toLowerCase()
  );

  const tcRecord: TransferCertificateRecord = {
    id: existingIdx >= 0 ? cms.transferCertificates[existingIdx].id : `tc-${Date.now()}`,
    admissionNo,
    tcNo,
    studentName,
    fatherName,
    motherName,
    dob,
    classLeft,
    issueDate,
    session,
    status,
    remarks,
    scannedFileUrl: scannedFileUrl || undefined,
  };

  if (existingIdx >= 0) {
    cms.transferCertificates[existingIdx] = tcRecord;
  } else {
    cms.transferCertificates.unshift(tcRecord);
  }
  writeCmsData(cms);

  await forwardToAppsScript(
    cms.googleAppsScriptUrl,
    'TC_UPSERT',
    tcRecord,
    cms.notificationEmail
  );
  res.json({ tc: tcRecord, transferCertificates: cms.transferCertificates });
});

// Admin: Delete TC record
app.delete('/api/admin/tc/:id', requireAdmin, (req: Request, res: Response) => {
  const cms = readCmsData();
  cms.transferCertificates = cms.transferCertificates.filter((t) => t.id !== req.params.id);
  writeCmsData(cms);
  res.json({ transferCertificates: cms.transferCertificates });
});

// Admin: Delete Admission Inquiry record
app.delete('/api/admin/inquiries/:id', requireAdmin, (req: Request, res: Response) => {
  const cms = readCmsData();
  cms.inquiries = cms.inquiries.filter((inq) => inq.id !== req.params.id);
  writeCmsData(cms);
  res.json({ inquiries: cms.inquiries });
});

// Admin: Update Google Drive / Apps Script Sync, Notification Email & ERP Portal Settings
app.put('/api/admin/integrations', requireAdmin, (req: Request, res: Response) => {
  const cms = readCmsData();
  const appsUrl =
    typeof req.body?.googleAppsScriptUrl === 'string'
      ? req.body.googleAppsScriptUrl.trim()
      : '';

  if (!isSafeAppsScriptUrl(appsUrl)) {
    res.status(400).json({
      error:
        'Google Apps Script URL must start with https://script.google.com/ or https://script.googleusercontent.com/.',
    });
    return;
  }

  const notificationEmail =
    typeof req.body?.notificationEmail === 'string'
      ? req.body.notificationEmail.trim()
      : '';
  if (!isSafeEmailAddress(notificationEmail)) {
    res.status(400).json({ error: 'Please enter a valid notification email address.' });
    return;
  }

  const driveArchiveFolderUrl =
    typeof req.body?.driveArchiveFolderUrl === 'string'
      ? req.body.driveArchiveFolderUrl.trim()
      : '';
  if (!isSafeDriveFolderUrl(driveArchiveFolderUrl)) {
    res.status(400).json({
      error: 'Google Drive archive folder URL must start with https://drive.google.com/ or https://docs.google.com/.',
    });
    return;
  }

  const erpUrl =
    typeof req.body?.erpConfig?.erpUrl === 'string' ? req.body.erpConfig.erpUrl.trim() : '';
  if (!isSafeHttpUrl(erpUrl)) {
    res.status(400).json({ error: 'ERP URL must use http:// or https://.' });
    return;
  }

  cms.googleAppsScriptUrl = appsUrl;
  cms.notificationEmail = notificationEmail || DEFAULT_CMS_DATA.notificationEmail;
  cms.driveArchiveFolderUrl = driveArchiveFolderUrl;
  if (req.body?.maxUploadSizeKb !== undefined) {
    const parsedLimit = Number(req.body.maxUploadSizeKb);
    if (parsedLimit !== 500 && parsedLimit !== 1024) {
      res.status(400).json({ error: 'Upload limit must be 500 KB or 1 MB.' });
      return;
    }
    cms.maxUploadSizeKb = parsedLimit;
  }
  cms.erpConfig = {
    enabled: Boolean(req.body?.erpConfig?.enabled && erpUrl),
    erpUrl,
    providerLabel:
      typeof req.body?.erpConfig?.providerLabel === 'string' &&
      req.body.erpConfig.providerLabel.trim()
        ? req.body.erpConfig.providerLabel.trim().slice(0, 80)
        : 'SCA Jaunpur School ERP',
    notes:
      typeof req.body?.erpConfig?.notes === 'string'
        ? req.body.erpConfig.notes.trim().slice(0, 240)
        : '',
  };

  writeCmsData(cms);
  res.json({
    googleAppsScriptUrl: cms.googleAppsScriptUrl,
    notificationEmail: cms.notificationEmail,
    driveArchiveFolderUrl: cms.driveArchiveFolderUrl,
    maxUploadSizeKb: cms.maxUploadSizeKb,
    erpConfig: cms.erpConfig,
  });
});

// Admin: Test Google Apps Script Sheet & Gmail Email Alert end-to-end
app.post('/api/admin/test-apps-script', requireAdmin, async (req: Request, res: Response) => {
  const cms = readCmsData();
  const webhookUrl =
    typeof req.body?.googleAppsScriptUrl === 'string' && req.body.googleAppsScriptUrl.trim()
      ? req.body.googleAppsScriptUrl.trim()
      : cms.googleAppsScriptUrl;
  const targetEmail =
    typeof req.body?.notificationEmail === 'string' && req.body.notificationEmail.trim()
      ? req.body.notificationEmail.trim()
      : cms.notificationEmail;

  if (!webhookUrl || !isSafeAppsScriptUrl(webhookUrl)) {
    res.status(400).json({ error: 'Enter a valid Google Apps Script Web App (/exec) URL first.' });
    return;
  }
  if (!isSafeEmailAddress(targetEmail)) {
    res.status(400).json({ error: 'Please enter valid notification email address(es).' });
    return;
  }

  const result = await forwardToAppsScript(
    webhookUrl,
    'TEST_SYNC',
    {
      referenceId: 'SCA-TEST-' + new Date().toISOString().slice(11, 19).replace(/:/g, ''),
      studentName: 'Test Student (Admin Check)',
      parentName: 'Test Parent',
      applyingClass: 'Nursery',
      parentMobile: '9839456597',
      villageTown: 'Nayansand, Jaunpur',
      inquiryType: 'Admin Panel Live Test',
      source: 'admin_test_button',
    },
    targetEmail
  );

  if (!result.ok) {
    res.status(400).json({ error: result.error || 'Apps Script test failed.', result });
    return;
  }
  res.json(result);
});

// Admin: Import full JSON backup from Google Drive
app.post('/api/admin/import', requireAdmin, (req: Request, res: Response) => {
  const incoming = req.body?.data as Partial<SchoolCmsDatabase> | undefined;
  if (!incoming || typeof incoming !== 'object') {
    res.status(400).json({ error: 'Invalid backup JSON payload.' });
    return;
  }

  const current = readCmsData();
  const merged: SchoolCmsDatabase = {
    branding: { ...current.branding, ...(incoming.branding || {}) },
    gallery: Array.isArray(incoming.gallery) ? incoming.gallery : current.gallery,
    transferCertificates: Array.isArray(incoming.transferCertificates)
      ? incoming.transferCertificates
      : current.transferCertificates,
    disclosure: incoming.disclosure
      ? { ...current.disclosure, ...incoming.disclosure }
      : current.disclosure,
    inquiries: Array.isArray(incoming.inquiries) ? incoming.inquiries : current.inquiries,
    googleAppsScriptUrl:
      typeof incoming.googleAppsScriptUrl === 'string' &&
      isSafeAppsScriptUrl(incoming.googleAppsScriptUrl)
        ? incoming.googleAppsScriptUrl
        : current.googleAppsScriptUrl,
    notificationEmail:
      typeof incoming.notificationEmail === 'string' &&
      isSafeEmailAddress(incoming.notificationEmail)
        ? incoming.notificationEmail.trim()
        : current.notificationEmail,
    driveArchiveFolderUrl:
      typeof incoming.driveArchiveFolderUrl === 'string' &&
      isSafeDriveFolderUrl(incoming.driveArchiveFolderUrl)
        ? incoming.driveArchiveFolderUrl.trim()
        : current.driveArchiveFolderUrl,
    maxUploadSizeKb:
      incoming.maxUploadSizeKb === 500 || incoming.maxUploadSizeKb === 1024
        ? incoming.maxUploadSizeKb
        : current.maxUploadSizeKb,
    erpConfig: { ...current.erpConfig, ...(incoming.erpConfig || {}) },
    updatedAt: new Date().toISOString(),
  };

  writeCmsData(merged);
  res.json(merged);
});

async function startServer() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const seoHeadByPath: Record<string, { title: string; description: string }> = {
      '/about-school': {
        title: "About Suprabhat Children's Academy | CBSE Profile Jaunpur",
        description:
          "Learn about Suprabhat Children's Academy (Est. 2016), managed by Prabhashu Sansthan. View CBSE affiliation No. 2133192, leadership, vision, and school profile.",
      },
      '/cbse-school-in-jaunpur': {
        title: "CBSE School in Jaunpur | Suprabhat Children's Academy",
        description:
          'Looking for a trusted CBSE English medium school in Jaunpur? Explore Nursery to Class XII Science & Commerce, labs, transport, fees, and verified board results.',
      },
      '/cbse-school-in-gaurabadshahpur': {
        title: "CBSE School in Gaurabadshahpur | Suprabhat Children's Academy",
        description:
          'Co-educational CBSE school near Gaurabadshahpur Police Station, Nayansand, Jaunpur (222133). Check bus routes, Nursery–XII classes, fee structure & office hours.',
      },
      '/admissions': {
        title: 'School Admissions in Jaunpur | Nursery–Class XII | SCA',
        description:
          "Apply for admission at Suprabhat Children's Academy, Jaunpur. View eligibility, 4-step admission procedure, required documents, and transparent fee structure.",
      },
      '/academics': {
        title: 'Academic Excellence & CBSE Streams | SCA Jaunpur',
        description:
          'Explore NEP 2020 wings from Nursery to Class XII, NCERT curriculum, Senior Secondary Science (PCM/PCB) & Commerce streams, and verified CBSE board results.',
      },
      '/facilities': {
        title: 'Campus Facilities & Safe Transport | SCA Jaunpur',
        description:
          '2.01-acre CBSE campus in Nayansand with 22 classrooms, Science & Computer labs, 4,500+ book library, playground, 24×7 CCTV, RO water, and GPS school buses.',
      },
      '/activities-events': {
        title: 'Student Activities, Sports & Events | SCA Jaunpur',
        description:
          'Browse Annual Cultural Functions, Sports Meet, Martial Arts, Yoga, Science Exhibitions, and creative competitions at Suprabhat Children’s Academy, Jaunpur.',
      },
      '/why-choose-sca': {
        title: "Why Choose Suprabhat Children's Academy | Jaunpur",
        description:
          'Factual guide for parents comparing CBSE schools in Jaunpur and Gaurabadshahpur: affiliation records, 18:1 ratio, labs, fee transparency, and campus safety.',
      },
      '/mandatory-disclosure': {
        title: 'CBSE Mandatory Public Disclosure | SCA Jaunpur (2133192)',
        description:
          'Official CBSE Appendix IX Mandatory Public Disclosure for Suprabhat Children’s Academy (Affiliation No. 2133192, School Code 71454): documents, fees, staff & infra.',
      },
      '/transfer-certificate': {
        title: 'Transfer Certificate (TC) Verification | SCA Jaunpur',
        description:
          "Verify issued Transfer Certificates online for Suprabhat Children's Academy, Jaunpur using Admission Number, TC Number, or student name.",
      },
      '/faqs': {
        title: "Parent Information & FAQs | Suprabhat Children's Academy",
        description:
          'Clear answers about CBSE affiliation, Nursery–XII admission process, Science & Commerce streams, fees, school bus routes, timings, and TC verification.',
      },
      '/contact': {
        title: 'Contact & Campus Location | SCA Gaurabadshahpur, Jaunpur',
        description:
          "Visit or contact Suprabhat Children's Academy at Nayansand, Azamgarh–Jaunpur Road, Gaurabadshahpur, Jaunpur (222133). Call +91 75057 49760.",
      },
    };
    const escapeHtmlAttr = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    app.use(express.static(distDir));
    app.get('*', (req: Request, res: Response) => {
      const indexFile = path.resolve(distDir, 'index.html');
      const cleaned = req.path.replace(/\/+$/, '') || '/';
      const meta = seoHeadByPath[cleaned];
      if (!meta || !fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
        return;
      }
      const canonical = `https://scajaunpur.in${cleaned}`;
      const html = fs
        .readFileSync(indexFile, 'utf-8')
        .replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeHtmlAttr(meta.title)}</title>`)
        .replace(
          /<meta\s+name="description"\s+content="[^"]*"\s*\/>/,
          `<meta name="description" content="${escapeHtmlAttr(meta.description)}" />`
        )
        .replace(
          /<link\s+rel="canonical"\s+href="[^"]*"\s*\/>/,
          `<link rel="canonical" href="${canonical}" />`
        )
        .replace(
          /<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/,
          `<meta property="og:url" content="${canonical}" />`
        )
        .replace(
          /<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/,
          `<meta property="og:title" content="${escapeHtmlAttr(meta.title)}" />`
        )
        .replace(
          /<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/,
          `<meta property="og:description" content="${escapeHtmlAttr(meta.description)}" />`
        )
        .replace(
          /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/>/,
          `<meta name="twitter:title" content="${escapeHtmlAttr(meta.title)}" />`
        )
        .replace(
          /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/>/,
          `<meta name="twitter:description" content="${escapeHtmlAttr(meta.description)}" />`
        );
      res.type('html').send(html);
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SCA Jaunpur server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
