import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, MessageCircle, ShieldCheck } from 'lucide-react';
import {
  ADMISSION_CLASS_OPTIONS,
  DEFAULT_BRANDING,
  SCHOOL_INFO,
  TRUST_STATS,
  buildInquiryWhatsappUrl,
  submitAdmissionInquiry,
  toWhatsappDigits,
  type BrandingData,
} from '../data/schoolData';
import { SafeImage } from './SafeImage';

interface HeroSectionProps {
  branding?: BrandingData;
  onOpenModal: (preselectedClass?: string) => void;
  onNotify: (message: string, type?: 'success' | 'error') => void;
}

function AnimatedCounter({ target, suffix }: { target: number; suffix: string }) {
  const [count, setCount] = useState(target);
  const hasAnimated = useRef(false);
  const ref = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setCount(target);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !hasAnimated.current) {
          hasAnimated.current = true;
          const duration = 650;
          const start = performance.now();
          const tick = (now: number) => {
            const elapsed = now - start;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            setCount(Math.round(eased * target));
            if (progress < 1) {
              requestAnimationFrame(tick);
            }
          };
          requestAnimationFrame(tick);
        }
      },
      { threshold: 0.2 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [target]);

  return (
    <span ref={ref} className="tabular-nums">
      {count}
      {suffix}
    </span>
  );
}

export function HeroSection({
  branding = DEFAULT_BRANDING,
  onOpenModal,
  onNotify,
}: HeroSectionProps) {
  const [studentName, setStudentName] = useState('');
  const [applyingClass, setApplyingClass] = useState('Nursery');
  const [parentMobile, setParentMobile] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedInquiry, setSubmittedInquiry] = useState<{
    referenceId: string;
    studentName: string;
    applyingClass: string;
    parentMobile: string;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const whatsappUrl = `https://wa.me/${toWhatsappDigits(branding.whatsappNumber)}?text=${encodeURIComponent(
    SCHOOL_INFO.whatsappMessage
  )}`;

  async function handleQuickSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);

    const trimmedName = studentName.trim();
    const digitsOnly = parentMobile.replace(/\D/g, '');

    if (trimmedName.length < 2) {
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
        studentName: trimmedName,
        applyingClass,
        parentMobile: digitsOnly,
        inquiryType: 'Hero Quick Inquiry',
        source: 'hero_card',
      });
      setSubmittedInquiry({
        referenceId: res.referenceId,
        studentName: trimmedName,
        applyingClass,
        parentMobile: digitsOnly,
      });
      setStudentName('');
      setParentMobile('');
      onNotify(
        `Thank you! Admission inquiry (${res.referenceId}) received. Our admissions desk will call you shortly.`
      );
    } catch {
      setErrorMsg('Unable to submit right now. Please call +91 75057 49760 directly.');
      onNotify('Submission failed. Please try again or call our office.', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section id="home" className="relative bg-[#3B0A11]">
      {/* Architectural Full-Width Campus Backdrop */}
      <div className="relative min-h-[480px] lg:min-h-[600px] flex items-center overflow-hidden">
        <div className="absolute inset-0">
          <SafeImage
            src={branding.heroCampusUrl}
            alt="Suprabhat Children's Academy campus building in Nayansand, Gaurabadshahpur, Jaunpur"
            className="w-full h-full object-cover object-[center_35%]"
            loading="eager"
            fetchPriority="high"
            decoding="sync"
          />
          <div
            className="absolute inset-0 bg-gradient-to-r from-[#2B060B]/92 via-[#3B0A11]/60 to-[#2B060B]/20"
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 bg-gradient-to-t from-[#2B060B]/70 via-transparent to-[#2B060B]/25"
            aria-hidden="true"
          />
        </div>

        {/* Main Hero Split Composition */}
        <div className="relative w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9 sm:py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
            {/* Left Column: Authoritative Academic Statement */}
            <div className="lg:col-span-7 flex flex-col justify-center text-white min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] sm:text-sm font-medium text-amber-300 mb-3.5 sm:mb-4 [text-shadow:0_1px_8px_rgba(0,0,0,0.6)]">
                <span>CBSE Affiliated</span>
                <span className="text-white/40" aria-hidden="true">
                  ·
                </span>
                <span className="tabular-nums">Aff. No. {SCHOOL_INFO.affiliationNo}</span>
                <span className="text-white/40 hidden sm:inline" aria-hidden="true">
                  ·
                </span>
                <span className="text-white/95 w-full sm:w-auto">
                  Nayansand, Gaurabadshahpur, Jaunpur
                </span>
              </div>

              <h1 className="text-[clamp(1.85rem,4.5vw,3.4rem)] font-bold tracking-tight leading-[1.12] sm:leading-[1.09] text-white [text-wrap:balance] max-w-2xl [text-shadow:0_2px_16px_rgba(0,0,0,0.5)]">
                Strong Character, Disciplined Minds, and a Bright Academic Future.
              </h1>

              <p className="mt-4 sm:mt-5 text-sm sm:text-lg text-white/92 leading-relaxed max-w-xl [text-shadow:0_1px_10px_rgba(0,0,0,0.5)]">
                Suprabhat Children&apos;s Academy blends NEP 2020 experiential learning, NCERT
                academic rigor, and values-based mentorship from Nursery to Class XII (Science &amp;
                Commerce).
              </p>

              {/* Primary + Secondary CTAs */}
              <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 sm:gap-3.5">
                <button
                  type="button"
                  onClick={() => onOpenModal()}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 sm:px-6 py-3 sm:py-3.5 rounded-lg bg-[#F59E0B] hover:bg-amber-400 text-[#3B0A11] font-semibold text-sm sm:text-base transition-colors cursor-pointer shadow-md"
                >
                  <span>Book a Campus Tour / Apply</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>

                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 sm:py-3.5 rounded-lg bg-[#10B981] hover:bg-emerald-500 text-white font-semibold text-sm sm:text-base transition-colors shadow-md"
                >
                  <MessageCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>WhatsApp Inquiry</span>
                </a>
              </div>

              {/* Clean Typographic Institutional Credentials */}
              <div className="mt-7 sm:mt-9 pt-4 sm:pt-5 border-t border-white/20 flex flex-wrap items-center gap-x-4 sm:gap-x-5 gap-y-1.5 text-xs sm:text-sm text-white/85 font-medium [text-shadow:0_1px_6px_rgba(0,0,0,0.6)]">
                <span>Managed by {SCHOOL_INFO.society}</span>
                <span className="text-white/35" aria-hidden="true">
                  ·
                </span>
                <span>Est. {SCHOOL_INFO.foundedYear}</span>
                <span className="text-white/35" aria-hidden="true">
                  ·
                </span>
                <span>{SCHOOL_INFO.motto}</span>
              </div>
            </div>

            {/* Right Column: Executive Quick Admission Desk Card */}
            <div className="lg:col-span-5 flex items-center lg:justify-end min-w-0">
              <div className="w-full max-w-md mx-auto lg:mx-0 bg-white/95 backdrop-blur-md rounded-xl p-5 sm:p-7 shadow-[0_24px_60px_-15px_rgba(20,4,8,0.48)] border border-white/80 text-slate-700">
                <div className="flex items-start justify-between gap-4 pb-4 mb-5 border-b border-slate-200/80">
                  <div>
                    <p className="text-xs font-semibold text-[#7C1D26]">
                      Admission Desk · {SCHOOL_INFO.sessionLabel}
                    </p>
                    <h2 className="text-xl sm:text-2xl font-bold text-[#3B0A11] mt-1 leading-tight">
                      Request Callback &amp; Fee Details
                    </h2>
                  </div>
                  <ShieldCheck className="w-5 h-5 text-[#10B981] shrink-0 mt-1" aria-hidden="true" />
                </div>

                {submittedInquiry ? (
                  <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-4 text-slate-800 space-y-3">
                    <div>
                      <p className="font-semibold text-emerald-900">
                        Inquiry Registered Successfully
                      </p>
                      <p className="text-sm text-slate-700 mt-1">
                        Reference ID:{' '}
                        <span className="font-mono font-semibold tabular-nums">
                          {submittedInquiry.referenceId}
                        </span>{' '}
                        for {submittedInquiry.studentName} ({submittedInquiry.applyingClass}).
                      </p>
                    </div>

                    <a
                      href={buildInquiryWhatsappUrl(submittedInquiry)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#10B981] hover:bg-emerald-500 text-white text-sm font-semibold transition-colors"
                    >
                      <MessageCircle className="w-4 h-4" aria-hidden="true" />
                      <span>Send Inquiry Details on WhatsApp</span>
                    </a>

                    <button
                      type="button"
                      onClick={() => setSubmittedInquiry(null)}
                      className="text-xs font-semibold text-[#7C1D26] underline underline-offset-4 cursor-pointer"
                    >
                      Submit another inquiry
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleQuickSubmit} noValidate className="space-y-3.5">
                    <div>
                      <label
                        htmlFor="hero-student-name"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Student Full Name
                      </label>
                      <input
                        id="hero-student-name"
                        type="text"
                        required
                        value={studentName}
                        onChange={(e) => setStudentName(e.target.value)}
                        placeholder="e.g. Aarav Singh"
                        className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-[#7C1D26] focus:border-[#7C1D26]"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label
                          htmlFor="hero-class-select"
                          className="block text-xs font-semibold text-slate-700 mb-1.5"
                        >
                          Class Applying For
                        </label>
                        <select
                          id="hero-class-select"
                          value={applyingClass}
                          onChange={(e) => setApplyingClass(e.target.value)}
                          className="w-full px-3 py-2.5 rounded-lg border border-slate-300 text-slate-900 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#7C1D26] focus:border-[#7C1D26]"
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
                          htmlFor="hero-parent-mobile"
                          className="block text-xs font-semibold text-slate-700 mb-1.5"
                        >
                          Parent Mobile
                        </label>
                        <div className="flex">
                          <span className="inline-flex items-center px-2.5 rounded-l-lg border border-r-0 border-slate-300 bg-slate-50 text-slate-600 text-xs font-semibold tabular-nums">
                            +91
                          </span>
                          <input
                            id="hero-parent-mobile"
                            type="tel"
                            inputMode="numeric"
                            maxLength={10}
                            required
                            value={parentMobile}
                            onChange={(e) => setParentMobile(e.target.value.replace(/\D/g, ''))}
                            placeholder="10 digits"
                            className="w-full px-3 py-2.5 rounded-r-lg border border-slate-300 bg-white text-slate-900 text-sm tabular-nums focus:outline-none focus:ring-2 focus:ring-[#7C1D26] focus:border-[#7C1D26]"
                          />
                        </div>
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
                      className="w-full py-3 px-4 rounded-lg bg-[#7C1D26] hover:bg-[#4E1016] disabled:opacity-60 text-white font-semibold text-sm transition-colors cursor-pointer"
                    >
                      {submitting ? 'Submitting Inquiry...' : 'Get Admission & Fee Details'}
                    </button>

                    <p className="text-[11px] text-slate-500 text-center">
                      Direct callback from Nayansand Campus Office · Mon–Sat
                    </p>
                  </form>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Full-Width Architectural Trust & Metrics Strip */}
      <div className="bg-[#FAF9F6] border-b border-slate-200/90">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-px bg-slate-200/80 lg:bg-transparent lg:gap-0 lg:divide-x lg:divide-slate-200/90">
            {TRUST_STATS.map((stat) => (
              <div
                key={stat.label}
                className="bg-[#FAF9F6] py-5 sm:py-7 px-3 sm:px-6 lg:first:pl-0 lg:last:pr-0 min-w-0"
              >
                <div className="font-serif text-2xl sm:text-4xl font-bold text-[#7C1D26] tracking-tight">
                  <AnimatedCounter target={stat.value} suffix={stat.suffix} />
                </div>
                <p className="mt-1 sm:mt-1.5 text-xs sm:text-sm font-semibold text-slate-900 leading-snug">
                  {stat.label}
                </p>
                <p className="text-[11px] sm:text-xs text-slate-600 mt-0.5 leading-relaxed">
                  {stat.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
