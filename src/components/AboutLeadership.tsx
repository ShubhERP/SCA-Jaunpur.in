import { DEFAULT_BRANDING, IMAGES, SCHOOL_INFO, type BrandingData } from '../data/schoolData';
import { SafeImage } from './SafeImage';

interface AboutLeadershipProps {
  branding?: BrandingData;
}

export function AboutLeadership({ branding = DEFAULT_BRANDING }: AboutLeadershipProps) {
  return (
    <section id="about" className="py-16 sm:py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Editorial Heritage & Vision/Mission Split */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-start pb-14 border-b border-slate-200/90">
          <div className="lg:col-span-6">
            <p className="text-xs sm:text-sm font-semibold text-[#7C1D26] tracking-wide">
              About the Academy · Established {SCHOOL_INFO.foundedYear}
            </p>
            <h2 className="mt-2.5 text-3xl sm:text-4xl font-bold text-[#3B0A11] tracking-tight leading-[1.15] [text-wrap:balance]">
              Rooted in Indian Values, Built for Modern CBSE Excellence
            </h2>
            <p className="mt-5 text-base text-slate-600 leading-relaxed">
              Founded under the aegis of{' '}
              <span className="font-semibold text-slate-900">{SCHOOL_INFO.society}</span>,
              Suprabhat Children&apos;s Academy serves families across Nayansand, Gaurabadshahpur,
              and surrounding Jaunpur blocks with disciplined, affordable, and future-ready CBSE
              schooling from Nursery to Class XII (Science &amp; Commerce).
            </p>

            <dl className="mt-8 grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-4 pt-6 border-t border-slate-200/80 text-xs sm:text-sm">
              <div>
                <dt className="text-slate-500">CBSE Affiliation</dt>
                <dd className="mt-1 font-mono font-semibold text-[#7C1D26] tabular-nums break-words">
                  {SCHOOL_INFO.affiliationNo}
                </dd>
              </div>
              <div>
                <dt className="text-slate-500">School Code</dt>
                <dd className="mt-1 font-mono font-semibold text-[#7C1D26] tabular-nums break-words">
                  {SCHOOL_INFO.schoolCode}
                </dd>
              </div>
              <div className="col-span-2 sm:col-span-1">
                <dt className="text-slate-500">UDISE Code</dt>
                <dd className="mt-1 font-mono font-semibold text-[#7C1D26] tabular-nums break-words">
                  {SCHOOL_INFO.udiseCode}
                </dd>
              </div>
            </dl>
          </div>

          <div className="lg:col-span-6 divide-y divide-slate-200/90 border-t lg:border-t-0 border-slate-200/90">
            <div className="py-6 lg:pt-0">
              <div className="flex items-baseline gap-3">
                <span className="font-serif text-lg font-bold text-amber-600 tabular-nums">
                  01.
                </span>
                <h3 className="text-lg sm:text-xl font-bold text-[#3B0A11]">Our Vision</h3>
              </div>
              <p className="mt-2.5 text-sm sm:text-base text-slate-600 leading-relaxed sm:pl-8">
                To encourage the growing children of Nayansand, Gaurabadshahpur, and rural Jaunpur
                towards quality CBSE education—nurturing good virtues, scientific curiosity, social
                responsibility, and readiness for higher academic milestones.
              </p>
            </div>

            <div className="py-6">
              <div className="flex items-baseline gap-3">
                <span className="font-serif text-lg font-bold text-amber-600 tabular-nums">
                  02.
                </span>
                <h3 className="text-lg sm:text-xl font-bold text-[#3B0A11]">Our Mission</h3>
              </div>
              <p className="mt-2.5 text-sm sm:text-base text-slate-600 leading-relaxed sm:pl-8">
                To deliver a thinking, NEP 2020-aligned curriculum through small class ratios,
                hands-on science and computer labs, safe campus transport, and strong partnership
                between parents, faculty, and school management.
              </p>
            </div>
          </div>
        </div>

        {/* Executive Leadership Prospectus: 1. Founder -> 2. Director -> 3. Manager -> 4. Principal */}
        <div className="mt-14">
          <div className="mb-8 max-w-2xl">
            <p className="text-xs sm:text-sm font-semibold text-[#7C1D26] tracking-wide">
              Institutional Leadership · {SCHOOL_INFO.society}
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-bold text-[#3B0A11] tracking-tight">
              Messages from Our Leadership
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8 items-stretch">
            {/* 1. Founder's Desk — Smt. Prabhawati Pal */}
            <article className="rounded-xl bg-[#3B0A11] text-white p-6 sm:p-8 flex flex-col sm:flex-row gap-6 items-start">
              <div className="w-36 sm:w-44 shrink-0 rounded-lg overflow-hidden aspect-[4/4.8] bg-[#2B060B] border border-white/15 mx-auto sm:mx-0">
                <SafeImage
                  src={IMAGES.founderPortrait}
                  alt={`${SCHOOL_INFO.founderName}, Founder of Suprabhat Children's Academy`}
                  className="w-full h-full object-cover object-top"
                  fallbackTitle="Founder's Desk"
                />
              </div>

              <div className="flex-1 min-w-0 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-semibold text-amber-300 tracking-wide">
                    01 · From the Founder&apos;s Desk
                  </p>
                  <h3 className="mt-1.5 font-serif text-xl sm:text-2xl font-bold text-white">
                    {SCHOOL_INFO.founderName}
                  </h3>
                  <p className="text-xs font-semibold text-amber-200/95 mt-1 break-words">
                    Former Member of Legislative Council (Ex-MLC · Vidhan Parishad, U.P.)
                  </p>
                  <p className="text-xs text-white/75 mt-0.5 break-words">
                    Founder (Sansthapika) · {SCHOOL_INFO.society} · Est. {SCHOOL_INFO.foundedYear}
                  </p>
                  <blockquote className="mt-4 pt-4 border-t border-white/15 text-sm text-white/90 leading-relaxed">
                    &ldquo;Having served the people of Uttar Pradesh in public life as a Member of
                    the Legislative Council, I established Suprabhat Children&apos;s Academy with
                    one enduring mission: that the daughters and sons of Nayansand, Gaurabadshahpur,
                    and rural Jaunpur receive disciplined, values-based CBSE education right in
                    their homeland. True education enlightens the mind, builds character, and
                    empowers every family to progress with dignity.&rdquo;
                  </blockquote>
                </div>
              </div>
            </article>

            {/* 2. Director's Desk — Er. Subhash Chandra Pal */}
            <article className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-6 sm:p-8 flex flex-col sm:flex-row gap-6 items-start">
              <div className="w-36 sm:w-44 shrink-0 rounded-lg overflow-hidden aspect-[4/4.8] bg-gradient-to-b from-slate-100 to-slate-200 border border-slate-200 mx-auto sm:mx-0">
                <SafeImage
                  src={IMAGES.directorPortrait}
                  alt={`${SCHOOL_INFO.directorName}, Director (Engineer) of Suprabhat Children's Academy`}
                  className="w-full h-full object-cover object-top"
                  fallbackTitle="Director's Desk"
                />
              </div>

              <div className="flex-1 min-w-0 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-semibold text-[#7C1D26] tracking-wide">
                    02 · From the Director&apos;s Desk
                  </p>
                  <h3 className="mt-1.5 font-serif text-xl sm:text-2xl font-bold text-[#3B0A11]">
                    {SCHOOL_INFO.directorName}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 break-words">
                    Director (Engineer) · Infrastructure, STEM &amp; Academic Planning ·{' '}
                    <a
                      href={SCHOOL_INFO.directorPhoneHref}
                      className="font-semibold text-[#7C1D26] hover:underline whitespace-nowrap"
                    >
                      {SCHOOL_INFO.directorPhoneDisplay}
                    </a>
                  </p>
                  <blockquote className="mt-4 pt-4 border-t border-slate-200/90 text-sm text-slate-700 leading-relaxed">
                    &ldquo;As an engineer, I believe strong foundations define every lasting
                    structure—and in schooling, those foundations are scientific temper, modern
                    infrastructure, and disciplined execution. From safe airy classrooms and
                    well-equipped Science &amp; Computer labs to GPS-monitored transport, we
                    continually build a campus where Jaunpur&apos;s students thrive with global
                    confidence.&rdquo;
                  </blockquote>
                </div>
              </div>
            </article>

            {/* 3. Manager's Desk — Mr. Rohit Pratap Pal */}
            <article className="rounded-xl bg-[#3B0A11] text-white p-6 sm:p-8 flex flex-col sm:flex-row gap-6 items-start">
              <div className="w-36 sm:w-44 shrink-0 rounded-lg overflow-hidden aspect-[4/4.8] bg-[#2B060B] border border-white/15 mx-auto sm:mx-0">
                <SafeImage
                  src={branding.managerPhotoUrl}
                  alt={`${branding.managerName}, Manager of Suprabhat Children's Academy`}
                  className="w-full h-full object-cover object-top"
                  fallbackTitle="Manager's Desk"
                />
              </div>

              <div className="flex-1 min-w-0 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-semibold text-amber-300 tracking-wide">
                    03 · From the Manager&apos;s Desk
                  </p>
                  <h3 className="mt-1.5 font-serif text-xl sm:text-2xl font-bold text-white">
                    {branding.managerName}
                  </h3>
                  <p className="text-xs text-white/75 mt-1 break-words">
                    Manager · {SCHOOL_INFO.society} · {SCHOOL_INFO.managerEmail}
                  </p>
                  <blockquote className="mt-4 pt-4 border-t border-white/15 text-sm text-white/90 leading-relaxed">
                    &ldquo;The aim of the management body is to encourage the growing children of
                    our region towards quality education. We are committed to creating a thinking
                    curriculum that builds creativity, mental discipline, and strong moral values so
                    every student is prepared for life.&rdquo;
                  </blockquote>
                </div>
              </div>
            </article>

            {/* 4. Principal's Desk — Mr. Rajreet Pal */}
            <article className="rounded-xl border border-slate-200 bg-[#FAF9F6] p-6 sm:p-8 flex flex-col sm:flex-row gap-6 items-start">
              <div className="w-36 sm:w-44 shrink-0 rounded-lg overflow-hidden aspect-[4/4.8] bg-slate-100 border border-slate-200 mx-auto sm:mx-0">
                <SafeImage
                  src={branding.principalPhotoUrl}
                  alt={`${branding.principalName}, Principal of Suprabhat Children's Academy`}
                  className="w-full h-full object-cover object-top"
                  fallbackTitle="Principal's Desk"
                />
              </div>

              <div className="flex-1 min-w-0 flex flex-col justify-between">
                <div>
                  <p className="text-xs font-semibold text-[#7C1D26] tracking-wide">
                    04 · From the Principal&apos;s Desk
                  </p>
                  <h3 className="mt-1.5 font-serif text-xl sm:text-2xl font-bold text-[#3B0A11]">
                    {branding.principalName}
                  </h3>
                  <p className="text-xs text-slate-600 mt-1 break-words">
                    Principal · {SCHOOL_INFO.principalQualification} · Affiliation No.{' '}
                    {SCHOOL_INFO.affiliationNo}
                  </p>
                  <blockquote className="mt-4 pt-4 border-t border-slate-200/90 text-sm text-slate-700 leading-relaxed">
                    &ldquo;Every child has unique capabilities and deserves patient mentorship. At
                    SCA—Dawn of Excellence, management, teachers, and parents work as one team to
                    build academic clarity, ethical values, sports spirit, and confident
                    personalities.&rdquo;
                  </blockquote>
                </div>
              </div>
            </article>
          </div>
        </div>
      </div>
    </section>
  );
}
