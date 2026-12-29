import { ArrowUpRight, Bus, Camera, Cpu, ShieldCheck } from 'lucide-react';
import { ACADEMIC_WINGS, IMAGES } from '../data/schoolData';
import { SafeImage } from './SafeImage';

interface AcademicsFacilitiesProps {
  admissionSession?: string;
  onOpenModal: (preselectedClass?: string) => void;
}

export function AcademicsFacilities({
  admissionSession = '2027–28',
  onOpenModal,
}: AcademicsFacilitiesProps) {
  return (
    <>
      {/* Academics & CBSE NEP 2020 Prospectus Matrix */}
      <section id="academics" className="py-16 sm:py-24 bg-[#FAF9F6] border-y border-slate-200/90">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-xs sm:text-sm font-semibold text-[#7C1D26] tracking-wide">
                Academics &amp; Curriculum · CBSE &amp; NEP 2020 Aligned
              </p>
              <h2 className="mt-2.5 text-3xl sm:text-4xl font-bold text-[#3B0A11] tracking-tight [text-wrap:balance]">
                Structured Academic Progression from Nursery to Class XII
              </h2>
              <p className="mt-3 text-base text-slate-600 leading-relaxed">
                Following the National Education Policy (NEP 2020) 5+3+3+4 framework and NCERT
                syllabi, every stage pairs activity-based discovery with digital literacy, board
                rigor, and dedicated Senior Secondary Science &amp; Commerce streams.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onOpenModal()}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#7C1D26] hover:bg-[#4E1016] text-white text-sm font-semibold transition-colors cursor-pointer sm:whitespace-nowrap self-start md:self-auto"
            >
              <span>Inquire for {admissionSession} Seat</span>
              <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>

          {/* Unified 4-Column Prospectus Matrix (Hairline Divided) */}
          <div className="mt-10 rounded-xl border border-slate-200 bg-slate-200 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-px overflow-hidden">
            {ACADEMIC_WINGS.map((wing) => (
              <article
                key={wing.code}
                className="bg-white p-5 sm:p-7 flex flex-col justify-between hover:bg-[#FAF9F6]/60 transition-colors min-w-0"
              >
                <div>
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span className="font-serif text-lg font-bold text-amber-600 tabular-nums">
                      {wing.code}
                    </span>
                    <span className="font-semibold text-[#7C1D26]">{wing.grades}</span>
                  </div>
                  <h3 className="mt-3 text-lg font-bold text-[#3B0A11]">{wing.title}</h3>
                  <p className="text-xs font-medium text-slate-500 mt-1">{wing.stage}</p>
                  <p className="mt-3 text-sm text-slate-600 leading-relaxed">{wing.summary}</p>
                  <ul className="mt-5 pt-4 border-t border-slate-100 space-y-2 text-xs text-slate-600">
                    {wing.highlights.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span className="text-[#7C1D26] font-bold" aria-hidden="true">
                          —
                        </span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onOpenModal(
                      wing.code === '01'
                        ? 'Nursery'
                        : wing.code === '02'
                        ? 'Class I'
                        : wing.code === '03'
                        ? 'Class VI'
                        : 'Class IX'
                    )
                  }
                  className="mt-6 inline-flex items-center gap-1.5 text-xs font-bold text-[#7C1D26] hover:text-[#4E1016] hover:underline underline-offset-4 transition-colors cursor-pointer self-start"
                >
                  <span>Apply for {wing.title}</span>
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </article>
            ))}
          </div>

          {/* Senior Secondary Streams (Classes XI & XII) — High-Contrast Editorial Pairing */}
          <div className="mt-10 grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
            <div className="rounded-xl bg-[#3B0A11] text-white p-5 sm:p-8 flex flex-col justify-between min-w-0">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-amber-300">
                  <span>Senior Secondary · Classes XI &amp; XII</span>
                  <span className="font-mono">PCM / PCB</span>
                </div>
                <h3 className="mt-2 font-serif text-2xl font-bold text-white">Science Stream</h3>
                <p className="mt-3 text-sm text-white/85 leading-relaxed">
                  Designed for engineering, medical, research, and pure-science aspirants with
                  dedicated Physics, Chemistry, Biology, and Computer Science lab sessions guided
                  by PGT faculty.
                </p>
                <p className="mt-4 pt-4 border-t border-white/15 text-xs text-white/80 leading-relaxed">
                  Core Subjects: English Core, Physics, Chemistry, Mathematics / Biology, Computer
                  Science / Physical Education.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenModal('Class XI (Science)')}
                className="mt-6 w-full sm:w-auto inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#F59E0B] hover:bg-amber-400 text-[#3B0A11] text-xs font-bold transition-colors cursor-pointer sm:whitespace-nowrap self-start"
              >
                <span>Apply for Class XI Science</span>
                <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </button>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-8 flex flex-col justify-between min-w-0">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#7C1D26]">
                  <span>Senior Secondary · Classes XI &amp; XII</span>
                  <span className="font-mono text-amber-700">Accounts &amp; Finance</span>
                </div>
                <h3 className="mt-2 font-serif text-2xl font-bold text-[#3B0A11]">
                  Commerce Stream
                </h3>
                <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                  Strong foundation in accounting standards, business management, macroeconomics,
                  and quantitative finance preparing students for CA, CS, CUET, and management
                  careers.
                </p>
                <p className="mt-4 pt-4 border-t border-slate-200/80 text-xs text-slate-600 leading-relaxed">
                  Core Subjects: English Core, Accountancy, Business Studies, Economics, Applied
                  Mathematics / Informatics Practices.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenModal('Class XI (Commerce)')}
                className="mt-6 w-full sm:w-auto inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-[#7C1D26] hover:bg-[#4E1016] text-white text-xs font-semibold transition-colors cursor-pointer sm:whitespace-nowrap self-start"
              >
                <span>Apply for Class XI Commerce</span>
                <ArrowUpRight className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Concise Admission Procedure & Documents Checklist (matching scajaunpur.in) */}
          <div className="mt-8 rounded-xl border border-slate-200 bg-white p-5 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8">
            <div className="lg:col-span-7">
              <p className="text-xs font-semibold text-[#7C1D26] tracking-wide">
                Admission Procedure · {admissionSession}
              </p>
              <h3 className="mt-1 font-serif text-xl sm:text-2xl font-bold text-[#3B0A11]">
                Simple 4-Step Admission Process
              </h3>
              <ol className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
                {[
                  { step: '01', title: 'Online or Office Inquiry', desc: 'Submit inquiry online or visit the school office (8:00 AM–2:30 PM).' },
                  { step: '02', title: 'Campus Tour & Interaction', desc: 'Meet faculty & Principal for student interaction and wing guidance.' },
                  { step: '03', title: 'Document Verification', desc: 'Submit required certificates with the completed admission form.' },
                  { step: '04', title: 'Fee & Enrollment', desc: 'Confirm admission, collect uniform/book list & bus route pass.' },
                ].map((item) => (
                  <li key={item.step} className="rounded-lg border border-slate-200/80 bg-[#FAF9F6] p-3.5">
                    <span className="font-mono text-xs font-bold text-amber-700">Step {item.step}</span>
                    <p className="font-semibold text-[#3B0A11] mt-0.5">{item.title}</p>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.desc}</p>
                  </li>
                ))}
              </ol>
            </div>
            <div className="lg:col-span-5 lg:border-l lg:border-slate-200 lg:pl-8 flex flex-col justify-between">
              <div>
                <p className="text-xs font-semibold text-[#7C1D26] tracking-wide">
                  Documents Required
                </p>
                <ul className="mt-3 space-y-2 text-xs sm:text-sm text-slate-700">
                  <li>• Birth Certificate copy (mandatory for Nursery–Class I)</li>
                  <li>• Original Transfer Certificate (TC) from previous school</li>
                  <li>• Previous class Report Card / Marksheet</li>
                  <li>• Aadhaar Card copies (Student, Father &amp; Mother)</li>
                  <li>• 4 recent passport-size photographs of student</li>
                </ul>
              </div>
              <a
                href="#disclosure"
                className="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-[#7C1D26] hover:text-[#4E1016] hover:underline underline-offset-4 self-start"
              >
                <span>View School Circulars, Fee Rules &amp; Book List</span>
                <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Modern Facilities & Infrastructure (Asymmetric Bento Grid) */}
      <section id="facilities" className="py-16 sm:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs sm:text-sm font-semibold text-[#7C1D26] tracking-wide">
              Campus Infrastructure · Nayansand, Gaurabadshahpur
            </p>
            <h2 className="mt-2.5 text-3xl sm:text-4xl font-bold text-[#3B0A11] tracking-tight [text-wrap:balance]">
              Safe, Modern Facilities Designed for Everyday Learning
            </h2>
            <p className="mt-3 text-base text-slate-600 leading-relaxed">
              Every classroom, laboratory, and transport route is built to meet CBSE safety norms
              while giving students hands-on exposure to technology, science, and sports.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Bento Item 1 (2 cols): Smart Classrooms */}
            <article className="md:col-span-2 rounded-xl border border-slate-200 overflow-hidden bg-white grid grid-cols-1 sm:grid-cols-12">
              <div className="sm:col-span-7 aspect-[4/3] sm:aspect-auto sm:h-full bg-slate-100">
                <SafeImage
                  src={IMAGES.smartClassroom}
                  alt="Students learning in an interactive smart classroom at Suprabhat Children's Academy"
                  className="w-full h-full object-cover"
                  fallbackTitle="Smart Classrooms"
                />
              </div>
              <div className="sm:col-span-5 p-6 sm:p-7 flex flex-col justify-center bg-[#FAF9F6]">
                <Cpu className="w-5 h-5 text-[#7C1D26] mb-3" aria-hidden="true" />
                <h3 className="text-xl font-bold text-[#3B0A11]">
                  Classrooms &amp; Digital Learning
                </h3>
                <p className="mt-2.5 text-sm text-slate-600 leading-relaxed">
                  22 airy, sunlit 520 sq. ft. classrooms equipped with audio-visual teaching aids and
                  ergonomic seating for focused learning across every wing.
                </p>
              </div>
            </article>

            {/* Bento Item 2 (1 col): Safe Bus Transport */}
            <article className="rounded-xl bg-[#3B0A11] text-white p-6 sm:p-7 flex flex-col justify-center">
              <div className="w-10 h-10 rounded-lg bg-[#F59E0B] text-[#3B0A11] flex items-center justify-center mb-4">
                <Bus className="w-5 h-5" aria-hidden="true" />
              </div>
              <h3 className="text-xl font-bold text-white">Safe School Bus Transport</h3>
              <p className="mt-2.5 text-sm text-white/85 leading-relaxed">
                Dedicated GPS-enabled bus fleet covering Gaurabadshahpur, Nayansand, Azamgarh
                Road, Kheta Sarai corridor, and neighbouring villages with verified drivers and
                trained attendant support.
              </p>
            </article>

            {/* Bento Item 3 (1 col): Science & Computer Labs */}
            <article className="rounded-xl border border-slate-200 overflow-hidden bg-white flex flex-col">
              <div className="aspect-[4/3] bg-slate-100">
                <SafeImage
                  src={IMAGES.scienceComputerLab}
                  alt="Students performing experiments in the Science Lab at Suprabhat Children's Academy"
                  className="w-full h-full object-cover"
                  fallbackTitle="Science & IT Labs"
                />
              </div>
              <div className="p-6 flex-1">
                <h3 className="text-lg font-bold text-[#3B0A11]">
                  Science &amp; Computer Labs
                </h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Dedicated Physics, Chemistry, Biology apparatus and networked desktop workstations
                  with 150 Mbps fiber internet for practical CBSE experiments.
                </p>
              </div>
            </article>

            {/* Bento Item 4 (1 col): Library */}
            <article className="rounded-xl border border-slate-200 overflow-hidden bg-white flex flex-col">
              <div className="aspect-[4/3] bg-slate-100">
                <SafeImage
                  src={IMAGES.schoolLibrary}
                  alt="Students studying with faculty in the Library at Suprabhat Children's Academy"
                  className="w-full h-full object-cover"
                  fallbackTitle="School Library"
                />
              </div>
              <div className="p-6 flex-1">
                <h3 className="text-lg font-bold text-[#3B0A11]">Central Reading Library</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Quiet reading hall stocked with 4,500+ NCERT reference guides, Hindi &amp; English
                  literature, encyclopedias, and Olympiad workbooks.
                </p>
              </div>
            </article>

            {/* Bento Item 5 (1 col): Sports & Playground */}
            <article className="rounded-xl border border-slate-200 overflow-hidden bg-white flex flex-col">
              <div className="aspect-[4/3] bg-slate-100">
                <SafeImage
                  src={IMAGES.sportsPlayground}
                  alt="Students playing volleyball on the green playground at Suprabhat Children's Academy"
                  className="w-full h-full object-cover"
                  fallbackTitle="Sports & Playground"
                />
              </div>
              <div className="p-6 flex-1">
                <h3 className="text-lg font-bold text-[#3B0A11]">Sports &amp; Athletics Ground</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Fenced green campus ground for morning PT, yoga, volleyball, kho-kho, athletics,
                  and inter-house sports championships.
                </p>
              </div>
            </article>

            {/* Bento Item 6 (Full 3-col campus assurance strip): 24x7 CCTV & Hygiene */}
            <article className="md:col-span-3 rounded-xl border border-slate-200 bg-[#FAF9F6] p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="flex items-start gap-4 max-w-2xl">
                <div className="w-10 h-10 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0 mt-0.5">
                  <Camera className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-emerald-800">
                    <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                    <span>Campus Safety &amp; Sanitation Assurance</span>
                  </div>
                  <h3 className="mt-1 text-lg font-bold text-[#3B0A11]">
                    24×7 CCTV-Monitored Campus, RO Drinking Water &amp; Fire-Safe Infrastructure
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600">
                    Every corridor, entry gate, and classroom wing is under CCTV supervision with
                    verified visitor entry logs, separate sanitized boys&apos; and girls&apos;
                    washrooms, and PWD-certified building &amp; fire safety compliance.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onOpenModal()}
                className="w-full sm:w-auto px-5 py-3 rounded-lg bg-[#F59E0B] hover:bg-amber-400 text-[#3B0A11] font-semibold text-sm transition-colors sm:whitespace-nowrap shrink-0 cursor-pointer self-start md:self-center text-center"
              >
                Schedule a Campus Visit
              </button>
            </article>
          </div>
        </div>
      </section>
    </>
  );
}
