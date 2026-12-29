import { useState, type ChangeEvent, type FormEvent } from 'react';
import { FileText, Plus, Save, Trash2 } from 'lucide-react';
import type { MandatoryDisclosureData } from '../data/schoolData';
import {
  formatFileSize,
  formatUploadLimitLabel,
  preparePdfForUpload,
  type MaxUploadSizeKb,
} from '../lib/fileUpload';
import { auth, syncDisclosureToFirestore } from '../lib/firebase';
import {
  getSavedDriveBridgeConfig,
  uploadFileViaAppsScriptBrowser,
} from '../lib/driveUpload';

interface DisclosureEditorProps {
  initialData: MandatoryDisclosureData;
  authToken: string;
  maxUploadSizeKb: MaxUploadSizeKb;
  googleAppsScriptUrl?: string;
  driveArchiveFolderUrl?: string;
  onSaved: (updated: MandatoryDisclosureData) => Promise<void>;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

type EditorSubTab = 'A' | 'B' | 'C' | 'D' | 'E';

export function DisclosureEditor({
  initialData,
  authToken,
  maxUploadSizeKb,
  googleAppsScriptUrl,
  driveArchiveFolderUrl,
  onSaved,
  onNotify,
}: DisclosureEditorProps) {
  const [subTab, setSubTab] = useState<EditorSubTab>('A');
  const [form, setForm] = useState<MandatoryDisclosureData>(() =>
    structuredClone(initialData)
  );
  const [saving, setSaving] = useState(false);
  const [uploadingDocIdx, setUploadingDocIdx] = useState<number | null>(null);

  async function handlePdfUpload(idx: number, e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingDocIdx(idx);
    try {
      const { dataUrl, sizeBytes } = await preparePdfForUpload(file, maxUploadSizeKb);
      let uploadedUrl = '';
      let storage: 'google_drive' | 'local' = 'local';
      let warning: string | undefined;

      try {
        const res = await fetch('/api/admin/upload-pdf', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            dataUrl,
            prefix: `cbse_doc_${idx + 1}`,
            category: 'disclosure_pdf',
          }),
        });
        if (res.status === 404 || res.status === 405) {
          throw new Error('STATIC_HOSTING');
        }
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'PDF upload failed.');
        uploadedUrl = data.url;
        storage = data.storage === 'google_drive' ? 'google_drive' : 'local';
        warning = data.warning;
      } catch (serverErr) {
        const msg = serverErr instanceof Error ? serverErr.message : '';
        if (msg === 'STATIC_HOSTING' || msg.includes('Failed to fetch')) {
          const saved = getSavedDriveBridgeConfig();
          const hookUrl = (googleAppsScriptUrl || saved.googleAppsScriptUrl || '').trim();
          const folderUrl = (driveArchiveFolderUrl || saved.driveArchiveFolderUrl || '').trim();
          const driveRes = await uploadFileViaAppsScriptBrowser({
            appsScriptUrl: hookUrl,
            driveArchiveFolderUrl: folderUrl,
            dataUrl,
            prefix: `cbse_doc_${idx + 1}`,
            category: 'disclosure_pdf',
          });
          uploadedUrl = driveRes.url;
          storage = 'google_drive';
        } else {
          throw serverErr;
        }
      }

      setForm((prev) => {
        const docs = [...prev.documents];
        docs[idx] = { ...docs[idx], fileUrl: uploadedUrl };
        return { ...prev, documents: docs };
      });
      if (storage === 'google_drive') {
        onNotify(
          `PDF saved directly to your Google Drive folder (${formatFileSize(sizeBytes)}). Click Save Mandatory Disclosure to publish.`
        );
      } else {
        onNotify(
          warning
            ? `PDF uploaded locally (${warning}). Click Save Mandatory Disclosure to publish.`
            : `Official PDF uploaded (${formatFileSize(sizeBytes)} · within ${formatUploadLimitLabel(maxUploadSizeKb)} limit). Click Save Mandatory Disclosure to publish.`
        );
      }
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'PDF upload failed.', 'error');
    } finally {
      setUploadingDocIdx(null);
      e.target.value = '';
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      let savedDisclosure: MandatoryDisclosureData = form;
      let savedToServer = false;
      let savedToCloud = false;

      // 1. Save to Node.js backend if running on a Node.js server
      try {
        const res = await fetch('/api/admin/disclosure', {
          method: 'PUT',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify(form),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.disclosure) {
            savedDisclosure = data.disclosure;
          }
          savedToServer = true;
        } else if (res.status !== 404 && res.status !== 405) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.error || 'Failed to save disclosure.');
        }
      } catch (err) {
        if (err instanceof Error && !err.message.includes('Failed to fetch')) {
          throw err;
        }
      }

      // 2. Sync compact JSON + Google Drive links to Firebase Firestore (fast static .in hosting)
      if (auth.currentUser) {
        await syncDisclosureToFirestore(savedDisclosure);
        savedToCloud = true;
      }

      if (!savedToServer && !savedToCloud) {
        throw new Error(
          'Sign in with Google Admin in the Sync & Settings tab to save directly to Firebase.'
        );
      }

      setForm(structuredClone(savedDisclosure));
      await onSaved(savedDisclosure);
      onNotify(
        savedToCloud && savedToServer
          ? 'Saved live on website and synced to Firebase Firestore!'
          : savedToCloud
          ? 'Saved live to Firebase Firestore for scajaunpur.in!'
          : 'Mandatory Public Disclosure updated live on website! (Sign in to Google Admin in Sync tab to mirror to Firebase.)'
      );
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Save failed.', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h3 className="text-base font-bold text-[#7C1D26]">
            Edit CBSE Mandatory Public Disclosure (Appendix IX)
          </h3>
          <p className="text-xs text-slate-600 mt-0.5">
            Update any row in Sections A–E or upload official scanned PDFs (max{' '}
            {formatUploadLimitLabel(maxUploadSizeKb)} per file — configurable in Sync &amp; Settings).
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F59E0B] hover:bg-amber-400 text-[#4E1016] font-bold text-xs sm:text-sm cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <Save className="w-4 h-4" aria-hidden="true" />
          <span>{saving ? 'Saving Disclosure...' : 'Save Mandatory Disclosure'}</span>
        </button>
      </div>

      {/* Sub-Tabs A..E */}
      <div className="flex flex-nowrap overflow-x-auto sm:flex-wrap gap-1.5 p-1 bg-slate-100 rounded-xl w-full sm:w-fit">
        {[
          { id: 'A' as const, label: 'A. General Info' },
          { id: 'B' as const, label: 'B. Documents & PDFs' },
          { id: 'C' as const, label: 'C. Fees, Results & Committees' },
          { id: 'D' as const, label: 'D. Staff' },
          { id: 'E' as const, label: 'E. Infrastructure' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSubTab(t.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer whitespace-nowrap shrink-0 ${
              subTab === t.id
                ? 'bg-[#7C1D26] text-white'
                : 'text-slate-700 hover:bg-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* SECTION A */}
      {subTab === 'A' && (
        <div className="space-y-3">
          {form.general.map((row, idx) => (
            <div
              key={idx}
              className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/50 items-center"
            >
              <input
                type="text"
                value={row.info}
                onChange={(e) => {
                  const next = [...form.general];
                  next[idx] = { ...row, info: e.target.value };
                  setForm({ ...form, general: next });
                }}
                placeholder="Field Label"
                className="sm:col-span-4 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
              />
              <input
                type="text"
                value={row.details}
                onChange={(e) => {
                  const next = [...form.general];
                  next[idx] = { ...row, details: e.target.value };
                  setForm({ ...form, general: next });
                }}
                placeholder="Official Details"
                className="sm:col-span-7 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
              />
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    general: form.general.filter((_, i) => i !== idx),
                  })
                }
                aria-label="Remove row"
                className="sm:col-span-1 p-2 text-red-600 hover:bg-red-50 rounded-lg justify-self-end cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              setForm({
                ...form,
                general: [
                  ...form.general,
                  { slNo: form.general.length + 1, info: '', details: '' },
                ],
              })
            }
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7C1D26] hover:underline cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add General Info Row</span>
          </button>
        </div>
      )}

      {/* SECTION B */}
      {subTab === 'B' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-950 leading-relaxed">
            <strong>Best for fast .in website:</strong> Keep heavy PDFs &amp; scanned certificates
            in <strong>Google Drive</strong> (set sharing to <em>Anyone with the link → Viewer</em>)
            and paste the link in each row below. Only lightweight metadata is stored in Firebase so
            your site loads fast and stays well within free quota.
          </div>
          {form.documents.map((doc, idx) => (
            <div
              key={idx}
              className="rounded-xl border border-slate-200 p-4 bg-slate-50/50 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono font-bold text-[#7C1D26]">
                  Document #{idx + 1}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      documents: form.documents.filter((_, i) => i !== idx),
                    })
                  }
                  className="text-xs text-red-600 hover:underline cursor-pointer"
                >
                  Remove
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={doc.title}
                  onChange={(e) => {
                    const next = [...form.documents];
                    next[idx] = { ...doc, title: e.target.value };
                    setForm({ ...form, documents: next });
                  }}
                  placeholder="Document Title"
                  className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
                />
                <input
                  type="text"
                  value={doc.authority}
                  onChange={(e) => {
                    const next = [...form.documents];
                    next[idx] = { ...doc, authority: e.target.value };
                    setForm({ ...form, documents: next });
                  }}
                  placeholder="Issuing Authority"
                  className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={doc.referenceNo}
                  onChange={(e) => {
                    const next = [...form.documents];
                    next[idx] = { ...doc, referenceNo: e.target.value };
                    setForm({ ...form, documents: next });
                  }}
                  placeholder="Reference / Cert No."
                  className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-mono"
                />
                <input
                  type="text"
                  value={doc.validUntil}
                  onChange={(e) => {
                    const next = [...form.documents];
                    next[idx] = { ...doc, validUntil: e.target.value };
                    setForm({ ...form, documents: next });
                  }}
                  placeholder="Valid Until"
                  className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                />
                <input
                  type="text"
                  value={doc.status}
                  onChange={(e) => {
                    const next = [...form.documents];
                    next[idx] = { ...doc, status: e.target.value };
                    setForm({ ...form, documents: next });
                  }}
                  placeholder="Status (e.g. Active)"
                  className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                <label className="sm:col-span-5 inline-flex items-center gap-2 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-[#7C1D26] cursor-pointer hover:bg-slate-50">
                  <FileText className="w-4 h-4 shrink-0" />
                  <span>
                    {uploadingDocIdx === idx
                      ? 'Uploading PDF...'
                      : doc.fileUrl
                      ? 'Replace Official PDF'
                      : 'Upload Official PDF (.pdf)'}
                  </span>
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={(e) => handlePdfUpload(idx, e)}
                    className="hidden"
                  />
                </label>
                <input
                  type="text"
                  value={doc.fileUrl || ''}
                  onChange={(e) => {
                    const next = [...form.documents];
                    next[idx] = { ...doc, fileUrl: e.target.value };
                    setForm({ ...form, documents: next });
                  }}
                  placeholder="Or paste PDF link (optional)"
                  className="sm:col-span-7 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-mono"
                />
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              setForm({
                ...form,
                documents: [
                  ...form.documents,
                  {
                    slNo: form.documents.length + 1,
                    title: '',
                    authority: '',
                    referenceNo: '',
                    validUntil: '',
                    status: 'Verified Record',
                    summary: '',
                    fileUrl: '',
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7C1D26] hover:underline cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add CBSE Document Row</span>
          </button>
        </div>
      )}

      {/* SECTION C */}
      {subTab === 'C' && (
        <div className="space-y-8">
          {/* Fee Structure */}
          <div className="space-y-2.5">
            <h4 className="text-sm font-bold text-[#7C1D26]">C1. Fee Structure Rows</h4>
            {form.feeStructure.map((fee, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50/50 items-center"
              >
                <input
                  type="text"
                  value={fee.wing}
                  onChange={(e) => {
                    const next = [...form.feeStructure];
                    next[idx] = { ...fee, wing: e.target.value };
                    setForm({ ...form, feeStructure: next });
                  }}
                  placeholder="Class Wing"
                  className="sm:col-span-5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
                />
                <input
                  type="text"
                  value={fee.admissionFee}
                  onChange={(e) => {
                    const next = [...form.feeStructure];
                    next[idx] = { ...fee, admissionFee: e.target.value };
                    setForm({ ...form, feeStructure: next });
                  }}
                  placeholder="Admission Fee"
                  className="sm:col-span-2 px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                />
                <input
                  type="text"
                  value={fee.monthlyTuition}
                  onChange={(e) => {
                    const next = [...form.feeStructure];
                    next[idx] = { ...fee, monthlyTuition: e.target.value };
                    setForm({ ...form, feeStructure: next });
                  }}
                  placeholder="Monthly"
                  className="sm:col-span-2 px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                />
                <input
                  type="text"
                  value={fee.annualCharges}
                  onChange={(e) => {
                    const next = [...form.feeStructure];
                    next[idx] = { ...fee, annualCharges: e.target.value };
                    setForm({ ...form, feeStructure: next });
                  }}
                  placeholder="Annual"
                  className="sm:col-span-2 px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                />
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      feeStructure: form.feeStructure.filter((_, i) => i !== idx),
                    })
                  }
                  className="sm:col-span-1 p-2 text-red-600 hover:bg-red-50 rounded-lg justify-self-end cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Board Results */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="text-sm font-bold text-[#7C1D26]">
                  C2. Board Results (Class X &amp; Class XII)
                </h4>
                <p className="text-[11px] text-slate-500">
                  Tip: Label separately like &ldquo;2025–26 (Class X)&rdquo; and &ldquo;2025–26 (Class XII)&rdquo;
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    boardResults: [
                      {
                        year: '2025–26 (Class XII)',
                        appeared: 50,
                        passed: 50,
                        passPct: '100%',
                        highestPct: '95%',
                        distinctions: 15,
                      },
                      ...form.boardResults,
                    ],
                  })
                }
                className="text-xs font-semibold text-[#7C1D26] hover:underline cursor-pointer"
              >
                + Add Result Row
              </button>
            </div>
            {form.boardResults.map((res, idx) => (
              <div
                key={idx}
                className="grid grid-cols-2 sm:grid-cols-7 gap-2 p-3 rounded-xl border border-slate-200 bg-slate-50/50 items-center"
              >
                <input
                  type="text"
                  value={res.year}
                  onChange={(e) => {
                    const next = [...form.boardResults];
                    next[idx] = { ...res, year: e.target.value };
                    setForm({ ...form, boardResults: next });
                  }}
                  placeholder="e.g. 2025–26 (Class X)"
                  className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
                />
                <input
                  type="number"
                  value={res.appeared}
                  onChange={(e) => {
                    const next = [...form.boardResults];
                    next[idx] = { ...res, appeared: Number(e.target.value) };
                    setForm({ ...form, boardResults: next });
                  }}
                  placeholder="Appeared"
                  className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                />
                <input
                  type="number"
                  value={res.passed}
                  onChange={(e) => {
                    const next = [...form.boardResults];
                    next[idx] = { ...res, passed: Number(e.target.value) };
                    setForm({ ...form, boardResults: next });
                  }}
                  placeholder="Passed"
                  className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                />
                <input
                  type="text"
                  value={res.passPct}
                  onChange={(e) => {
                    const next = [...form.boardResults];
                    next[idx] = { ...res, passPct: e.target.value };
                    setForm({ ...form, boardResults: next });
                  }}
                  placeholder="Pass %"
                  className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                />
                <input
                  type="text"
                  value={res.highestPct}
                  onChange={(e) => {
                    const next = [...form.boardResults];
                    next[idx] = { ...res, highestPct: e.target.value };
                    setForm({ ...form, boardResults: next });
                  }}
                  placeholder="Topper %"
                  className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                />
                <input
                  type="number"
                  value={res.distinctions}
                  onChange={(e) => {
                    const next = [...form.boardResults];
                    next[idx] = { ...res, distinctions: Number(e.target.value) };
                    setForm({ ...form, boardResults: next });
                  }}
                  placeholder="75%+"
                  className="px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                />
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      boardResults: form.boardResults.filter((_, i) => i !== idx),
                    })
                  }
                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg justify-self-end cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Academic Calendar (C3) */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-bold text-[#7C1D26]">C3. Annual Academic Calendar</h4>
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    academicCalendar: [
                      ...form.academicCalendar,
                      { period: '', milestone: '' },
                    ],
                  })
                }
                className="text-xs font-semibold text-[#7C1D26] hover:underline cursor-pointer"
              >
                + Add Event
              </button>
            </div>
            {form.academicCalendar.map((item, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 p-3 rounded-xl border border-slate-200 bg-slate-50/50 items-center"
              >
                <input
                  type="text"
                  value={item.period}
                  onChange={(e) => {
                    const next = [...form.academicCalendar];
                    next[idx] = { ...item, period: e.target.value };
                    setForm({ ...form, academicCalendar: next });
                  }}
                  placeholder="Month / Period (e.g. April)"
                  className="sm:col-span-4 px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
                />
                <input
                  type="text"
                  value={item.milestone}
                  onChange={(e) => {
                    const next = [...form.academicCalendar];
                    next[idx] = { ...item, milestone: e.target.value };
                    setForm({ ...form, academicCalendar: next });
                  }}
                  placeholder="Academic Milestone / Exam"
                  className="sm:col-span-7 px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                />
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      academicCalendar: form.academicCalendar.filter((_, i) => i !== idx),
                    })
                  }
                  aria-label="Remove calendar event"
                  className="sm:col-span-1 p-2 text-red-600 hover:bg-red-50 rounded-lg justify-self-end cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          {/* SMC & PTA */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-[#7C1D26]">C4. SMC Members</h4>
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      smcMembers: [...form.smcMembers, { name: '', role: '' }],
                    })
                  }
                  className="text-xs font-semibold text-[#7C1D26] hover:underline cursor-pointer"
                >
                  + Add Member
                </button>
              </div>
              {form.smcMembers.map((m, idx) => (
                <div key={idx} className="flex gap-2 items-center">
                  <input
                    type="text"
                    value={m.name}
                    onChange={(e) => {
                      const next = [...form.smcMembers];
                      next[idx] = { ...m, name: e.target.value };
                      setForm({ ...form, smcMembers: next });
                    }}
                    placeholder="Name"
                    className="flex-1 px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                  />
                  <input
                    type="text"
                    value={m.role}
                    onChange={(e) => {
                      const next = [...form.smcMembers];
                      next[idx] = { ...m, role: e.target.value };
                      setForm({ ...form, smcMembers: next });
                    }}
                    placeholder="Role"
                    className="flex-1 px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        smcMembers: form.smcMembers.filter((_, i) => i !== idx),
                      })
                    }
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-bold text-[#7C1D26]">C5. PTA Members</h4>
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      ptaMembers: [...form.ptaMembers, { name: '', role: '' }],
                    })
                  }
                  className="text-xs font-semibold text-[#7C1D26] hover:underline cursor-pointer"
                >
                  + Add Member
                </button>
              </div>
              {form.ptaMembers.map((m, idx) => (
                <div key={idx} className="flex gap-2 items-center">
                  <input
                    type="text"
                    value={m.name}
                    onChange={(e) => {
                      const next = [...form.ptaMembers];
                      next[idx] = { ...m, name: e.target.value };
                      setForm({ ...form, ptaMembers: next });
                    }}
                    placeholder="Name"
                    className="flex-1 px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                  />
                  <input
                    type="text"
                    value={m.role}
                    onChange={(e) => {
                      const next = [...form.ptaMembers];
                      next[idx] = { ...m, role: e.target.value };
                      setForm({ ...form, ptaMembers: next });
                    }}
                    placeholder="Role"
                    className="flex-1 px-2.5 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        ptaMembers: form.ptaMembers.filter((_, i) => i !== idx),
                      })
                    }
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SECTION D */}
      {subTab === 'D' && (
        <div className="space-y-3">
          {form.staff.map((row, idx) => (
            <div
              key={idx}
              className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/50 items-center"
            >
              <input
                type="text"
                value={row.information}
                onChange={(e) => {
                  const next = [...form.staff];
                  next[idx] = { ...row, information: e.target.value };
                  setForm({ ...form, staff: next });
                }}
                className="sm:col-span-5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
              />
              <input
                type="text"
                value={row.details}
                onChange={(e) => {
                  const next = [...form.staff];
                  next[idx] = { ...row, details: e.target.value };
                  setForm({ ...form, staff: next });
                }}
                className="sm:col-span-6 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
              />
              <button
                type="button"
                onClick={() =>
                  setForm({ ...form, staff: form.staff.filter((_, i) => i !== idx) })
                }
                className="sm:col-span-1 p-2 text-red-600 hover:bg-red-50 rounded-lg justify-self-end cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              setForm({
                ...form,
                staff: [
                  ...form.staff,
                  { slNo: form.staff.length + 1, information: '', details: '' },
                ],
              })
            }
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7C1D26] hover:underline cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Staff Row</span>
          </button>
        </div>
      )}

      {/* SECTION E */}
      {subTab === 'E' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 p-4 bg-slate-50/50">
            <label className="block text-xs font-bold text-[#7C1D26] mb-1.5">
              Official Campus Inspection YouTube Video URL (Optional)
            </label>
            <input
              type="url"
              value={form.inspectionVideoUrl || ''}
              onChange={(e) =>
                setForm({ ...form, inspectionVideoUrl: e.target.value })
              }
              placeholder="https://www.youtube.com/watch?v=..."
              className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
            />
          </div>

          {form.infrastructure.map((row, idx) => (
            <div
              key={idx}
              className="grid grid-cols-1 sm:grid-cols-12 gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/50 items-center"
            >
              <input
                type="text"
                value={row.information}
                onChange={(e) => {
                  const next = [...form.infrastructure];
                  next[idx] = { ...row, information: e.target.value };
                  setForm({ ...form, infrastructure: next });
                }}
                className="sm:col-span-5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold"
              />
              <input
                type="text"
                value={row.details}
                onChange={(e) => {
                  const next = [...form.infrastructure];
                  next[idx] = { ...row, details: e.target.value };
                  setForm({ ...form, infrastructure: next });
                }}
                className="sm:col-span-6 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
              />
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    infrastructure: form.infrastructure.filter((_, i) => i !== idx),
                  })
                }
                className="sm:col-span-1 p-2 text-red-600 hover:bg-red-50 rounded-lg justify-self-end cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </form>
  );
}
