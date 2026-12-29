import { ArrowRight, CheckCircle2, ChevronRight, Clock, ExternalLink, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import {
  BOARD_RESULTS_ROWS,
  FEE_FIXING_NORMS,
  FEE_STRUCTURE_ROWS,
  SCHOOL_INFO,
  type BrandingData,
  type GalleryItem,
  type MandatoryDisclosureData,
} from '../data/schoolData';
import {
  GOOGLE_MAPS_LINK,
  SEO_ROUTES,
  SERVED_LOCALITIES,
  VERIFIED_QUICK_FACTS,
  type SeoPagePath,
} from '../data/seoContent';
import { AboutLeadership } from './AboutLeadership';
import { AcademicsFacilities } from './AcademicsFacilities';
import { FaqSection } from './FaqSection';
import { GalleryTestimonials } from './GalleryTestimonials';
import { MandatoryDisclosure } from './MandatoryDisclosure';
import { TransferCertificateSection } from './TransferCertificateSection';

interface SeoPageViewProps {
  path: Exclude<SeoPagePath, '/'>;
  branding: BrandingData;
  galleryItems: GalleryItem[];
  disclosure: MandatoryDisclosureData;
  admissionSession: string;
  onNavigate: (path: SeoPagePath) => void;
  onOpenModal: (preselectedClass?: string) => void;
  onOpenAdminDisclosure: () => void;
  onOpenAdminTc: () => void;
  onOpenAdminGallery: () => void;
}

function PageBreadcrumb({
  path,
  onNavigate,
}: {
  path: SeoPagePath;
  onNavigate: (p: SeoPagePath) => void;
}) {
  const meta = SEO_ROUTES[path];
  return (
    <nav aria-label="Breadcrumb" className="mb-4 text-xs sm:text-sm text-amber-200/90">
      <ol className="flex flex-wrap items-center gap-1.5">
        {meta.breadcrumb.map((crumb, idx) => {
          const isLast = idx === meta.breadcrumb.length - 1;
          return (
            <li key={crumb.path} className="inline-flex items-center gap-1.5">
              {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-white/40" aria-hidden="true" />}
              {isLast ? (
                <span aria-current="page" className="text-white font-medium">
                  {crumb.name}
                </span>
              ) : (
                <a
                  href={crumb.path}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(crumb.path);
                  }}
                  className="hover:text-white underline-offset-4 hover:underline"
                >
                  {crumb.name}
                </a>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function RelatedGuidesStrip({
  currentPath,
  onNavigate,
}: {
  currentPath: SeoPagePath;
  onNavigate: (p: SeoPagePath) => void;
}) {
  const links: SeoPagePath[] = [
    '/cbse-school-in-jaunpur',
    '/cbse-school-in-gaurabadshahpur',
    '/admissions',
    '/why-choose-sca',
    '/academics',
    '/facilities',
    '/mandatory-disclosure',
    '/faqs',
  ].filter((p) => p !== currentPath).slice(0, 6) as SeoPagePath[];

  return (
    <section className="py-12 bg-white border-t border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-lg sm:text-xl font-bold text-[#3B0A11]">Related School Pages</h2>
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {links.map((p) => {
            const m = SEO_ROUTES[p];
            return (
              <a
                key={p}
                href={p}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(p);
                }}
                className="rounded-xl border border-slate-200 bg-[#FAF9F6] hover:border-[#7C1D26]/40 p-4 flex items-center justify-between gap-3 transition-colors group"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#3B0A11] group-hover:text-[#7C1D26]">
                    {m.label}
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5 line-clamp-1">{m.eyebrow}</p>
                </div>
                <ArrowRight className="w-4 h-4 text-[#7C1D26] shrink-0" aria-hidden="true" />
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function QuickFactsTable() {
  return (
    <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
      <div className="px-5 py-3.5 bg-[#3B0A11] text-white">
        <h2 className="text-base sm:text-lg font-bold">
          Verified School Profile at a Glance
        </h2>
      </div>
      <div className="divide-y divide-slate-200">
        {VERIFIED_QUICK_FACTS.map((fact) => (
          <div
            key={fact.label}
            className="px-5 py-3 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4 text-sm"
          >
            <div className="sm:col-span-4 font-semibold text-slate-800">{fact.label}</div>
            <div className="sm:col-span-8 text-slate-600">{fact.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SeoPageView({
  path,
  branding,
  galleryItems,
  disclosure,
  admissionSession,
  onNavigate,
  onOpenModal,
  onOpenAdminDisclosure,
  onOpenAdminTc,
  onOpenAdminGallery,
}: SeoPageViewProps) {
  const meta = SEO_ROUTES[path];
  const whatsappUrl = `https://wa.me/${SCHOOL_INFO.whatsappNumber}?text=${encodeURIComponent(
    SCHOOL_INFO.whatsappMessage
  )}`;

  return (
    <div className="bg-white">
      {/* Consistent Maroon Page Hero with Single H1 & Breadcrumb */}
      <section className="bg-[#3B0A11] text-white py-12 sm:py-16 border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <PageBreadcrumb path={path} onNavigate={onNavigate} />
          <p className="text-xs sm:text-sm font-semibold text-amber-300 tracking-wide">
            {meta.eyebrow}
          </p>
          <h1 className="mt-2 text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight leading-[1.15] max-w-4xl [text-wrap:balance]">
            {meta.h1}
          </h1>
          <p className="mt-4 text-sm sm:text-lg text-white/90 leading-relaxed max-w-3xl">
            {meta.intro}
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onOpenModal()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#F59E0B] hover:bg-amber-400 text-[#3B0A11] font-semibold text-sm transition-colors cursor-pointer"
            >
              <span>Apply for Session {admissionSession}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
            <a
              href={SCHOOL_INFO.phoneHref}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-white/25 hover:bg-white/10 text-white font-semibold text-sm transition-colors"
            >
              <Phone className="w-4 h-4" aria-hidden="true" />
              <span>{SCHOOL_INFO.phoneDisplay}</span>
            </a>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#10B981] hover:bg-emerald-500 text-white font-semibold text-sm transition-colors"
            >
              <MessageCircle className="w-4 h-4" aria-hidden="true" />
              <span>WhatsApp Desk</span>
            </a>
          </div>
        </div>
      </section>

      {/* Route-Specific Content */}
      {path === '/about-school' && (
        <>
          <section className="py-12 bg-[#FAF9F6] border-b border-slate-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <QuickFactsTable />
            </div>
          </section>
          <AboutLeadership branding={branding} />
        </>
      )}

      {path === '/cbse-school-in-jaunpur' && (
        <>
          <section className="py-12 sm:py-16 bg-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-7 space-y-4 text-slate-700 leading-relaxed text-sm sm:text-base">
                  <h2 className="text-2xl sm:text-3xl font-bold text-[#3B0A11]">
                    Complete CBSE Senior Secondary Schooling for Jaunpur Families
                  </h2>
                  <p>
                    Parents across Jaunpur looking for a disciplined, English-medium CBSE school
                    from Nursery to Class XII often weigh academic structure, board affiliation
                    records, faculty availability, safety, and daily commute. Suprabhat
                    Children&apos;s Academy addresses these essentials on an 8,150 sq. mtr. (approx.
                    2.01-acre) campus managed by Prabhashu Sansthan.
                  </p>
                  <p>
                    The academy is affiliated with CBSE under{' '}
                    <strong className="text-[#3B0A11]">
                      Affiliation No. {SCHOOL_INFO.affiliationNo}
                    </strong>{' '}
                    and <strong className="text-[#3B0A11]">School Code {SCHOOL_INFO.schoolCode}</strong>.
                    Students progress through NCERT-based NEP 2020 stages—Foundational,
                    Preparatory, Middle, Secondary, and Senior Secondary (Science PCM/PCB and
                    Commerce)—without needing to switch schools for Classes XI and XII.
                  </p>
                  <h3 className="text-lg font-bold text-[#3B0A11] pt-2">
                    Recent Published CBSE Board Result Summary
                  </h3>
                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full text-sm text-left">
                      <thead className="bg-[#FAF9F6] text-slate-800 border-b border-slate-200">
                        <tr>
                          <th className="px-4 py-2.5 font-semibold">Session</th>
                          <th className="px-4 py-2.5 font-semibold">Appeared / Passed</th>
                          <th className="px-4 py-2.5 font-semibold">Pass %</th>
                          <th className="px-4 py-2.5 font-semibold">Highest %</th>
                          <th className="px-4 py-2.5 font-semibold">Distinctions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {BOARD_RESULTS_ROWS.map((row) => (
                          <tr key={row.year}>
                            <td className="px-4 py-2.5 font-medium text-[#3B0A11]">{row.year}</td>
                            <td className="px-4 py-2.5 tabular-nums">
                              {row.appeared} / {row.passed}
                            </td>
                            <td className="px-4 py-2.5 font-semibold text-emerald-700 tabular-nums">
                              {row.passPct}
                            </td>
                            <td className="px-4 py-2.5 tabular-nums">{row.highestPct}</td>
                            <td className="px-4 py-2.5 tabular-nums">{row.distinctions}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
                <div className="lg:col-span-5">
                  <QuickFactsTable />
                </div>
              </div>
            </div>
          </section>
          <FaqSection compact onNavigate={onNavigate} />
        </>
      )}

      {path === '/cbse-school-in-gaurabadshahpur' && (
        <>
          <section className="py-12 sm:py-16 bg-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-7 space-y-5 text-sm sm:text-base text-slate-700 leading-relaxed">
                <h2 className="text-2xl sm:text-3xl font-bold text-[#3B0A11]">
                  Accessible CBSE Campus Right on Azamgarh–Jaunpur Road
                </h2>
                <p>
                  For families living in Nayansand, Gaurabadshahpur, and neighbouring rural
                  communities, commuting long distances into central Jaunpur city every day can be
                  tiring for younger children. Suprabhat Children&apos;s Academy brings full
                  CBSE-affiliated Senior Secondary education directly to{' '}
                  <strong className="text-[#3B0A11]">
                    Village &amp; Post Nayansand, Near Gaurabadshahpur Police Station (PIN 222133)
                  </strong>
                  .
                </p>
                <h3 className="text-lg font-bold text-[#3B0A11]">
                  Areas Served by School Transport &amp; Community Access
                </h3>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {SERVED_LOCALITIES.map((loc) => (
                    <li
                      key={loc}
                      className="flex items-center gap-2 rounded-lg border border-slate-200 bg-[#FAF9F6] px-3.5 py-2.5 text-sm font-medium text-slate-800"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
                      <span>{loc}</span>
                    </li>
                  ))}
                </ul>
                <div className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-5 space-y-2 text-sm">
                  <p className="font-bold text-[#3B0A11]">Campus Directions &amp; Office Hours</p>
                  <p className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-[#7C1D26] shrink-0 mt-1" aria-hidden="true" />
                    <span>{SCHOOL_INFO.addressFull}</span>
                  </p>
                  <p className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-[#7C1D26] shrink-0" aria-hidden="true" />
                    <span>{SCHOOL_INFO.officeTimings}</span>
                  </p>
                  <a
                    href={GOOGLE_MAPS_LINK}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[#7C1D26] font-semibold hover:underline underline-offset-4 pt-1"
                  >
                    <span>Open Directions on Google Maps</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
              <div className="lg:col-span-5 space-y-4">
                <div className="rounded-xl overflow-hidden border border-slate-200 h-72 bg-slate-100">
                  <iframe
                    title="Suprabhat Children's Academy Nayansand Gaurabadshahpur Map"
                    src="https://maps.google.com/maps?q=Suprabhat%20Children's%20Academy%20Nayansand%20Gaurabadshahpur%20Jaunpur&t=&z=14&ie=UTF8&iwloc=&output=embed"
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                    className="w-full h-full border-0"
                  />
                </div>
                <QuickFactsTable />
              </div>
            </div>
          </section>
          <FaqSection compact onNavigate={onNavigate} />
        </>
      )}

      {path === '/admissions' && (
        <>
          <section className="py-12 sm:py-16 bg-white">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                <div className="lg:col-span-7 space-y-4">
                  <h2 className="text-2xl sm:text-3xl font-bold text-[#3B0A11]">
                    4-Step Admission Procedure ({admissionSession})
                  </h2>
                  <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                    Fresh admission applications are accepted for Nursery, LKG, UKG, Classes I to
                    IX, and Class XI (Science &amp; Commerce). Direct Board classes (X and XII)
                    are governed strictly by CBSE transfer rules.
                  </p>
                  <ol className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
                    {[
                      { step: '01', title: 'Online or Office Inquiry', desc: 'Submit the online inquiry form or visit the Nayansand office (8:00 AM–2:30 PM).' },
                      { step: '02', title: 'Campus Tour & Interaction', desc: 'Meet faculty and Principal for wing guidance and academic counselling.' },
                      { step: '03', title: 'Document Verification', desc: 'Provide Birth Certificate / TC, previous marksheet, Aadhaar copies & 4 photos.' },
                      { step: '04', title: 'Fee & Enrollment', desc: 'Complete enrollment, collect NCERT booklist, uniform guidelines & bus route pass.' },
                    ].map((s) => (
                      <li key={s.step} className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-4">
                        <span className="font-mono text-xs font-bold text-amber-700">Step {s.step}</span>
                        <p className="font-bold text-[#3B0A11] mt-1">{s.title}</p>
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">{s.desc}</p>
                      </li>
                    ))}
                  </ol>
                </div>
                <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-[#FAF9F6] p-6 space-y-4">
                  <h3 className="text-lg font-bold text-[#3B0A11]">Required Documents Checklist</h3>
                  <ul className="space-y-2 text-sm text-slate-700">
                    <li>• Birth Certificate copy (mandatory for Nursery–Class I)</li>
                    <li>• Original Transfer Certificate (TC) from previous school</li>
                    <li>• Previous class Report Card / Marksheet</li>
                    <li>• Aadhaar Card copies (Student, Father &amp; Mother)</li>
                    <li>• 4 recent passport-size photographs of student</li>
                  </ul>
                  <button
                    type="button"
                    onClick={() => onOpenModal()}
                    className="w-full py-3 rounded-lg bg-[#7C1D26] hover:bg-[#4E1016] text-white font-semibold text-sm transition-colors cursor-pointer"
                  >
                    Open Admission Inquiry Form
                  </button>
                </div>
              </div>

              <div>
                <h2 className="text-2xl font-bold text-[#3B0A11] mb-3">
                  Published Fee Structure Overview
                </h2>
                <p className="text-sm text-slate-600 mb-4">
                  Published figures follow the Uttar Pradesh Self-Financed Independent Schools (Fee
                  Regulation) Act, 2018. Please confirm current-session bus transport slab and
                  concessions directly with the school office.
                </p>
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-[#3B0A11] text-white">
                      <tr>
                        <th className="px-4 py-3 font-semibold">Academic Wing</th>
                        <th className="px-4 py-3 font-semibold">Admission Fee (One-Time)</th>
                        <th className="px-4 py-3 font-semibold">Monthly Tuition</th>
                        <th className="px-4 py-3 font-semibold">Annual Charges</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 bg-white">
                      {FEE_STRUCTURE_ROWS.map((row) => (
                        <tr key={row.wing}>
                          <td className="px-4 py-3 font-medium text-[#3B0A11]">{row.wing}</td>
                          <td className="px-4 py-3 tabular-nums">{row.admissionFee}</td>
                          <td className="px-4 py-3 font-semibold tabular-nums">{row.monthlyTuition}</td>
                          <td className="px-4 py-3 tabular-nums">{row.annualCharges}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <ul className="mt-4 space-y-1.5 text-xs sm:text-sm text-slate-600">
                  {FEE_FIXING_NORMS.map((norm) => (
                    <li key={norm}>• {norm}</li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
          <FaqSection compact onNavigate={onNavigate} />
        </>
      )}

      {path === '/academics' && (
        <AcademicsFacilities admissionSession={admissionSession} onOpenModal={onOpenModal} />
      )}

      {path === '/facilities' && (
        <AcademicsFacilities admissionSession={admissionSession} onOpenModal={onOpenModal} />
      )}

      {path === '/activities-events' && (
        <GalleryTestimonials
          galleryItems={galleryItems}
          admissionSession={admissionSession}
          onOpenModal={onOpenModal}
          onOpenAdminGallery={onOpenAdminGallery}
        />
      )}

      {path === '/why-choose-sca' && (
        <section className="py-12 sm:py-16 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[
                {
                  title: 'Verified CBSE Affiliation',
                  desc: `Senior Secondary affiliation (No. ${SCHOOL_INFO.affiliationNo}, School Code ${SCHOOL_INFO.schoolCode}) with public Appendix IX Mandatory Disclosure and online TC verification.`,
                },
                {
                  title: 'Nursery to Class XII Continuity',
                  desc: 'Students stay on one campus from Foundational phonics through Senior Secondary Science (PCM/PCB) and Commerce CBSE Board preparation.',
                },
                {
                  title: 'Small 18:1 Student–Teacher Ratio',
                  desc: '32 qualified teachers (PGT, TGT, PRT) supported by a Special Educator and a Counsellor ensure attentive mentoring in every wing.',
                },
                {
                  title: 'Practical Labs & Library',
                  desc: 'Composite Science Lab, Computer Lab with 150 Mbps fiber broadband, Maths & Language Lab, and a 4,500+ book reading library.',
                },
                {
                  title: 'Transparent, Regulated Fees',
                  desc: 'Fee schedule aligned with U.P. Fee Regulation norms, reviewed by SMC/PTA, with zero capitation fee or hidden mid-year charges.',
                },
                {
                  title: 'Campus Safety & GPS Transport',
                  desc: '24×7 CCTV monitoring, RO drinking water, separate sanitized washrooms, PWD building & fire safety certificates, and GPS-enabled bus routes.',
                },
              ].map((card) => (
                <article
                  key={card.title}
                  className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-6"
                >
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 mb-3" aria-hidden="true" />
                  <h2 className="text-lg font-bold text-[#3B0A11]">{card.title}</h2>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{card.desc}</p>
                </article>
              ))}
            </div>
            <QuickFactsTable />
          </div>
        </section>
      )}

      {path === '/mandatory-disclosure' && (
        <MandatoryDisclosure
          disclosure={disclosure}
          admissionSession={admissionSession}
          onOpenAdminDisclosure={onOpenAdminDisclosure}
        />
      )}

      {path === '/transfer-certificate' && (
        <TransferCertificateSection onOpenAdminTc={onOpenAdminTc} />
      )}

      {path === '/faqs' && (
        <FaqSection
          onNavigate={onNavigate}
          eyebrow="Complete Verified Q&A"
          title="Answers for Parents & Prospective Families"
        />
      )}

      {path === '/contact' && (
        <section className="py-12 sm:py-16 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 space-y-5">
              <h2 className="text-2xl font-bold text-[#3B0A11]">Official Contact Details</h2>
              <div className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-6 space-y-4 text-sm text-slate-700">
                <p className="flex items-start gap-3">
                  <MapPin className="w-5 h-5 text-[#7C1D26] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    <strong className="block text-[#3B0A11]">{SCHOOL_INFO.name}</strong>
                    {SCHOOL_INFO.addressFull}
                  </span>
                </p>
                <p className="flex items-start gap-3">
                  <Phone className="w-5 h-5 text-[#7C1D26] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    <strong className="block text-[#3B0A11]">Admissions &amp; General Office</strong>
                    <a href={SCHOOL_INFO.phoneHref} className="hover:underline font-medium tabular-nums">
                      {SCHOOL_INFO.phoneDisplay}
                    </a>
                    <span className="block text-xs text-slate-500 mt-0.5">
                      Office / Disclosure: {SCHOOL_INFO.disclosurePhone} · Director:{' '}
                      {SCHOOL_INFO.directorPhoneDisplay}
                    </span>
                  </span>
                </p>
                <p className="flex items-start gap-3">
                  <Mail className="w-5 h-5 text-[#7C1D26] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    <strong className="block text-[#3B0A11]">Email Addresses</strong>
                    <a href={`mailto:${SCHOOL_INFO.email}`} className="hover:underline break-all">
                      {SCHOOL_INFO.email}
                    </a>
                    <span className="block text-xs text-slate-500 mt-0.5">
                      CBSE: {SCHOOL_INFO.cbseEmail}
                    </span>
                  </span>
                </p>
                <p className="flex items-start gap-3">
                  <Clock className="w-5 h-5 text-[#7C1D26] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    <strong className="block text-[#3B0A11]">Office Timings</strong>
                    {SCHOOL_INFO.officeTimings}
                  </span>
                </p>
              </div>
              <a
                href={GOOGLE_MAPS_LINK}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#7C1D26] hover:bg-[#4E1016] text-white text-sm font-semibold transition-colors"
              >
                <span>Open on Google Maps</span>
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
            <div className="lg:col-span-7">
              <div className="rounded-xl overflow-hidden border border-slate-200 h-96 bg-slate-100">
                <iframe
                  title="Suprabhat Children's Academy Nayansand Gaurabadshahpur Jaunpur Location Map"
                  src="https://maps.google.com/maps?q=Suprabhat%20Children's%20Academy%20Nayansand%20Gaurabadshahpur%20Jaunpur&t=&z=15&ie=UTF8&iwloc=&output=embed"
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="w-full h-full border-0"
                />
              </div>
            </div>
          </div>
        </section>
      )}

      <RelatedGuidesStrip currentPath={path} onNavigate={onNavigate} />
    </div>
  );
}
