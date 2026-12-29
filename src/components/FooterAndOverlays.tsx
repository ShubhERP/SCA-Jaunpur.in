import { useEffect, useState, type FormEvent } from 'react';
import {
  CheckCircle2,
  Clock,
  Facebook,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  X,
  Youtube,
} from 'lucide-react';
import {
  buildInquiryWhatsappUrl,
  ADMISSION_CLASS_OPTIONS,
  SCHOOL_INFO,
  submitAdmissionInquiry,
  toTelHref,
  toWhatsappDigits,
} from '../data/schoolData';
import type { SeoPagePath } from '../data/seoContent';

interface FooterProps {
  admissionSession?: string;
  contactPhone?: string;
  socialLinks?: {
    facebookUrl?: string;
    instagramUrl?: string;
    youtubeUrl?: string;
    xUrl?: string;
    whatsappChannelUrl?: string;
  };
  onNavigate?: (path: SeoPagePath, hash?: string) => void;
  onOpenModal: (preselectedClass?: string) => void;
  onOpenPortal: () => void;
}

export function Footer({
  admissionSession = '2027–28',
  contactPhone,
  socialLinks,
  onNavigate,
  onOpenModal,
  onOpenPortal,
}: FooterProps) {
  const displayPhone = (contactPhone || '').trim() || SCHOOL_INFO.phoneDisplay;
  const displayPhoneHref = toTelHref(displayPhone);
  function handleNav(e: React.MouseEvent<HTMLAnchorElement>, path: SeoPagePath) {
    if (!onNavigate) return;
    e.preventDefault();
    onNavigate(path);
  }
  const fbUrl =
    socialLinks?.facebookUrl !== undefined
      ? socialLinks.facebookUrl.trim()
      : 'https://www.facebook.com/';
  const igUrl =
    socialLinks?.instagramUrl !== undefined
      ? socialLinks.instagramUrl.trim()
      : 'https://www.instagram.com/';
  const ytUrl =
    socialLinks?.youtubeUrl !== undefined
      ? socialLinks.youtubeUrl.trim()
      : 'https://www.youtube.com/';
  const xUrl = (socialLinks?.xUrl || '').trim();
  const waChannelUrl = (socialLinks?.whatsappChannelUrl || '').trim();
  return (
    <footer
      id="contact"
      className="bg-[#3B0A11] text-slate-300 pt-14 sm:pt-16 pb-24 sm:pb-16 border-t border-white/10 overflow-x-clip"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-white/10">
          {/* Brand & Address */}
          <div className="lg:col-span-4">
            <h2 className="text-xl font-bold text-white tracking-tight">
              {SCHOOL_INFO.name}
            </h2>
            <p className="text-xs text-amber-300 font-medium mt-1">
              CBSE Affiliation No. {SCHOOL_INFO.affiliationNo} · School Code {SCHOOL_INFO.schoolCode}
            </p>
            <p className="mt-4 text-sm text-slate-300 leading-relaxed">
              Managed by {SCHOOL_INFO.society}. Offering CBSE-aligned education from Nursery to
              Class XII (Science &amp; Commerce) with safe campus transport and smart learning
              infrastructure.
            </p>

            <div className="mt-5 space-y-3 text-sm">
              <div className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-amber-400 shrink-0 mt-1" aria-hidden="true" />
                <span>{SCHOOL_INFO.addressFull}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                <a href={displayPhoneHref} className="hover:text-white font-medium tabular-nums">
                  {displayPhone}
                </a>
              </div>
              <div className="flex items-center gap-2.5 min-w-0">
                <Mail className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                <a href={`mailto:${SCHOOL_INFO.email}`} className="hover:text-white break-all">
                  {SCHOOL_INFO.email}
                </a>
              </div>
              <div className="flex items-center gap-2.5">
                <Clock className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
                <span>{SCHOOL_INFO.officeTimings}</span>
              </div>
            </div>
          </div>

          {/* Quick Navigation */}
          <div className="lg:col-span-2">
            <h3 className="text-sm font-bold text-white mb-4">Quick Links</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a href="/" onClick={(e) => handleNav(e, '/')} className="hover:text-amber-300 transition-colors">
                  Home
                </a>
              </li>
              <li>
                <a href="/about-school" onClick={(e) => handleNav(e, '/about-school')} className="hover:text-amber-300 transition-colors">
                  About &amp; Leadership
                </a>
              </li>
              <li>
                <a href="/academics" onClick={(e) => handleNav(e, '/academics')} className="hover:text-amber-300 transition-colors">
                  CBSE Academics
                </a>
              </li>
              <li>
                <a href="/facilities" onClick={(e) => handleNav(e, '/facilities')} className="hover:text-amber-300 transition-colors">
                  Campus Facilities
                </a>
              </li>
              <li>
                <a href="/activities-events" onClick={(e) => handleNav(e, '/activities-events')} className="hover:text-amber-300 transition-colors">
                  Activities &amp; Gallery
                </a>
              </li>
              <li>
                <a href="/admissions" onClick={(e) => handleNav(e, '/admissions')} className="text-amber-300 hover:text-amber-200 font-semibold">
                  Admissions ({admissionSession})
                </a>
              </li>
            </ul>
          </div>

          {/* CBSE Mandatory Disclosure & Portals */}
          <div className="lg:col-span-3">
            <h3 className="text-sm font-bold text-white mb-4">CBSE &amp; Portals</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <a href="/mandatory-disclosure" onClick={(e) => handleNav(e, '/mandatory-disclosure')} className="hover:text-amber-300 transition-colors">
                  Mandatory Public Disclosure
                </a>
              </li>
              <li>
                <a href="/transfer-certificate" onClick={(e) => handleNav(e, '/transfer-certificate')} className="hover:text-amber-300 transition-colors">
                  Transfer Certificate Verification
                </a>
              </li>
              <li>
                <a href="/faqs" onClick={(e) => handleNav(e, '/faqs')} className="hover:text-amber-300 transition-colors">
                  Parent Information &amp; FAQs
                </a>
              </li>
              <li>
                <a href="/contact" onClick={(e) => handleNav(e, '/contact')} className="hover:text-amber-300 transition-colors">
                  Contact &amp; Location
                </a>
              </li>
              <li>
                <a
                  href={`mailto:${SCHOOL_INFO.email}?subject=Teaching%20%2F%20Staff%20Application%20-%20SCA%20Jaunpur`}
                  className="hover:text-amber-300 transition-colors"
                >
                  Careers / Join Faculty
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenPortal}
                  className="hover:text-amber-300 transition-colors font-medium cursor-pointer"
                >
                  Admin / Staff / ERP Login
                </button>
              </li>
            </ul>

            {/* Social Links (Managed from Admin Panel -> Branding & Photos) */}
            {(fbUrl || igUrl || ytUrl || xUrl || waChannelUrl) && (
              <div className="mt-6 space-y-3">
                <p className="text-xs font-semibold text-slate-400">Connect with SCA</p>
                <div className="flex flex-wrap items-center gap-2.5">
                  {fbUrl && (
                    <a
                      href={fbUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Suprabhat Children's Academy Facebook"
                      className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
                    >
                      <Facebook className="w-4 h-4" aria-hidden="true" />
                    </a>
                  )}
                  {igUrl && (
                    <a
                      href={igUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Suprabhat Children's Academy Instagram"
                      className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
                    >
                      <Instagram className="w-4 h-4" aria-hidden="true" />
                    </a>
                  )}
                  {ytUrl && (
                    <a
                      href={ytUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Suprabhat Children's Academy YouTube"
                      className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
                    >
                      <Youtube className="w-4 h-4" aria-hidden="true" />
                    </a>
                  )}
                  {xUrl && (
                    <a
                      href={xUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label="Suprabhat Children's Academy on X"
                      className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors"
                    >
                      <svg
                        viewBox="0 0 24 24"
                        className="w-4 h-4 fill-current"
                        aria-hidden="true"
                      >
                        <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                      </svg>
                    </a>
                  )}
                </div>
                {waChannelUrl && (
                  <a
                    href={waChannelUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#10B981]/20 hover:bg-[#10B981]/30 border border-emerald-400/30 text-emerald-200 text-xs font-semibold transition-colors"
                  >
                    <MessageCircle className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                    <span>Follow WhatsApp Channel</span>
                  </a>
                )}
              </div>
            )}
          </div>

          {/* Embedded Google Map */}
          <div className="lg:col-span-3">
            <h3 className="text-sm font-bold text-white mb-4">Campus Location Map</h3>
            <div className="rounded-xl overflow-hidden border border-white/15 bg-slate-800 h-48">
              <iframe
                title="Suprabhat Children's Academy Nayansand Gaurabadshahpur Jaunpur Location"
                src="https://maps.google.com/maps?q=Suprabhat%20Children's%20Academy%20Nayansand%20Gaurabadshahpur%20Jaunpur&t=&z=14&ie=UTF8&iwloc=&output=embed"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="w-full h-full border-0"
              />
            </div>
            <p className="mt-2 text-xs text-slate-400">
              Near Gaurabadshahpur Police Station, Azamgarh–Jaunpur Highway
            </p>
          </div>
        </div>

        {/* Compact Internal Local & Parent Guides Row */}
        <nav
          aria-label="Local & Parent Information Guides"
          className="py-4 border-b border-white/10 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-300"
        >
          <span className="font-semibold text-amber-300">School Guides:</span>
          <a href="/cbse-school-in-jaunpur" onClick={(e) => handleNav(e, '/cbse-school-in-jaunpur')} className="hover:text-white underline-offset-4 hover:underline">
            CBSE School in Jaunpur
          </a>
          <a href="/cbse-school-in-gaurabadshahpur" onClick={(e) => handleNav(e, '/cbse-school-in-gaurabadshahpur')} className="hover:text-white underline-offset-4 hover:underline">
            CBSE School in Gaurabadshahpur
          </a>
          <a href="/why-choose-sca" onClick={(e) => handleNav(e, '/why-choose-sca')} className="hover:text-white underline-offset-4 hover:underline">
            Why Choose SCA
          </a>
          <a href="/admissions" onClick={(e) => handleNav(e, '/admissions')} className="hover:text-white underline-offset-4 hover:underline">
            School Admissions &amp; Fees
          </a>
          <button
            type="button"
            onClick={() => onOpenModal()}
            className="text-amber-300 hover:text-amber-200 font-semibold cursor-pointer"
          >
            Apply Online
          </button>
        </nav>

        <div className="pt-6 pb-2 flex flex-col md:flex-row items-start md:items-center justify-between gap-2.5 text-xs text-slate-400 text-left">
          <p className="pr-14 sm:pr-0">
            © {new Date().getFullYear()} {SCHOOL_INFO.name}, Jaunpur. Managed by{' '}
            {SCHOOL_INFO.society}.
          </p>
          <p className="pr-14 sm:pr-44 md:pr-48">
            Designed &amp; Maintained By:{' '}
            <a
              href="https://shubherp.blogspot.com/?m=1"
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-100 hover:text-[#F59E0B] font-semibold underline underline-offset-2 decoration-amber-400/50 hover:decoration-[#F59E0B] transition-colors"
            >
              Shubham Gaud | ShubhERP ✦
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}

interface AdmissionModalProps {
  open: boolean;
  initialClass?: string;
  onClose: () => void;
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

export function AdmissionModal({
  open,
  initialClass,
  onClose,
  onNotify,
}: AdmissionModalProps) {
  const [studentName, setStudentName] = useState('');
  const [parentName, setParentName] = useState('');
  const [applyingClass, setApplyingClass] = useState(initialClass || 'Nursery');
  const [parentMobile, setParentMobile] = useState('');
  const [villageTown, setVillageTown] = useState('');
  const [inquiryType, setInquiryType] = useState('New Admission + Campus Visit');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedInquiry, setSubmittedInquiry] = useState<{
    referenceId: string;
    studentName: string;
    parentName?: string;
    applyingClass: string;
    parentMobile: string;
    villageTown?: string;
  } | null>(null);

  useEffect(() => {
    if (initialClass && ADMISSION_CLASS_OPTIONS.includes(initialClass)) {
      setApplyingClass(initialClass);
    } else if (initialClass) {
      setApplyingClass('Class IX');
    }
  }, [initialClass]);

  useEffect(() => {
    if (!open) return;
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedStudent = studentName.trim();
    const digitsOnly = parentMobile.replace(/\D/g, '');

    if (trimmedStudent.length < 2) {
      setErrorMsg("Please enter the student's full name.");
      return;
    }
    if (!/^[6-9]\d{9}$/.test(digitsOnly)) {
      setErrorMsg('Please enter a valid 10-digit Indian mobile number.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await submitAdmissionInquiry({
        studentName: trimmedStudent,
        parentName: parentName.trim(),
        applyingClass,
        parentMobile: digitsOnly,
        villageTown: villageTown.trim(),
        inquiryType,
        source: 'admission_modal',
      });
      setSubmittedInquiry({
        referenceId: res.referenceId,
        studentName: trimmedStudent,
        parentName: parentName.trim(),
        applyingClass,
        parentMobile: digitsOnly,
        villageTown: villageTown.trim(),
      });
      setStudentName('');
      setParentName('');
      setParentMobile('');
      setVillageTown('');
      onNotify(
        `Admission Inquiry (${res.referenceId}) submitted! Our coordinator will contact you shortly.`
      );
    } catch {
      setErrorMsg('Could not submit right now. Please call +91 75057 49760.');
      onNotify('Submission failed. Please try calling the admission office.', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admission-modal-heading"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-8 shadow-2xl border border-slate-200 max-h-[90dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <p className="text-xs font-semibold text-[#7C1D26]">
              {SCHOOL_INFO.name} · {SCHOOL_INFO.sessionLabel}
            </p>
            <h3 id="admission-modal-heading" className="text-xl sm:text-2xl font-bold text-[#7C1D26] mt-1">
              Admission Inquiry &amp; Campus Tour
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close admission modal"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {submittedInquiry ? (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-6 text-center space-y-4">
            <div>
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto mb-3" aria-hidden="true" />
              <h4 className="text-lg font-bold text-emerald-950">Thank You for Applying!</h4>
              <p className="text-sm text-slate-700 mt-2">
                Your inquiry reference is{' '}
                <span className="font-mono font-semibold tabular-nums">
                  {submittedInquiry.referenceId}
                </span>
                . Our Nayansand admission desk will contact you with fee details and campus tour
                slots.
              </p>
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              <a
                href={buildInquiryWhatsappUrl(submittedInquiry)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#10B981] hover:bg-emerald-500 text-white text-sm font-semibold"
              >
                <MessageCircle className="w-4 h-4" aria-hidden="true" />
                <span>Send Details on WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={() => {
                  setSubmittedInquiry(null);
                  onClose();
                }}
                className="px-5 py-2.5 rounded-xl bg-[#7C1D26] text-white text-sm font-semibold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="modal-student-name"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Student Full Name *
                </label>
                <input
                  id="modal-student-name"
                  type="text"
                  required
                  value={studentName}
                  onChange={(e) => setStudentName(e.target.value)}
                  placeholder="Student's name"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#7C1D26]"
                />
              </div>

              <div>
                <label
                  htmlFor="modal-parent-name"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Parent / Guardian Name
                </label>
                <input
                  id="modal-parent-name"
                  type="text"
                  value={parentName}
                  onChange={(e) => setParentName(e.target.value)}
                  placeholder="Father / Mother name"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#7C1D26]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="modal-class"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Class Applying For *
                </label>
                <select
                  id="modal-class"
                  value={applyingClass}
                  onChange={(e) => setApplyingClass(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#7C1D26]"
                >
                  {ADMISSION_CLASS_OPTIONS.map((cls) => (
                    <option key={cls} value={cls}>
                      {cls}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="modal-mobile"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Parent Mobile Number *
                </label>
                <input
                  id="modal-mobile"
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  required
                  value={parentMobile}
                  onChange={(e) => setParentMobile(e.target.value.replace(/\D/g, ''))}
                  placeholder="10-digit number"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-[#7C1D26]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="modal-village"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Village / Locality
                </label>
                <input
                  id="modal-village"
                  type="text"
                  value={villageTown}
                  onChange={(e) => setVillageTown(e.target.value)}
                  placeholder="e.g. Gaurabadshahpur"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#7C1D26]"
                />
              </div>

              <div>
                <label
                  htmlFor="modal-purpose"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Inquiry Type
                </label>
                <select
                  id="modal-purpose"
                  value={inquiryType}
                  onChange={(e) => setInquiryType(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-[#7C1D26]"
                >
                  <option value="New Admission + Campus Visit">New Admission + Campus Visit</option>
                  <option value="Fee Structure & Bus Route Inquiry">
                    Fee Structure &amp; Bus Route Inquiry
                  </option>
                  <option value="Transfer / Mid-Session Inquiry">
                    Transfer / Mid-Session Inquiry
                  </option>
                </select>
              </div>
            </div>

            {errorMsg && (
              <p role="alert" className="text-xs font-medium text-red-700 bg-red-50 px-3 py-2 rounded-lg">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 px-5 rounded-xl bg-[#F59E0B] hover:bg-amber-400 disabled:opacity-60 text-[#4E1016] font-bold text-sm transition-colors cursor-pointer"
            >
              {submitting ? 'Submitting Application Inquiry...' : 'Submit Admission Inquiry'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export function MobileStickyBar({ onOpenModal }: { onOpenModal: () => void }) {
  return (
    <div className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] grid grid-cols-2 gap-2.5 shadow-lg">
      <a
        href={SCHOOL_INFO.phoneHref}
        className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#7C1D26] text-white text-xs font-semibold whitespace-nowrap"
      >
        <Phone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Call Now</span>
      </a>
      <button
        type="button"
        onClick={onOpenModal}
        className="flex items-center justify-center py-2.5 px-3 rounded-xl bg-[#F59E0B] text-[#4E1016] text-xs font-bold whitespace-nowrap cursor-pointer"
      >
        Apply Online
      </button>
    </div>
  );
}

export function FloatingWhatsApp({ whatsappNumber }: { whatsappNumber?: string }) {
  const digits = toWhatsappDigits(whatsappNumber);
  const whatsappUrl = `https://wa.me/${digits}?text=${encodeURIComponent(
    SCHOOL_INFO.whatsappMessage
  )}`;

  return (
    <a
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp for admission details"
      className="fixed bottom-4 right-4 z-40 inline-flex items-center justify-center gap-2 w-11 h-11 sm:w-auto sm:h-auto sm:px-3.5 sm:py-2.5 rounded-full bg-[#10B981] hover:bg-emerald-500 text-white shadow-lg transition-transform hover:scale-105"
    >
      <MessageCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
      <span className="hidden sm:inline text-xs font-semibold whitespace-nowrap">
        WhatsApp
      </span>
    </a>
  );
}

export function ToastBanner({
  toast,
  onDismiss,
}: {
  toast: { message: string; type: 'success' | 'error' } | null;
  onDismiss: () => void;
}) {
  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed top-20 left-3 right-3 sm:left-auto sm:right-4 z-50 sm:max-w-sm rounded-xl px-4 py-3.5 shadow-xl border flex items-start gap-3 ${
        toast.type === 'error'
          ? 'bg-red-50 border-red-200 text-red-900'
          : 'bg-emerald-50 border-emerald-200 text-emerald-950'
      }`}
    >
      <CheckCircle2
        className={`w-5 h-5 shrink-0 mt-0.5 ${
          toast.type === 'error' ? 'text-red-600' : 'text-emerald-600'
        }`}
        aria-hidden="true"
      />
      <p className="text-xs sm:text-sm font-medium leading-snug">{toast.message}</p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss notification"
        className="text-slate-500 hover:text-slate-800 shrink-0 cursor-pointer"
      >
        <X className="w-4 h-4" aria-hidden="true" />
      </button>
    </div>
  );
}
