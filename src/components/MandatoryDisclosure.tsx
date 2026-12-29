import { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  CheckCircle2,
  Download,
  ExternalLink,
  FileCheck2,
  FileText,
  GraduationCap,
  Megaphone,
  Printer,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import {
  ANNUAL_REPORT_SECTIONS,
  CLASS_WISE_STRENGTH,
  DEFAULT_DISCLOSURE_DATA,
  FACULTY_ROSTER,
  FEE_FIXING_NORMS,
  PRESCRIBED_BOOKS_LIST,
  SCHOOL_CIRCULARS,
  SCHOOL_INFO,
  SECTION_247B_DECLARATION,
  TEACHER_TRAINING_RECORDS,
  type DisclosureDocument,
  type MandatoryDisclosureData,
} from '../data/schoolData';

type DisclosureTab = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

const TABS: { id: DisclosureTab; shortLabel: string; fullTitle: string }[] = [
  { id: 'A', shortLabel: 'A. General Info', fullTitle: 'A. General Information' },
  { id: 'B', shortLabel: 'B. Documents', fullTitle: 'B. Documents and Information' },
  { id: 'C', shortLabel: 'C. Fees, Result & SMC', fullTitle: 'C. Fees, Result, Calendar, SMC & PTA' },
  { id: 'D', shortLabel: 'D. Staff & Training', fullTitle: 'D. Staff Qualification & Training' },
  { id: 'E', shortLabel: 'E. Infrastructure', fullTitle: 'E. School Infrastructure' },
  {
    id: 'F',
    shortLabel: 'F. Books, Circulars & Report',
    fullTitle: 'F. Prescribed Books, Strength, Circulars & Annual Report',
  },
];

interface MandatoryDisclosureProps {
  disclosure?: MandatoryDisclosureData;
  admissionSession?: string;
  onOpenAdminDisclosure?: () => void;
}

const SAMPLE_TC_FIELDS = [
  { sl: '01', label: 'Name of Pupil', value: '[Student Full Name — As per Admission Register]' },
  { sl: '02', label: "Father's / Guardian's Name", value: '[Mr. Father / Guardian Full Name]' },
  { sl: '03', label: "Mother's Name", value: '[Mrs. Mother Full Name]' },
  { sl: '04', label: 'Nationality & Category', value: 'Indian' },
  { sl: '05', label: 'Date of First Admission in School with Class', value: '[DD/MM/YYYY · Class Admitted]' },
  { sl: '06', label: 'Date of Birth (in figures & words)', value: '[DD/MM/YYYY (In Words)]' },
  { sl: '07', label: 'Class in which Pupil Last Studied', value: '[Class & Stream e.g. Class X / Class XII]' },
  { sl: '08', label: 'School / Board Annual Exam Last Taken & Result', value: '[Passed / Promoted to Next Class]' },
  { sl: '09', label: 'Subjects Studied', value: '[English, Hindi, Mathematics, Science, Social Science / Stream Subjects]' },
  { sl: '10', label: 'Whether Qualified for Promotion to Higher Class', value: 'Yes / Promoted' },
  { sl: '11', label: 'Month up to which School Dues Paid', value: '[Month & Year — All Dues Cleared]' },
  { sl: '12', label: 'Total No. of Working Days & Days Present', value: '[Working Days / Days Present]' },
  { sl: '13', label: 'General Conduct', value: 'Good' },
  { sl: '14', label: 'Date of Application & Date of Issue of Certificate', value: '[DD/MM/YYYY]' },
  { sl: '15', label: 'Reason for Leaving & Remarks', value: '[Higher Studies / Transfer of Parents]' },
];

export function MandatoryDisclosure({
  disclosure = DEFAULT_DISCLOSURE_DATA,
  admissionSession = '2027–28',
  onOpenAdminDisclosure,
}: MandatoryDisclosureProps) {
  const [activeTab, setActiveTab] = useState<DisclosureTab>('A');
  const [selectedDoc, setSelectedDoc] = useState<DisclosureDocument | null>(null);
  const [inspectionModalOpen, setInspectionModalOpen] = useState(false);
  const [sampleTcModalOpen, setSampleTcModalOpen] = useState(false);

  // Non-destructively guarantee all OASIS 7.0 entries appear even if older backend/Firestore records lack newer keys
  const mergedDisclosure = useMemo<MandatoryDisclosureData>(() => {
    const base = DEFAULT_DISCLOSURE_DATA;
    const general = [...(disclosure.general || [])];
    const generalKeys = new Set(general.map((g) => g.info.toLowerCase()));
    for (const row of base.general) {
      if (!generalKeys.has(row.info.toLowerCase())) {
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

    const documents = (disclosure.documents || []).map((d) => ({
      ...d,
      referenceNo:
        d.referenceNo === 'SCA/TC-PROFORMA/7154' ? 'SCA/TC-PROFORMA/71454' : d.referenceNo,
      summary: d.summary ? d.summary.replace(/School Code 7154/g, 'School Code 71454') : d.summary,
    }));
    const docTitles = documents.map((d) => d.title.toLowerCase());
    for (const doc of base.documents) {
      const key = doc.title.toLowerCase();
      const exists = docTitles.some(
        (t) =>
          t === key ||
          (key.includes('self-affidavit') && t.includes('affidavit')) ||
          (key.includes('2.4.7(b)') && t.includes('2.4.7')) ||
          (key.includes('sample transfer certificate') && t.includes('transfer certificate'))
      );
      if (!exists) {
        documents.push({ ...doc, slNo: documents.length + 1 });
      }
    }

    const smcMembers = (disclosure.smcMembers || []).map((m) =>
      m.name.toLowerCase().includes('prabhawati pal') && !m.role.includes('Ex-MLC')
        ? { ...m, role: 'Founder & Patron (Ex-MLC, Vidhan Parishad, U.P.) · Prabhashu Sansthan' }
        : m
    );
    const existingSmcNames = new Set(smcMembers.map((m) => m.name.toLowerCase()));
    const missingSmc = base.smcMembers.filter((m) => !existingSmcNames.has(m.name.toLowerCase()));

    return {
      ...base,
      ...disclosure,
      general: general.map((r, i) => ({ ...r, slNo: i + 1 })),
      documents: documents.map((d, i) => ({ ...d, slNo: i + 1 })),
      smcMembers: [...missingSmc, ...smcMembers],
    };
  }, [disclosure]);

  const strengthTotals = useMemo(
    () =>
      CLASS_WISE_STRENGTH.reduce(
        (acc, row) => ({
          sections: acc.sections + row.sections,
          boys: acc.boys + row.boys,
          girls: acc.girls + row.girls,
          total: acc.total + row.total,
        }),
        { sections: 0, boys: 0, girls: 0, total: 0 }
      ),
    []
  );

  function handleDownloadRecord(doc: DisclosureDocument) {
    if (doc.fileUrl) {
      window.open(doc.fileUrl, '_blank', 'noopener,noreferrer');
      return;
    }

    const textContent = [
      `SUPRABHAT CHILDREN'S ACADEMY — MANDATORY PUBLIC DISCLOSURE (CBSE APPENDIX IX)`,
      `============================================================================`,
      `CBSE Affiliation No.: ${SCHOOL_INFO.affiliationNo}`,
      `School Code: ${SCHOOL_INFO.schoolCode}`,
      `Address: ${SCHOOL_INFO.addressFull}`,
      ``,
      `Document Serial No.: ${doc.slNo}`,
      `Document Title: ${doc.title}`,
      `Issuing Authority: ${doc.authority}`,
      `Reference / Certificate No.: ${doc.referenceNo}`,
      `Validity / Status: ${doc.validUntil} (${doc.status})`,
      ``,
      `Summary:`,
      doc.summary,
      ``,
      `For attested physical inspection copies, contact ${SCHOOL_INFO.email} or ${SCHOOL_INFO.phoneDisplay}.`,
    ].join('\n');

    const blob = new Blob([textContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `SCA_Jaunpur_CBSE_Doc_${doc.slNo}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  function handlePrintAnnualReport() {
    const win = window.open('', '_blank', 'width=840,height=720');
    if (!win) {
      window.print();
      return;
    }
    const safe = (v: string) =>
      v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    win.document.write(`<!doctype html>
<html>
<head>
<title>Annual Report - ${safe(SCHOOL_INFO.name)}</title>
<style>
  body { font-family: Georgia, serif; padding: 36px; color: #0f172a; line-height: 1.6; }
  .wrap { max-width: 740px; margin: 0 auto; border: 2px solid #7C1D26; padding: 28px 32px; border-radius: 10px; }
  h1 { color: #7C1D26; margin: 0 0 4px; font-size: 24px; }
  .meta { font-family: Arial, sans-serif; font-size: 12px; color: #475569; margin-bottom: 18px; border-bottom: 1px solid #e2e8f0; padding-bottom: 12px; }
  h2 { font-family: Arial, sans-serif; color: #7C1D26; font-size: 14px; text-transform: uppercase; letter-spacing: 0.04em; margin: 18px 0 6px; }
  p { margin: 0; font-size: 14px; color: #334155; }
  .sign { margin-top: 28px; padding-top: 14px; border-top: 1px solid #e2e8f0; display: flex; justify-content: space-between; font-family: Arial, sans-serif; font-size: 12px; color: #334155; }
</style>
</head>
<body>
  <div class="wrap">
    <h1>${safe(SCHOOL_INFO.name)}</h1>
    <div class="meta">
      ${safe(SCHOOL_INFO.addressFull)}<br/>
      CBSE Affiliation No. ${safe(SCHOOL_INFO.affiliationNo)} · School Code ${safe(SCHOOL_INFO.schoolCode)} · UDISE ${safe(SCHOOL_INFO.udiseCode)}<br/>
      <strong>${safe(ANNUAL_REPORT_SECTIONS.session)}</strong>
    </div>
    <h2>1. Overall Board &amp; Academic Results</h2>
    <p>${safe(ANNUAL_REPORT_SECTIONS.overallResults)}</p>
    <h2>2. Environment Education &amp; Green Campus Initiatives</h2>
    <p>${safe(ANNUAL_REPORT_SECTIONS.environmentEducation)}</p>
    <h2>3. Sports Achievements &amp; Physical Education</h2>
    <p>${safe(ANNUAL_REPORT_SECTIONS.sportsAchievements)}</p>
    <h2>4. Academic &amp; Digital Innovations (NEP 2020)</h2>
    <p>${safe(ANNUAL_REPORT_SECTIONS.innovations)}</p>
    <h2>5. Parent–Teacher Association (PTA) Activities</h2>
    <p>${safe(ANNUAL_REPORT_SECTIONS.ptaActivities)}</p>
    <h2>6. Important School Managing Committee (SMC) Decisions</h2>
    <p>${safe(ANNUAL_REPORT_SECTIONS.smcDecisions)}</p>
    <div class="sign">
      <span><strong>Manager:</strong> ${safe(SCHOOL_INFO.managerName)}</span>
      <span><strong>Director:</strong> ${safe(SCHOOL_INFO.directorName)}</span>
      <span><strong>Principal:</strong> ${safe(SCHOOL_INFO.principalName)}</span>
    </div>
  </div>
  <script>window.print();</script>
</body>
</html>`);
    win.document.close();
  }

  return (
    <section
      id="disclosure"
      className="py-16 sm:py-24 bg-[#FAF9F6] border-y border-slate-200/90"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-3xl">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-emerald-800">
              <ShieldCheck className="w-4 h-4 text-[#10B981]" aria-hidden="true" />
              <span>
                CBSE Appendix IX &amp; OASIS 7.0 Compliant · Affiliation No. {SCHOOL_INFO.affiliationNo}
              </span>
            </div>
            <h2 className="mt-2.5 text-3xl sm:text-4xl font-bold text-[#3B0A11] tracking-tight [text-wrap:balance]">
              Mandatory Public Disclosure
            </h2>
            <p className="mt-3 text-base text-slate-600 leading-relaxed">
              Complete CBSE statutory records covering general affiliation, safety certificates,
              fee regulation norms (Section 2.4.9), prescribed NCERT books (Section 2.4.7(b)),
              faculty training, class-wise strength, circulars, and Annual Report.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start lg:self-auto">
            {onOpenAdminDisclosure && (
              <button
                type="button"
                onClick={onOpenAdminDisclosure}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-[#7C1D26]/25 bg-white hover:bg-[#7C1D26] hover:text-white text-xs font-semibold text-[#7C1D26] transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Update Disclosure (Admin)</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setSampleTcModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileCheck2 className="w-4 h-4 text-[#7C1D26]" aria-hidden="true" />
              <span>Sample TC Format</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>Print Disclosure Record</span>
            </button>
          </div>
        </div>

        {/* Interactive Tab Selector */}
        <div
          role="tablist"
          aria-label="CBSE Mandatory Disclosure Sections"
          className="mt-8 flex flex-nowrap overflow-x-auto lg:flex-wrap gap-1.5 p-1.5 bg-slate-200/75 rounded-xl w-full lg:w-fit"
        >
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#7C1D26] text-white shadow-xs'
                    : 'text-slate-700 hover:text-[#7C1D26] hover:bg-white/70'
                }`}
              >
                {tab.shortLabel}
              </button>
            );
          })}
        </div>

        {/* Tab Panels */}
        <div className="mt-6 bg-white rounded-xl border border-slate-200 overflow-hidden">
          {/* Panel A: General Information */}
          {activeTab === 'A' && (
            <div className="p-4 sm:p-8">
              <h3 className="text-lg sm:text-xl font-bold text-[#7C1D26] mb-4">
                A. General Information &amp; Authorities Contact
              </h3>
              <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
                <table className="w-full min-w-[460px] text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 bg-slate-50">
                      <th className="py-3 px-3 sm:px-4 w-16 sm:w-20">Sl.</th>
                      <th className="py-3 px-3 sm:px-4 w-1/3">Information</th>
                      <th className="py-3 px-3 sm:px-4">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {mergedDisclosure.general.map((row, idx) => (
                      <tr key={`${row.slNo}-${idx}`} className="hover:bg-slate-50/70">
                        <td className="py-3.5 px-4 font-mono tabular-nums text-slate-500">
                          {String(idx + 1).padStart(2, '0')}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-slate-800">{row.info}</td>
                        <td className="py-3.5 px-4 text-slate-700 font-medium tabular-nums">
                          {row.details}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Panel B: Documents & Information */}
          {activeTab === 'B' && (
            <div className="p-4 sm:p-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
                <div>
                  <h3 className="text-lg sm:text-xl font-bold text-[#7C1D26]">
                    B. Documents, Affidavits &amp; Declarations (CBSE Appendix IX)
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Includes Affiliation Letter, State NOC, Safety Certificates, Self-Affidavit,
                    Section 2.4.7(b) Book Declaration, and Sample Transfer Certificate.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSampleTcModalOpen(true)}
                  className="self-start sm:self-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#7C1D26]/25 bg-[#FAF9F6] text-xs font-semibold text-[#7C1D26] hover:bg-[#7C1D26] hover:text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  <FileCheck2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Preview Sample TC Proforma</span>
                </button>
              </div>
              <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
                <table className="w-full min-w-[480px] text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 bg-slate-50">
                      <th className="py-3 px-4 w-16">Sl.</th>
                      <th className="py-3 px-4">Documents / Information</th>
                      <th className="py-3 px-4 hidden md:table-cell">Reference No.</th>
                      <th className="py-3 px-4 text-right">Document Link</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {mergedDisclosure.documents.map((doc, idx) => (
                      <tr key={`${doc.slNo}-${idx}`} className="hover:bg-slate-50/70">
                        <td className="py-3.5 px-4 font-mono tabular-nums text-slate-500">
                          {String(idx + 1).padStart(2, '0')}
                        </td>
                        <td className="py-3.5 px-4">
                          <p className="font-medium text-slate-800">{doc.title}</p>
                          <p className="text-xs text-slate-500 mt-0.5">{doc.authority}</p>
                        </td>
                        <td className="py-3.5 px-4 hidden md:table-cell font-mono text-xs text-slate-600 tabular-nums">
                          {doc.referenceNo}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          {doc.fileUrl ? (
                            <a
                              href={doc.fileUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#7C1D26] hover:bg-[#4E1016] text-white text-xs font-semibold transition-colors whitespace-nowrap"
                            >
                              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Open Official PDF</span>
                            </a>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                if (doc.title.toLowerCase().includes('sample transfer certificate')) {
                                  setSampleTcModalOpen(true);
                                } else {
                                  setSelectedDoc(doc);
                                }
                              }}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#7C1D26]/5 hover:bg-[#7C1D26] text-[#7C1D26] hover:text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>View Details / Summary</span>
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Panel C: Fees, Result & Academics */}
          {activeTab === 'C' && (
            <div className="p-4 sm:p-8 space-y-8 sm:space-y-10">
              {/* Fee Structure + Norms */}
              <div>
                <h3 className="text-lg sm:text-xl font-bold text-[#7C1D26] mb-1">
                  C1. Fee Charged for Each Class (As per Section 2.4.9 of CBSE Affiliation Bye-Laws)
                </h3>
                <p className="text-xs text-slate-500 mb-4">
                  Session {admissionSession} · Transparent class-wise fee structure published in accordance
                  with U.P. Fee Regulation guidelines &amp; CBSE Bye-Laws Section 2.4.9
                </p>
                <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
                  <table className="w-full min-w-[520px] text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 bg-slate-50">
                        <th className="py-3 px-4">Class Wing</th>
                        <th className="py-3 px-4">Admission Fee (One-Time)</th>
                        <th className="py-3 px-4">Monthly Tuition Fee</th>
                        <th className="py-3 px-4">Annual Composite Charge</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm tabular-nums">
                      {mergedDisclosure.feeStructure.map((row, idx) => (
                        <tr key={`${row.wing}-${idx}`} className="hover:bg-slate-50/70">
                          <td className="py-3.5 px-4 font-medium text-slate-800">{row.wing}</td>
                          <td className="py-3.5 px-4 text-slate-700">{row.admissionFee}</td>
                          <td className="py-3.5 px-4 font-semibold text-[#7C1D26]">
                            {row.monthlyTuition}
                          </td>
                          <td className="py-3.5 px-4 text-slate-700">{row.annualCharges}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Norms Followed for Fixing Fee */}
                <div className="mt-5 rounded-xl border border-amber-200/80 bg-[#FAF9F6] p-4 sm:p-5">
                  <h4 className="text-sm font-bold text-[#7C1D26] mb-2.5">
                    Norms Followed for Fixing Fee
                  </h4>
                  <ul className="space-y-2 text-xs sm:text-sm text-slate-700">
                    {FEE_FIXING_NORMS.map((norm, i) => (
                      <li key={i} className="flex items-start gap-2.5">
                        <CheckCircle2
                          className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{norm}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Last 3-Year Board Results */}
              <div>
                <h3 className="text-lg font-bold text-[#7C1D26] mb-3">
                  C2. Last 3-Year CBSE Board Results (Class X &amp; XII)
                </h3>
                <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
                  <table className="w-full min-w-[560px] text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 bg-slate-50">
                        <th className="py-3 px-4">Academic Year</th>
                        <th className="py-3 px-4">Registered Students</th>
                        <th className="py-3 px-4">Passed Students</th>
                        <th className="py-3 px-4">Pass Percentage</th>
                        <th className="py-3 px-4">School Topper</th>
                        <th className="py-3 px-4">Distinctions (75%+)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm tabular-nums">
                      {mergedDisclosure.boardResults.map((res, idx) => (
                        <tr key={`${res.year}-${idx}`} className="hover:bg-slate-50/70">
                          <td className="py-3.5 px-4 font-semibold text-[#7C1D26]">{res.year}</td>
                          <td className="py-3.5 px-4 text-slate-700">{res.appeared}</td>
                          <td className="py-3.5 px-4 text-slate-700">{res.passed}</td>
                          <td className="py-3.5 px-4 font-semibold text-emerald-700">
                            {res.passPct}
                          </td>
                          <td className="py-3.5 px-4 font-semibold text-slate-900">
                            {res.highestPct}
                          </td>
                          <td className="py-3.5 px-4 text-slate-700">{res.distinctions}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Annual Calendar + SMC + PTA */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="rounded-xl border border-slate-200 p-5 bg-slate-50/60">
                  <h4 className="font-bold text-[#7C1D26] text-sm mb-3">
                    C3. Annual Academic Calendar
                  </h4>
                  <ul className="space-y-3 text-xs">
                    {mergedDisclosure.academicCalendar.map((item, idx) => (
                      <li
                        key={`${item.period}-${idx}`}
                        className="border-b border-slate-200/70 pb-2 last:border-0 last:pb-0"
                      >
                        <p className="font-semibold text-[#7C1D26]">{item.period}</p>
                        <p className="text-slate-600 mt-0.5">{item.milestone}</p>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-slate-200 p-5 bg-slate-50/60">
                  <h4 className="font-bold text-[#7C1D26] text-sm mb-3">
                    C4. School Managing Committee (SMC)
                  </h4>
                  <ul className="space-y-2.5 text-xs">
                    {mergedDisclosure.smcMembers.map((member, idx) => (
                      <li
                        key={`${member.name}-${idx}`}
                        className="border-b border-slate-200/70 pb-2 last:border-0 last:pb-0"
                      >
                        <p className="font-semibold text-slate-800">{member.name}</p>
                        <p className="text-slate-500 mt-0.5">{member.role}</p>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-slate-200 p-5 bg-slate-50/60">
                  <h4 className="font-bold text-[#7C1D26] text-sm mb-3">
                    C5. Parent–Teacher Association (PTA)
                  </h4>
                  <ul className="space-y-2.5 text-xs">
                    {mergedDisclosure.ptaMembers.map((member, idx) => (
                      <li
                        key={`${member.name}-${idx}`}
                        className="border-b border-slate-200/70 pb-2 last:border-0 last:pb-0"
                      >
                        <p className="font-semibold text-slate-800">{member.name}</p>
                        <p className="text-slate-500 mt-0.5">{member.role}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* Panel D: Staff (Teaching, Qualifications & Training) */}
          {activeTab === 'D' && (
            <div className="p-4 sm:p-8 space-y-8 sm:space-y-10">
              <div>
                <h3 className="text-lg sm:text-xl font-bold text-[#7C1D26] mb-4">
                  D1. Staff Summary (Teaching &amp; Student Welfare)
                </h3>
                <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
                  <table className="w-full min-w-[440px] text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 bg-slate-50">
                        <th className="py-3 px-4 w-20">Sl. No.</th>
                        <th className="py-3 px-4 w-1/3">Information</th>
                        <th className="py-3 px-4">Details</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {mergedDisclosure.staff.map((row, idx) => (
                        <tr key={`${row.slNo}-${idx}`} className="hover:bg-slate-50/70">
                          <td className="py-3.5 px-4 font-mono tabular-nums text-slate-500">
                            {String(idx + 1).padStart(2, '0')}
                          </td>
                          <td className="py-3.5 px-4 font-medium text-slate-800">
                            {row.information}
                          </td>
                          <td className="py-3.5 px-4 font-medium text-slate-700 tabular-nums">
                            {row.details}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* D2. Teachers Details Including Qualifications */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <GraduationCap className="w-5 h-5 text-[#7C1D26]" aria-hidden="true" />
                  <h3 className="text-lg font-bold text-[#7C1D26]">
                    D2. Details of Teachers Including Academic Qualifications
                  </h3>
                </div>
                <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
                  <table className="w-full min-w-[540px] text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 bg-slate-50">
                        <th className="py-3 px-4 w-16">Sl.</th>
                        <th className="py-3 px-4">Faculty Name</th>
                        <th className="py-3 px-4">Designation</th>
                        <th className="py-3 px-4">Academic Qualification</th>
                        <th className="py-3 px-4">Department / Wing</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {FACULTY_ROSTER.map((teacher, idx) => (
                        <tr key={teacher.name} className="hover:bg-slate-50/70">
                          <td className="py-3 px-4 font-mono tabular-nums text-slate-500">
                            {String(idx + 1).padStart(2, '0')}
                          </td>
                          <td className="py-3 px-4 font-semibold text-slate-800">{teacher.name}</td>
                          <td className="py-3 px-4 text-[#7C1D26] font-medium">
                            {teacher.designation}
                          </td>
                          <td className="py-3 px-4 text-slate-700">{teacher.qualification}</td>
                          <td className="py-3 px-4 text-slate-600">{teacher.department}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* D3. Teachers Training Details */}
              <div>
                <h3 className="text-lg font-bold text-[#7C1D26] mb-3">
                  D3. Details of Teachers Training &amp; Continuous Professional Development (CPD)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {TEACHER_TRAINING_RECORDS.map((tr) => (
                    <div
                      key={tr.program}
                      className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-4 sm:p-5"
                    >
                      <p className="text-xs font-semibold text-emerald-700">{tr.period}</p>
                      <h4 className="mt-1 font-bold text-sm text-[#3B0A11]">{tr.program}</h4>
                      <p className="mt-1.5 text-xs font-medium text-[#7C1D26]">
                        Participants: {tr.participants}
                      </p>
                      <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{tr.focus}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Panel E: School Infrastructure */}
          {activeTab === 'E' && (
            <div className="p-4 sm:p-8">
              <h3 className="text-lg sm:text-xl font-bold text-[#7C1D26] mb-4">
                E. School Infrastructure
              </h3>
              <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
                <table className="w-full min-w-[460px] text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 bg-slate-50">
                      <th className="py-3 px-4 w-20">Sl. No.</th>
                      <th className="py-3 px-4 w-2/5">Information</th>
                      <th className="py-3 px-4">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {mergedDisclosure.infrastructure.map((row, idx) => {
                      const isInspectionRow =
                        row.information.toLowerCase().includes('youtube') ||
                        row.information.toLowerCase().includes('inspection');
                      return (
                        <tr key={`${row.slNo}-${idx}`} className="hover:bg-slate-50/70">
                          <td className="py-3.5 px-4 font-mono tabular-nums text-slate-500">
                            {String(idx + 1).padStart(2, '0')}
                          </td>
                          <td className="py-3.5 px-4 font-medium text-slate-800">
                            {row.information}
                          </td>
                          <td className="py-3.5 px-4 text-slate-700 font-medium tabular-nums">
                            {isInspectionRow ? (
                              mergedDisclosure.inspectionVideoUrl ? (
                                <a
                                  href={mergedDisclosure.inspectionVideoUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 text-[#7C1D26] hover:underline font-semibold"
                                >
                                  <span>Watch Campus Inspection Video</span>
                                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                                </a>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setInspectionModalOpen(true)}
                                  className="inline-flex items-center gap-1.5 text-[#7C1D26] hover:underline font-semibold cursor-pointer"
                                >
                                  <span>Open Campus Inspection Summary</span>
                                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                                </button>
                              )
                            ) : (
                              row.details
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Panel F: CBSE OASIS 7.0 Prescribed Books, Declaration 2.4.7(b), Student Strength, Circulars & Annual Report */}
          {activeTab === 'F' && (
            <div className="p-4 sm:p-8 space-y-10">
              {/* F1: Prescribed Books + Section 2.4.7(b) Declaration */}
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <BookOpen className="w-5 h-5 text-[#7C1D26]" aria-hidden="true" />
                  <h3 className="text-lg sm:text-xl font-bold text-[#7C1D26]">
                    F1. List of Prescribed Books (Nursery to Class XII)
                  </h3>
                </div>
                <p className="text-xs text-slate-500 mb-4">
                  NCERT / CBSE-aligned textbooks reviewed and approved for academic session
                  2026–28
                </p>

                <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
                  <table className="w-full min-w-[540px] text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 bg-slate-50">
                        <th className="py-3 px-4 w-1/4">Class / Wing</th>
                        <th className="py-3 px-4 w-1/4">Curriculum Stage</th>
                        <th className="py-3 px-4">Prescribed Books List</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm">
                      {PRESCRIBED_BOOKS_LIST.map((item) => (
                        <tr key={item.wing} className="hover:bg-slate-50/70">
                          <td className="py-3.5 px-4 font-semibold text-[#7C1D26] align-top">
                            {item.wing}
                          </td>
                          <td className="py-3.5 px-4 text-slate-700 font-medium align-top">
                            {item.curriculum}
                          </td>
                          <td className="py-3.5 px-4 text-slate-600 leading-relaxed align-top">
                            {item.books}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Section 2.4.7(b) Declaration */}
                <div className="mt-5 rounded-xl border-2 border-[#7C1D26]/20 bg-[#FAF9F6] p-5 sm:p-6">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#7C1D26]">
                    <ShieldCheck className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                    <span>Written Declaration · {SECTION_247B_DECLARATION.clause}</span>
                  </div>
                  <p className="mt-2.5 text-xs sm:text-sm text-slate-700 leading-relaxed">
                    {SECTION_247B_DECLARATION.statement}
                  </p>
                  <div className="mt-4 pt-3 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs font-semibold text-slate-800">
                    <p>Sd/- {SECTION_247B_DECLARATION.signedByManager}</p>
                    <p className="sm:text-right">Sd/- {SECTION_247B_DECLARATION.signedByPrincipal}</p>
                  </div>
                </div>
              </div>

              {/* F2: Number of Students Class-Wise */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Users className="w-5 h-5 text-[#7C1D26]" aria-hidden="true" />
                  <h3 className="text-lg sm:text-xl font-bold text-[#7C1D26]">
                    F2. Number of Students Class-Wise (Session Enrolment)
                  </h3>
                </div>
                <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
                  <table className="w-full min-w-[480px] text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500 bg-slate-50">
                        <th className="py-3 px-4">Class</th>
                        <th className="py-3 px-4">Sections</th>
                        <th className="py-3 px-4">Boys</th>
                        <th className="py-3 px-4">Girls</th>
                        <th className="py-3 px-4">Total Students</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm tabular-nums">
                      {CLASS_WISE_STRENGTH.map((row) => (
                        <tr key={row.className} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-4 font-semibold text-slate-800">
                            {row.className}
                          </td>
                          <td className="py-2.5 px-4 text-slate-600">{row.sections}</td>
                          <td className="py-2.5 px-4 text-slate-700">{row.boys}</td>
                          <td className="py-2.5 px-4 text-slate-700">{row.girls}</td>
                          <td className="py-2.5 px-4 font-bold text-[#7C1D26]">{row.total}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="border-t-2 border-slate-300 bg-slate-50 text-sm font-bold text-[#3B0A11] tabular-nums">
                        <td className="py-3 px-4">Grand Total (Nursery – Class XII)</td>
                        <td className="py-3 px-4">{strengthTotals.sections}</td>
                        <td className="py-3 px-4">{strengthTotals.boys}</td>
                        <td className="py-3 px-4">{strengthTotals.girls}</td>
                        <td className="py-3 px-4 text-[#7C1D26]">{strengthTotals.total}</td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </div>

              {/* F3: School Circulars */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <Megaphone className="w-5 h-5 text-[#7C1D26]" aria-hidden="true" />
                  <h3 className="text-lg sm:text-xl font-bold text-[#7C1D26]">
                    F3. Official School Circulars
                  </h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {SCHOOL_CIRCULARS.map((cir) => (
                    <article
                      key={cir.circularNo}
                      className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-4 sm:p-5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                        <span className="font-mono font-semibold text-[#7C1D26]">
                          {cir.circularNo}
                        </span>
                        <span className="tabular-nums">{cir.date}</span>
                      </div>
                      <h4 className="mt-1.5 font-bold text-sm text-[#3B0A11]">{cir.title}</h4>
                      <p className="mt-1 text-xs font-medium text-emerald-700">{cir.audience}</p>
                      <p className="mt-2 text-xs text-slate-600 leading-relaxed">{cir.summary}</p>
                    </article>
                  ))}
                </div>
              </div>

              {/* F4: Annual Report (with all 6 CBSE OASIS sub-headings) */}
              <div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <Award className="w-5 h-5 text-[#7C1D26]" aria-hidden="true" />
                      <h3 className="text-lg sm:text-xl font-bold text-[#7C1D26]">
                        F4. Annual Report ({ANNUAL_REPORT_SECTIONS.session})
                      </h3>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      Covering Academic Achievements, Overall Results, Environment Education,
                      Sports, Innovations, PTA Activities &amp; Important SMC Decisions
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handlePrintAnnualReport}
                    className="self-start sm:self-auto inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#7C1D26] hover:bg-[#4E1016] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Print / Save Annual Report</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {[
                    {
                      title: 'Overall Results & Academic Achievements',
                      text: ANNUAL_REPORT_SECTIONS.overallResults,
                    },
                    {
                      title: 'Environment Education Initiatives',
                      text: ANNUAL_REPORT_SECTIONS.environmentEducation,
                    },
                    {
                      title: 'Sports Achievements',
                      text: ANNUAL_REPORT_SECTIONS.sportsAchievements,
                    },
                    {
                      title: 'Educational Innovations (NEP 2020)',
                      text: ANNUAL_REPORT_SECTIONS.innovations,
                    },
                    {
                      title: 'PTA Activities & Parent Collaboration',
                      text: ANNUAL_REPORT_SECTIONS.ptaActivities,
                    },
                    {
                      title: 'Important SMC Decisions',
                      text: ANNUAL_REPORT_SECTIONS.smcDecisions,
                    },
                  ].map((item) => (
                    <div
                      key={item.title}
                      className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5"
                    >
                      <h4 className="font-bold text-sm text-[#7C1D26]">{item.title}</h4>
                      <p className="mt-2 text-xs text-slate-600 leading-relaxed">{item.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Document Verification Preview Modal */}
      {selectedDoc && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="doc-modal-title"
          onClick={() => setSelectedDoc(null)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-8 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold text-emerald-700 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>{selectedDoc.status} · CBSE Appendix IX</span>
                </p>
                <h4 id="doc-modal-title" className="mt-1.5 text-lg font-bold text-[#7C1D26]">
                  {selectedDoc.title}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setSelectedDoc(null)}
                aria-label="Close document dialog"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <dl className="mt-5 space-y-3 text-sm bg-slate-50 rounded-xl p-4 border border-slate-200/80">
              <div>
                <dt className="text-xs text-slate-500">Issuing Authority</dt>
                <dd className="font-medium text-slate-800">{selectedDoc.authority}</dd>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <dt className="text-xs text-slate-500">Reference Number</dt>
                  <dd className="font-mono text-xs font-semibold text-[#7C1D26] tabular-nums mt-0.5 break-all">
                    {selectedDoc.referenceNo}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Validity</dt>
                  <dd className="font-medium text-slate-800 text-xs mt-0.5">
                    {selectedDoc.validUntil}
                  </dd>
                </div>
              </div>
              <div>
                <dt className="text-xs text-slate-500">Document Scope</dt>
                <dd className="text-slate-600 text-xs leading-relaxed mt-0.5">
                  {selectedDoc.summary}
                </dd>
              </div>
            </dl>

            <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setSelectedDoc(null)}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Close
              </button>
              {selectedDoc.fileUrl ? (
                <a
                  href={selectedDoc.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#7C1D26] hover:bg-[#4E1016] text-white text-xs font-semibold"
                >
                  <ExternalLink className="w-4 h-4" aria-hidden="true" />
                  <span>Open / Download Uploaded PDF</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => handleDownloadRecord(selectedDoc)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#7C1D26] hover:bg-[#4E1016] text-white text-xs font-semibold cursor-pointer"
                >
                  <Download className="w-4 h-4" aria-hidden="true" />
                  <span>Download Verification Summary</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Sample Transfer Certificate (TC Proforma) Modal */}
      {sampleTcModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="sample-tc-modal-title"
          onClick={() => setSampleTcModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-2xl w-full p-5 sm:p-8 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                <p className="text-xs font-semibold text-emerald-700">
                  CBSE Sample Transfer Certificate Proforma · Affiliation No.{' '}
                  {SCHOOL_INFO.affiliationNo}
                </p>
                <h4 id="sample-tc-modal-title" className="mt-1 text-lg font-bold text-[#7C1D26]">
                  {SCHOOL_INFO.name} — Sample TC Format
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  School Code: {SCHOOL_INFO.schoolCode} · UDISE: {SCHOOL_INFO.udiseCode} ·{' '}
                  {SCHOOL_INFO.addressShort}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSampleTcModalOpen(false)}
                aria-label="Close sample TC dialog"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs sm:text-sm">
                <tbody className="divide-y divide-slate-100">
                  {SAMPLE_TC_FIELDS.map((field) => (
                    <tr key={field.sl}>
                      <td className="py-2 pr-3 font-mono text-slate-400 w-10">{field.sl}</td>
                      <td className="py-2 pr-4 font-semibold text-slate-800 w-1/2">
                        {field.label}
                      </td>
                      <td className="py-2 text-slate-600">{field.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
              <span>Signature of Class Teacher / Clerk · Signature of Principal with Seal</span>
              <button
                type="button"
                onClick={() => setSampleTcModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#7C1D26] text-white font-semibold cursor-pointer"
              >
                Close Sample Format
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Inspection Video / Walkthrough Summary Modal */}
      {inspectionModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="inspection-modal-title"
          onClick={() => setInspectionModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <h4 id="inspection-modal-title" className="text-lg font-bold text-[#7C1D26]">
                Campus Inspection Walkthrough
              </h4>
              <button
                type="button"
                onClick={() => setInspectionModalOpen(false)}
                aria-label="Close inspection dialog"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">
              Parents and CBSE officials can view our campus classrooms, composite science &amp;
              computer laboratories, library, sanitation blocks, and sports playground in person
              Monday through Saturday between 8:00 AM and 2:30 PM, or request the full
              uninterrupted inspection video link directly from{' '}
              <a
                href={`mailto:${SCHOOL_INFO.email}`}
                className="font-semibold text-[#7C1D26] underline"
              >
                {SCHOOL_INFO.email}
              </a>
              .
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <a
                href="#gallery"
                onClick={() => setInspectionModalOpen(false)}
                className="px-4 py-2.5 rounded-xl bg-[#7C1D26] text-white text-xs font-semibold"
              >
                Browse Campus Photo Gallery
              </a>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
