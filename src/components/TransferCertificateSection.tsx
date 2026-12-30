import { useState, type FormEvent } from 'react';
import { CheckCircle2, ExternalLink, FileCheck2, FileText, Printer, Search, ShieldAlert, X } from 'lucide-react';
import { isSafeAssetUrl, SCHOOL_INFO, type TransferCertificate } from '../data/schoolData';
import { isStaticHostResponse } from '../lib/apiFallback';
import { lookupTcFromFirestore } from '../lib/firebase';

const SAMPLE_TC_PROFORMA = [
  { label: '1. Name of Pupil', value: '[Student Full Name — As per School Register]' },
  { label: "2. Father's / Mother's Name", value: '[Parents Full Name]' },
  { label: '3. Nationality & Date of Birth', value: 'Indian · [DD/MM/YYYY]' },
  { label: '4. Class in which Pupil Last Studied', value: '[Class & Stream]' },
  { label: '5. School / Board Annual Exam Result', value: '[Passed / Promoted to Next Class]' },
  { label: '6. Whether Qualified for Promotion', value: 'Yes / Promoted' },
  { label: '7. Dues Cleared & General Conduct', value: 'All School Dues Paid · Good Conduct' },
  { label: '8. Date of Issue & Signature', value: '[DD/MM/YYYY] · Principal Seal (SCA Jaunpur)' },
];

interface TransferCertificateSectionProps {
  onOpenAdminTc?: () => void;
}

export function TransferCertificateSection({
  onOpenAdminTc,
}: TransferCertificateSectionProps) {
  const [query, setQuery] = useState('');
  const [issueDate, setIssueDate] = useState('');
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [results, setResults] = useState<TransferCertificate[]>([]);
  const [sampleModalOpen, setSampleModalOpen] = useState(false);

  async function runSearch(searchTerm: string, dateFilter: string) {
    setErrorMsg(null);
    const trimmed = searchTerm.trim();
    if (!trimmed) {
      setErrorMsg('Please enter an Admission Number, TC Number, or Student Name.');
      return;
    }

    setLoading(true);
    try {
      const params = new URLSearchParams({ q: trimmed });
      if (dateFilter) params.set('issueDate', dateFilter);

      const res = await fetch(`/api/tc/search?${params.toString()}`).catch(() => null);
      if (res && res.ok && !isStaticHostResponse(res)) {
        const data = await res.json();
        setResults(Array.isArray(data.records) ? data.records : []);
        setHasSearched(true);
        return;
      }

      // Serverless Vercel/Netlify fallback: exact-match Firestore lookup (no list scraping)
      const cloudRecords = await lookupTcFromFirestore(trimmed, dateFilter || undefined);
      setResults(cloudRecords);
      setHasSearched(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to verify TC right now.');
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    runSearch(query, issueDate);
  }

  function handlePrintSlip(tc: TransferCertificate) {
    const win = window.open('', '_blank', 'width=760,height=640');
    if (!win) {
      window.print();
      return;
    }
    const safe = (v: string) =>
      v.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    win.document.write(`<!doctype html>
<html>
<head>
<title>Verified TC - ${safe(tc.admissionNo)}</title>
<style>
  body { font-family: Arial, sans-serif; padding: 36px; color: #0f172a; }
  .box { border: 2px solid #7C1D26; padding: 28px; border-radius: 12px; max-width: 680px; margin: 0 auto; }
  h1 { color: #7C1D26; margin: 0 0 4px; font-size: 22px; }
  p.sub { margin: 0 0 18px; color: #475569; font-size: 13px; }
  table { width: 100%; border-collapse: collapse; margin-top: 12px; }
  td { padding: 9px 10px; border-bottom: 1px solid #e2e8f0; font-size: 14px; }
  td.lbl { font-weight: 600; color: #334155; width: 42%; }
  .badge { display: inline-block; padding: 4px 10px; border-radius: 6px; background: #ecfdf5; color: #065f46; font-weight: 700; font-size: 12px; }
  .foot { margin-top: 24px; font-size: 12px; color: #64748b; display: flex; justify-content: space-between; }
</style>
</head>
<body>
  <div class="box">
    <h1>${safe(SCHOOL_INFO.name)}</h1>
    <p class="sub">${safe(SCHOOL_INFO.addressFull)} · CBSE Affiliation No. ${safe(SCHOOL_INFO.affiliationNo)} · School Code ${safe(SCHOOL_INFO.schoolCode)}</p>
    <span class="badge">TRANSFER CERTIFICATE RECORD · ${safe(tc.status.toUpperCase())}</span>
    <table>
      <tr><td class="lbl">Admission Number</td><td>${safe(tc.admissionNo)}</td></tr>
      <tr><td class="lbl">Transfer Certificate No.</td><td>${safe(tc.tcNo)}</td></tr>
      <tr><td class="lbl">Student Name</td><td>${safe(tc.studentName)}</td></tr>
      <tr><td class="lbl">Father's Name</td><td>${safe(tc.fatherName || '—')}</td></tr>
      <tr><td class="lbl">Mother's Name</td><td>${safe(tc.motherName || '—')}</td></tr>
      <tr><td class="lbl">Date of Birth</td><td>${safe(tc.dob || '—')}</td></tr>
      <tr><td class="lbl">Last Class Studied</td><td>${safe(tc.classLeft)}</td></tr>
      <tr><td class="lbl">Academic Session</td><td>${safe(tc.session)}</td></tr>
      <tr><td class="lbl">Date of Issue</td><td>${safe(tc.issueDate)}</td></tr>
      <tr><td class="lbl">Remarks</td><td>${safe(tc.remarks || '—')}</td></tr>
    </table>
    <div class="foot">
      <span>Verified via scajaunpur.in Portal</span>
      <span>Principal: ${safe(SCHOOL_INFO.principalName)}</span>
    </div>
  </div>
  <script>window.print();</script>
</body>
</html>`);
    win.document.close();
  }

  return (
    <section id="tc-verify" className="py-16 sm:py-24 bg-white border-t border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Column: Search Panel */}
          <div className="lg:col-span-5">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#7C1D26]">
              <FileCheck2 className="w-4 h-4 text-amber-600" aria-hidden="true" />
              <span>Online Student Record · CBSE Compliance</span>
            </div>
            <h2 className="mt-2.5 text-3xl sm:text-4xl font-bold text-[#3B0A11] tracking-tight">
              Transfer Certificate Verification
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
              Parents and admitting schools can verify genuine Transfer Certificates issued by{' '}
              {SCHOOL_INFO.name} using Admission Number, TC Number, or Student Name.
            </p>

            <form
              onSubmit={handleSubmit}
              className="mt-6 rounded-xl border border-slate-200 bg-[#FAF9F6] p-5 sm:p-6 space-y-4"
            >
              <div>
                <label
                  htmlFor="tc-search-query"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Admission No. / TC No. / Student Name
                </label>
                <input
                  id="tc-search-query"
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="e.g. SCA-1042 or Utkarsh"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#7C1D26]"
                />
              </div>

              <div>
                <label
                  htmlFor="tc-issue-date"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Date of Issue (Optional)
                </label>
                <input
                  id="tc-issue-date"
                  type="date"
                  value={issueDate}
                  onChange={(e) => setIssueDate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#7C1D26]"
                />
              </div>

              {errorMsg && (
                <p
                  role="alert"
                  className="text-xs font-medium text-red-700 bg-red-50 px-3 py-2 rounded-lg"
                >
                  {errorMsg}
                </p>
              )}

              <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2.5 sm:gap-3">
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full sm:w-auto sm:flex-1 inline-flex items-center justify-center gap-2 py-3 px-4 rounded-lg bg-[#7C1D26] hover:bg-[#4E1016] text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Search className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{loading ? 'Searching...' : 'Verify TC Record'}</span>
                </button>
                {onOpenAdminTc && (
                  <button
                    type="button"
                    onClick={onOpenAdminTc}
                    className="w-full sm:w-auto py-3 px-4 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-[#7C1D26] cursor-pointer whitespace-nowrap"
                  >
                    Admin TC Update
                  </button>
                )}
              </div>

              <div className="pt-2 border-t border-slate-200/80 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span>Quick test sample:</span>
                {['SCA-1042', 'SCA-0918', 'SCA-1105'].map((sample) => (
                  <button
                    key={sample}
                    type="button"
                    onClick={() => {
                      setQuery(sample);
                      setIssueDate('');
                      runSearch(sample, '');
                    }}
                    className="font-mono font-semibold text-[#7C1D26] hover:underline cursor-pointer"
                  >
                    {sample}
                  </button>
                ))}
              </div>
            </form>
          </div>

          {/* Right Column: Verification Result Display */}
          <div className="lg:col-span-7">
            {!hasSearched ? (
              <div className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-8 sm:p-10 text-center">
                <FileCheck2 className="w-10 h-10 text-[#7C1D26]/40 mx-auto mb-3" aria-hidden="true" />
                <h3 className="text-lg font-bold text-[#3B0A11]">
                  Instant Digital TC Verification
                </h3>
                <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                  Enter the student&apos;s Admission Number (such as{' '}
                  <span className="font-mono font-semibold text-[#7C1D26]">SCA-1042</span>) to
                  inspect official Transfer Certificate details and print a verification slip.
                </p>
                <button
                  type="button"
                  onClick={() => setSampleModalOpen(true)}
                  className="mt-5 inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[#7C1D26]/25 bg-white hover:bg-[#7C1D26] hover:text-white text-xs font-semibold text-[#7C1D26] transition-colors cursor-pointer"
                >
                  <FileText className="w-4 h-4" aria-hidden="true" />
                  <span>View Sample TC Format (CBSE Proforma)</span>
                </button>
              </div>
            ) : results.length === 0 ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-8 text-center">
                <ShieldAlert className="w-10 h-10 text-amber-600 mx-auto mb-3" aria-hidden="true" />
                <h3 className="text-lg font-bold text-slate-900">No Matching TC Record Found</h3>
                <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
                  Please check the Admission Number or clear the Date of Issue filter. For old
                  manual records, contact the school office at{' '}
                  <a href={SCHOOL_INFO.phoneHref} className="font-semibold text-[#7C1D26] underline">
                    {SCHOOL_INFO.phoneDisplay}
                  </a>
                  .
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {results.map((tc) => (
                  <article
                    key={tc.id}
                    className="rounded-xl border border-slate-200 bg-white p-5 sm:p-7 min-w-0"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-100">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                          <span>
                            {tc.status === 'Cancelled'
                              ? 'Cancelled Record'
                              : 'Verified Transfer Certificate'}
                          </span>
                        </div>
                        <h3 className="mt-1 text-xl font-bold text-[#7C1D26] break-words">
                          {tc.studentName}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5 tabular-nums break-words">
                          Admission No: <span className="font-mono font-semibold">{tc.admissionNo}</span> ·
                          TC No: <span className="font-mono font-semibold">{tc.tcNo}</span>
                        </p>
                      </div>

                      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 shrink-0 w-full sm:w-auto">
                        {tc.scannedFileUrl && isSafeAssetUrl(tc.scannedFileUrl) && (
                          <a
                            href={tc.scannedFileUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-2 rounded-xl border border-[#7C1D26]/25 bg-white hover:bg-slate-50 text-[#7C1D26] text-xs font-semibold whitespace-nowrap"
                          >
                            <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            <span>View Signed TC Copy</span>
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => handlePrintSlip(tc)}
                          className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 sm:py-2 rounded-xl bg-[#7C1D26] hover:bg-[#4E1016] text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          <Printer className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>Print Verification Slip</span>
                        </button>
                      </div>
                    </div>

                    <dl className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
                      <div>
                        <dt className="text-xs text-slate-500">Father&apos;s Name</dt>
                        <dd className="font-medium text-slate-800">{tc.fatherName || '—'}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-slate-500">Mother&apos;s Name</dt>
                        <dd className="font-medium text-slate-800">{tc.motherName || '—'}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-slate-500">Date of Birth</dt>
                        <dd className="font-medium text-slate-800 tabular-nums">{tc.dob || '—'}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-slate-500">Class Left</dt>
                        <dd className="font-semibold text-[#7C1D26]">{tc.classLeft}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-slate-500">Date of Issue</dt>
                        <dd className="font-medium text-slate-800 tabular-nums">{tc.issueDate}</dd>
                      </div>
                      <div>
                        <dt className="text-xs text-slate-500">Session</dt>
                        <dd className="font-medium text-slate-800 tabular-nums">{tc.session}</dd>
                      </div>
                    </dl>

                    {tc.remarks && (
                      <p className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-600">
                        <span className="font-semibold text-slate-700">Remarks:</span> {tc.remarks}
                      </p>
                    )}
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {sampleModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="tc-sample-proforma-title"
          onClick={() => setSampleModalOpen(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-7 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-3 border-b border-slate-200">
              <div>
                <p className="text-xs font-semibold text-emerald-700">
                  CBSE Affiliation No. {SCHOOL_INFO.affiliationNo} · School Code {SCHOOL_INFO.schoolCode}
                </p>
                <h4 id="tc-sample-proforma-title" className="mt-1 text-lg font-bold text-[#7C1D26]">
                  Sample Transfer Certificate (TC Proforma)
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setSampleModalOpen(false)}
                aria-label="Close sample TC dialog"
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <dl className="mt-4 divide-y divide-slate-100 text-xs sm:text-sm">
              {SAMPLE_TC_PROFORMA.map((item) => (
                <div key={item.label} className="py-2.5 flex flex-col sm:flex-row sm:justify-between gap-1">
                  <dt className="font-semibold text-slate-800">{item.label}</dt>
                  <dd className="text-slate-600 sm:text-right">{item.value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-5 pt-3 border-t border-slate-200 flex justify-end">
              <button
                type="button"
                onClick={() => setSampleModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-[#7C1D26] text-white text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
