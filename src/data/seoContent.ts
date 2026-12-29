import { SCHOOL_INFO } from './schoolData';

export type SeoPagePath =
  | '/'
  | '/about-school'
  | '/cbse-school-in-jaunpur'
  | '/cbse-school-in-gaurabadshahpur'
  | '/admissions'
  | '/academics'
  | '/facilities'
  | '/activities-events'
  | '/why-choose-sca'
  | '/mandatory-disclosure'
  | '/transfer-certificate'
  | '/faqs'
  | '/contact';

export interface SeoRouteMeta {
  path: SeoPagePath;
  label: string;
  shortLabel: string;
  title: string;
  description: string;
  keywords: string;
  changefreq: 'daily' | 'weekly' | 'monthly';
  priority: string;
  breadcrumb: { name: string; path: SeoPagePath }[];
  h1: string;
  eyebrow: string;
  intro: string;
}

export const SITE_ORIGIN = 'https://scajaunpur.in';
export const OG_IMAGE_URL = `${SITE_ORIGIN}/src/assets/school/campus_1.jpg`;
export const LOGO_URL = `${SITE_ORIGIN}/src/assets/school/crest.png`;
export const GOOGLE_MAPS_LINK =
  'https://www.google.com/maps/search/?api=1&query=Suprabhat+Childrens+Academy+Nayansand+Gaurabadshahpur+Jaunpur';

export const SEO_ROUTES: Record<SeoPagePath, SeoRouteMeta> = {
  '/': {
    path: '/',
    label: 'Home',
    shortLabel: 'Home',
    title: "Suprabhat Children's Academy | CBSE School in Jaunpur",
    description:
      'CBSE school (Aff. No. 2133192) in Nayansand, Gaurabadshahpur, Jaunpur. Admissions open for Nursery to Class XII (Science & Commerce). Apply or visit campus.',
    keywords:
      "Suprabhat Children's Academy, CBSE school in Jaunpur, CBSE school in Gaurabadshahpur, best English medium school in Jaunpur, Nursery to Class 12 school in Jaunpur, school admission in Jaunpur, scajaunpur.in",
    changefreq: 'weekly',
    priority: '1.0',
    breadcrumb: [{ name: 'Home', path: '/' }],
    h1: 'Strong Character, Disciplined Minds, and a Bright Academic Future.',
    eyebrow: 'CBSE Affiliated · Aff. No. 2133192 · Nayansand, Gaurabadshahpur, Jaunpur',
    intro:
      "Suprabhat Children's Academy offers CBSE-aligned NEP 2020 education from Nursery to Class XII (Science & Commerce) in Nayansand, Gaurabadshahpur, Jaunpur, Uttar Pradesh.",
  },
  '/about-school': {
    path: '/about-school',
    label: 'About Our School',
    shortLabel: 'About',
    title: "About Suprabhat Children's Academy | CBSE Profile Jaunpur",
    description:
      "Learn about Suprabhat Children's Academy (Est. 2016), managed by Prabhashu Sansthan. View CBSE affiliation No. 2133192, leadership, vision, and school profile.",
    keywords:
      "About Suprabhat Children's Academy, Prabhashu Sansthan Jaunpur, CBSE affiliation 2133192, school code 71454, UDISE 09640302906",
    changefreq: 'monthly',
    priority: '0.9',
    breadcrumb: [
      { name: 'Home', path: '/' },
      { name: 'About Our School', path: '/about-school' },
    ],
    h1: "About Suprabhat Children's Academy, Jaunpur",
    eyebrow: `Established ${SCHOOL_INFO.foundedYear} · Managed by ${SCHOOL_INFO.society}`,
    intro:
      'A co-educational, English-medium CBSE Senior Secondary school dedicated to disciplined academics, ethical values, and accessible quality education in Nayansand, Gaurabadshahpur, Jaunpur.',
  },
  '/cbse-school-in-jaunpur': {
    path: '/cbse-school-in-jaunpur',
    label: 'CBSE School in Jaunpur',
    shortLabel: 'CBSE School Jaunpur',
    title: "CBSE School in Jaunpur | Suprabhat Children's Academy",
    description:
      "Looking for a trusted CBSE English medium school in Jaunpur? Explore Nursery to Class XII Science & Commerce, labs, transport, fees, and verified board results.",
    keywords:
      'CBSE school in Jaunpur, best CBSE school in Jaunpur, English medium school in Jaunpur, Nursery to Class 12 school in Jaunpur, top schools in Jaunpur, school admission in Jaunpur',
    changefreq: 'weekly',
    priority: '0.95',
    breadcrumb: [
      { name: 'Home', path: '/' },
      { name: 'CBSE School in Jaunpur', path: '/cbse-school-in-jaunpur' },
    ],
    h1: 'CBSE English-Medium Education in Jaunpur — Nursery to Class XII',
    eyebrow: 'Local Guide for Jaunpur Parents · Aff. No. 2133192',
    intro:
      "Located on the Azamgarh–Jaunpur Highway at Nayansand, Gaurabadshahpur, Suprabhat Children's Academy provides families across Jaunpur district with complete Senior Secondary CBSE schooling under one safe campus.",
  },
  '/cbse-school-in-gaurabadshahpur': {
    path: '/cbse-school-in-gaurabadshahpur',
    label: 'CBSE School in Gaurabadshahpur',
    shortLabel: 'Gaurabadshahpur Campus',
    title: "CBSE School in Gaurabadshahpur | Suprabhat Children's Academy",
    description:
      "Co-educational CBSE school near Gaurabadshahpur Police Station, Nayansand, Jaunpur (222133). Check bus routes, Nursery–XII classes, fee structure & office hours.",
    keywords:
      'CBSE school in Gaurabadshahpur, best school near Gaurabadshahpur, school in Nayansand Jaunpur, school on Azamgarh Jaunpur road, school near me Gaurabadshahpur',
    changefreq: 'weekly',
    priority: '0.95',
    breadcrumb: [
      { name: 'Home', path: '/' },
      { name: 'CBSE School in Gaurabadshahpur', path: '/cbse-school-in-gaurabadshahpur' },
    ],
    h1: 'CBSE School in Nayansand, Gaurabadshahpur (Near Police Station)',
    eyebrow: 'Local Campus Guide · PIN 222133 · Azamgarh–Jaunpur Road',
    intro:
      'Serving students from Nayansand, Gaurabadshahpur, Kheta Sarai corridor, and neighbouring villages with structured CBSE schooling—saving families long daily commutes into central Jaunpur city.',
  },
  '/admissions': {
    path: '/admissions',
    label: 'School Admissions in Jaunpur',
    shortLabel: 'Admissions',
    title: 'School Admissions in Jaunpur | Nursery–Class XII | SCA',
    description:
      "Apply for admission at Suprabhat Children's Academy, Jaunpur. View eligibility, 4-step admission procedure, required documents, and transparent fee structure.",
    keywords:
      'school admission in Jaunpur, CBSE admission Gaurabadshahpur, Nursery admission Jaunpur, Class 11 Science Commerce admission Jaunpur, school fees Jaunpur',
    changefreq: 'weekly',
    priority: '0.95',
    breadcrumb: [
      { name: 'Home', path: '/' },
      { name: 'Admissions', path: '/admissions' },
    ],
    h1: 'CBSE School Admissions in Jaunpur & Gaurabadshahpur',
    eyebrow: `Transparent Admission Process · Nursery to Class XII`,
    intro:
      "Admissions are open for fresh enrollments across Nursery to Class IX and Class XI (Science & Commerce) following U.P. fee-regulation transparency and CBSE norms.",
  },
  '/academics': {
    path: '/academics',
    label: 'Academic Excellence',
    shortLabel: 'Academics',
    title: "Academic Excellence & CBSE Streams | SCA Jaunpur",
    description:
      'Explore NEP 2020 wings from Nursery to Class XII, NCERT curriculum, Senior Secondary Science (PCM/PCB) & Commerce streams, and verified CBSE board results.',
    keywords:
      'CBSE academics Jaunpur, Science Commerce school Jaunpur, NEP 2020 school Gaurabadshahpur, NCERT curriculum school Jaunpur, CBSE board results Jaunpur',
    changefreq: 'monthly',
    priority: '0.85',
    breadcrumb: [
      { name: 'Home', path: '/' },
      { name: 'Academic Excellence', path: '/academics' },
    ],
    h1: 'Academic Excellence, NEP 2020 Wings & Senior Secondary Streams',
    eyebrow: 'CBSE NCERT Framework · School Code 71454',
    intro:
      'From playful foundational phonics in Nursery–UKG to disciplined board preparation in Classes IX–XII (Science & Commerce), our academics emphasize concept clarity over rote memorization.',
  },
  '/facilities': {
    path: '/facilities',
    label: 'School Facilities',
    shortLabel: 'Facilities',
    title: "Campus Facilities & Safe Transport | SCA Jaunpur",
    description:
      '2.01-acre CBSE campus in Nayansand with 22 classrooms, Science & Computer labs, 4,500+ book library, playground, 24×7 CCTV, RO water, and GPS school buses.',
    keywords:
      'school facilities Jaunpur, safe school transport Gaurabadshahpur, CBSE science lab Jaunpur, computer lab school Jaunpur, CCTV safe school Jaunpur',
    changefreq: 'monthly',
    priority: '0.85',
    breadcrumb: [
      { name: 'Home', path: '/' },
      { name: 'School Facilities', path: '/facilities' },
    ],
    h1: 'School Facilities, Laboratories & Student Safety Infrastructure',
    eyebrow: '8,150 Sq. Mtrs (Approx. 2.01 Acres) · Nayansand Campus',
    intro:
      'Every classroom, laboratory, washroom block, and transport route is planned to support focused daily learning and verified CBSE safety standards.',
  },
  '/activities-events': {
    path: '/activities-events',
    label: 'Student Activities & Events',
    shortLabel: 'Activities & Events',
    title: "Student Activities, Sports & Events | SCA Jaunpur",
    description:
      'Browse Annual Cultural Functions, Sports Meet, Martial Arts, Yoga, Science Exhibitions, and creative competitions at Suprabhat Children’s Academy, Jaunpur.',
    keywords:
      'school sports Jaunpur, cultural events CBSE school Jaunpur, annual function SCA Jaunpur, yoga martial arts school Gaurabadshahpur',
    changefreq: 'weekly',
    priority: '0.8',
    breadcrumb: [
      { name: 'Home', path: '/' },
      { name: 'Activities & Events', path: '/activities-events' },
    ],
    h1: 'Student Activities, Sports & Cultural Events',
    eyebrow: 'Holistic Development Beyond Textbooks',
    intro:
      'Co-curricular programs build confidence, teamwork, physical fitness, and cultural pride alongside daily classroom academics.',
  },
  '/why-choose-sca': {
    path: '/why-choose-sca',
    label: 'Why Choose SCA',
    shortLabel: 'Why Choose SCA',
    title: "Why Choose Suprabhat Children's Academy | Jaunpur",
    description:
      'Factual guide for parents comparing CBSE schools in Jaunpur and Gaurabadshahpur: affiliation records, 18:1 ratio, labs, fee transparency, and campus safety.',
    keywords:
      'why choose Suprabhat Childrens Academy, comparing CBSE schools in Jaunpur, transparent fee school Jaunpur, safe CBSE school near me',
    changefreq: 'monthly',
    priority: '0.85',
    breadcrumb: [
      { name: 'Home', path: '/' },
      { name: 'Why Choose SCA', path: '/why-choose-sca' },
    ],
    h1: "Why Parents Choose Suprabhat Children's Academy",
    eyebrow: 'Factual Decision Guide for Families',
    intro:
      'Choosing a school is a long-term commitment. Here is a clear, verifiable summary of the academics, governance, safety, and fee practices at our Nayansand campus.',
  },
  '/mandatory-disclosure': {
    path: '/mandatory-disclosure',
    label: 'Mandatory Public Disclosure',
    shortLabel: 'Mandatory Disclosure',
    title: 'CBSE Mandatory Public Disclosure | SCA Jaunpur (2133192)',
    description:
      'Official CBSE Appendix IX Mandatory Public Disclosure for Suprabhat Children’s Academy (Affiliation No. 2133192, School Code 71454): documents, fees, staff & infra.',
    keywords:
      'CBSE mandatory disclosure 2133192, school code 71454 disclosure, SCA Jaunpur fee structure, SMC PTA members SCA Jaunpur',
    changefreq: 'monthly',
    priority: '0.9',
    breadcrumb: [
      { name: 'Home', path: '/' },
      { name: 'Mandatory Disclosure', path: '/mandatory-disclosure' },
    ],
    h1: 'CBSE Mandatory Public Disclosure (Appendix IX)',
    eyebrow: 'Affiliation No. 2133192 · School Code 71454 · UDISE 09640302906',
    intro:
      'Verified institutional records, safety certificates, fee structure, faculty qualifications, SMC/PTA lists, circulars, and annual report information published for parents and regulatory bodies.',
  },
  '/transfer-certificate': {
    path: '/transfer-certificate',
    label: 'Transfer Certificate Verification',
    shortLabel: 'TC Verify',
    title: 'Transfer Certificate (TC) Verification | SCA Jaunpur',
    description:
      "Verify issued Transfer Certificates online for Suprabhat Children's Academy, Jaunpur using Admission Number, TC Number, or student name.",
    keywords:
      'SCA Jaunpur TC verification, transfer certificate check Jaunpur, CBSE TC proforma 71454',
    changefreq: 'monthly',
    priority: '0.75',
    breadcrumb: [
      { name: 'Home', path: '/' },
      { name: 'TC Verification', path: '/transfer-certificate' },
    ],
    h1: 'Online Transfer Certificate (TC) Verification',
    eyebrow: 'Official Student Record Verification Portal',
    intro:
      'Parents and receiving schools can verify issued Transfer Certificate records directly by searching the Admission Number, TC Number, or student name.',
  },
  '/faqs': {
    path: '/faqs',
    label: 'Parent Information & FAQs',
    shortLabel: 'FAQs',
    title: "Parent Information & FAQs | Suprabhat Children's Academy",
    description:
      "Clear answers about CBSE affiliation, Nursery–XII admission process, Science & Commerce streams, fees, school bus routes, timings, and TC verification.",
    keywords:
      "SCA Jaunpur FAQ, CBSE school admission questions Jaunpur, school bus routes Gaurabadshahpur, school timings Nayansand Jaunpur",
    changefreq: 'monthly',
    priority: '0.85',
    breadcrumb: [
      { name: 'Home', path: '/' },
      { name: 'Parent FAQs', path: '/faqs' },
    ],
    h1: 'Parent Information & Frequently Asked Questions',
    eyebrow: 'Direct Answers About Admissions, Fees, Transport & CBSE Affiliation',
    intro:
      'Clear, factual responses to the questions parents most frequently ask when considering Suprabhat Children’s Academy in Gaurabadshahpur, Jaunpur.',
  },
  '/contact': {
    path: '/contact',
    label: 'Contact & Location',
    shortLabel: 'Contact',
    title: "Contact & Campus Location | SCA Gaurabadshahpur, Jaunpur",
    description:
      "Visit or contact Suprabhat Children's Academy at Nayansand, Azamgarh–Jaunpur Road, Gaurabadshahpur, Jaunpur (222133). Call +91 75057 49760.",
    keywords:
      "Suprabhat Children's Academy contact number, SCA Jaunpur address, school near Gaurabadshahpur Police Station, scajaunpur.in email",
    changefreq: 'monthly',
    priority: '0.85',
    breadcrumb: [
      { name: 'Home', path: '/' },
      { name: 'Contact & Location', path: '/contact' },
    ],
    h1: 'Contact & Campus Location',
    eyebrow: 'Village & Post Nayansand, Gaurabadshahpur, Jaunpur – 222133',
    intro:
      'Reach the admission office by phone, WhatsApp, or email, or visit the Nayansand campus Monday to Saturday between 8:00 AM and 2:30 PM.',
  },
};

export const ALL_SEO_PATHS: SeoPagePath[] = Object.keys(SEO_ROUTES) as SeoPagePath[];

export interface ParentFaq {
  question: string;
  answer: string;
  category: 'Affiliation' | 'Admissions' | 'Academics' | 'Facilities & Transport' | 'Fees & Records';
}

export const PARENT_FAQS: ParentFaq[] = [
  {
    category: 'Affiliation',
    question: "Is Suprabhat Children's Academy in Gaurabadshahpur affiliated with CBSE?",
    answer:
      "Yes. Suprabhat Children's Academy in Village & Post Nayansand, Gaurabadshahpur, Jaunpur is a co-educational English-medium Senior Secondary school affiliated with the Central Board of Secondary Education (CBSE) under Affiliation No. 2133192, School Code 71454, and UDISE Code 09640302906. It is managed by Prabhashu Sansthan and was established in 2016.",
  },
  {
    category: 'Academics',
    question: 'Which classes and Senior Secondary streams are offered?',
    answer:
      'The school offers CBSE and NEP 2020-aligned education from Nursery to Class XII, organized into Foundational (Nursery–UKG), Preparatory (Classes I–V), Middle (Classes VI–VIII), and Secondary/Senior Secondary (Classes IX–XII) wings. Senior Secondary students can choose Science (PCM/PCB with Computer Science or Physical Education) or Commerce (Accountancy, Business Studies, Economics, Applied Math/IP).',
  },
  {
    category: 'Admissions',
    question: 'Which classes are open for fresh admission and how do parents apply?',
    answer:
      'Fresh admission inquiries are accepted for Nursery, LKG, UKG, Classes I to IX, and Class XI (Science & Commerce). Parents can submit an online inquiry on scajaunpur.in, call +91 75057 49760, message on WhatsApp, or visit the Nayansand campus office Monday to Saturday (8:00 AM–2:30 PM) for a campus tour, interaction, and document verification.',
  },
  {
    category: 'Admissions',
    question: 'What documents are required at the time of admission?',
    answer:
      'Parents generally need a Birth Certificate copy (mandatory for Nursery–Class I), original Transfer Certificate (TC) from the previous school, previous class report card/marksheet, Aadhaar Card copies of the student, father, and mother, and 4 recent passport-size photographs of the student.',
  },
  {
    category: 'Facilities & Transport',
    question: 'Where is the school located and which areas do school buses cover?',
    answer:
      'The campus is located at Village & Post Nayansand on the Azamgarh–Jaunpur Road (near Gaurabadshahpur Police Station), Gaurabadshahpur, Jaunpur, Uttar Pradesh – 222133. GPS-enabled school buses operate across Gaurabadshahpur, Nayansand, Kheta Sarai corridor, Azamgarh Road, and neighbouring villages with verified drivers and attendant support.',
  },
  {
    category: 'Facilities & Transport',
    question: 'What safety and learning facilities are available on campus?',
    answer:
      'The 8,150 sq. mtr. (approx. 2.01-acre) campus includes 22 ventilated classrooms (520 sq. ft. each), Composite Science Lab, Computer Lab with 150 Mbps fiber broadband, Maths & Language Lab, a central library with 4,500+ books, fenced sports playground, indoor yoga and activity hall, 24×7 CCTV monitoring, RO drinking water, separate sanitized boys’ and girls’ washrooms (14 each), and PWD building & fire safety certificates.',
  },
  {
    category: 'Fees & Records',
    question: 'Are school fees and CBSE disclosure documents publicly transparent?',
    answer:
      'Yes. The published fee schedule follows the U.P. Self-Financed Independent Schools (Fee Regulation) Act, 2018 with zero capitation fee. Current published monthly tuition fees range from ₹1,150 (Pre-Primary) to ₹2,350 (Senior Secondary). Families should confirm exact transport distance slabs and current-session updates directly with the admission office. All mandatory documents, SMC/PTA lists, and book declarations are available under Mandatory Public Disclosure.',
  },
  {
    category: 'Fees & Records',
    question: 'How can parents verify a Transfer Certificate (TC) online?',
    answer:
      'Parents and receiving schools can visit the Transfer Certificate Verification page (/transfer-certificate) on scajaunpur.in and search by Admission Number, TC Number, or student name to view and print the verified record slip.',
  },
  {
    category: 'Affiliation',
    question: 'What are the school office timings and official contact numbers?',
    answer:
      'The school office operates Monday through Saturday from 8:00 AM to 2:30 PM. For admissions and inquiries call +91 75057 49760; for disclosure/office queries call +91 86019 33388; Director office contact is +91 98394 56597; official email is info@scajaunpur.in.',
  },
  {
    category: 'Academics',
    question: 'What is the student–teacher ratio and recent CBSE board result record?',
    answer:
      'The academy maintains an approximate 18:1 student–teacher ratio with 32 teaching faculty members (8 PGT, 11 TGT, 13 PRT), including a Special Educator and a Counsellor & Wellness teacher. In published board results, the school recorded 100% pass results in both 2023–24 (48/48 passed, highest 94.2%) and 2024–25 (54/54 passed, highest 95.4%, 19 distinctions).',
  },
];

export const SERVED_LOCALITIES = [
  'Nayansand',
  'Gaurabadshahpur',
  'Jaunpur',
  'Azamgarh–Jaunpur Road Corridor',
  'Kheta Sarai Corridor',
  'Nearby Rural & Semi-Urban Villages',
];

export const VERIFIED_QUICK_FACTS = [
  { label: 'School Name', value: SCHOOL_INFO.name },
  { label: 'Board & Affiliation', value: `CBSE Senior Secondary · Aff. No. ${SCHOOL_INFO.affiliationNo}` },
  { label: 'School Code / UDISE', value: `${SCHOOL_INFO.schoolCode} / ${SCHOOL_INFO.udiseCode}` },
  { label: 'Managing Society', value: `${SCHOOL_INFO.society} (Est. ${SCHOOL_INFO.foundedYear})` },
  { label: 'Classes & Streams', value: 'Nursery to Class XII (Science PCM/PCB & Commerce)' },
  { label: 'Medium of Instruction', value: 'English Medium (Bilingual Foundational Support)' },
  { label: 'Campus Area', value: '8,150 Sq. Mtrs (Approx. 2.01 Acres)' },
  { label: 'Faculty Strength', value: '32 Teachers (PGT: 8 · TGT: 11 · PRT: 13) + Special Educator & Counsellor' },
  { label: 'Location', value: 'Village & Post Nayansand, Azamgarh–Jaunpur Road, Gaurabadshahpur, Jaunpur – 222133' },
  { label: 'Office Timings', value: SCHOOL_INFO.officeTimings },
];
