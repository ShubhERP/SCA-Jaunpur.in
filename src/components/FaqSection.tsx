import { useState } from 'react';
import { ArrowRight, ChevronDown } from 'lucide-react';
import { PARENT_FAQS, type SeoPagePath } from '../data/seoContent';

interface FaqSectionProps {
  compact?: boolean;
  onNavigate?: (path: SeoPagePath) => void;
  title?: string;
  eyebrow?: string;
}

export function FaqSection({
  compact = false,
  onNavigate,
  title = 'Frequently Asked Questions by Parents',
  eyebrow = 'Parent Information & Help Desk · Jaunpur & Gaurabadshahpur',
}: FaqSectionProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const items = compact ? PARENT_FAQS.slice(0, 6) : PARENT_FAQS;

  function handleNav(e: React.MouseEvent<HTMLAnchorElement>, path: SeoPagePath) {
    if (!onNavigate) return;
    e.preventDefault();
    onNavigate(path);
  }

  return (
    <section
      id="faqs"
      className="py-14 sm:py-20 bg-[#FAF9F6] border-t border-slate-200/90"
      aria-labelledby="faq-section-heading"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
          <div className="lg:col-span-4">
            <p className="text-xs sm:text-sm font-semibold text-[#7C1D26] tracking-wide">
              {eyebrow}
            </p>
            <h2
              id="faq-section-heading"
              className="mt-2.5 text-2xl sm:text-3xl font-bold text-[#3B0A11] tracking-tight [text-wrap:balance]"
            >
              {title}
            </h2>
            <p className="mt-3 text-sm text-slate-600 leading-relaxed">
              Verified answers covering CBSE affiliation, classes, admissions, fee transparency,
              school bus routes, and online Transfer Certificate verification.
            </p>

            <div className="mt-6 pt-5 border-t border-slate-200 space-y-2.5">
              <p className="text-xs font-semibold text-slate-500">Explore School Guides</p>
              <nav aria-label="Local & Information Guides" className="flex flex-col gap-2 text-sm">
                <a
                  href="/cbse-school-in-jaunpur"
                  onClick={(e) => handleNav(e, '/cbse-school-in-jaunpur')}
                  className="inline-flex items-center gap-1.5 text-[#7C1D26] hover:text-[#4E1016] font-medium hover:underline underline-offset-4"
                >
                  <span>CBSE School in Jaunpur</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
                <a
                  href="/cbse-school-in-gaurabadshahpur"
                  onClick={(e) => handleNav(e, '/cbse-school-in-gaurabadshahpur')}
                  className="inline-flex items-center gap-1.5 text-[#7C1D26] hover:text-[#4E1016] font-medium hover:underline underline-offset-4"
                >
                  <span>CBSE School in Gaurabadshahpur</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
                <a
                  href="/admissions"
                  onClick={(e) => handleNav(e, '/admissions')}
                  className="inline-flex items-center gap-1.5 text-[#7C1D26] hover:text-[#4E1016] font-medium hover:underline underline-offset-4"
                >
                  <span>School Admissions &amp; Fees</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
                {compact && (
                  <a
                    href="/faqs"
                    onClick={(e) => handleNav(e, '/faqs')}
                    className="inline-flex items-center gap-1.5 text-[#7C1D26] hover:text-[#4E1016] font-semibold hover:underline underline-offset-4 pt-1"
                  >
                    <span>View All {PARENT_FAQS.length} Parent FAQs</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                )}
              </nav>
            </div>
          </div>

          <div className="lg:col-span-8 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white overflow-hidden">
            {items.map((faq, idx) => {
              const isOpen = openIndex === idx;
              const panelId = `faq-panel-${idx}`;
              const btnId = `faq-trigger-${idx}`;
              return (
                <div key={faq.question}>
                  <h3 className="m-0">
                    <button
                      id={btnId}
                      type="button"
                      aria-expanded={isOpen}
                      aria-controls={panelId}
                      onClick={() => setOpenIndex(isOpen ? null : idx)}
                      className="w-full px-5 sm:px-6 py-4 sm:py-5 text-left flex items-start justify-between gap-4 hover:bg-[#FAF9F6] transition-colors cursor-pointer"
                    >
                      <span className="text-sm sm:text-base font-semibold text-[#3B0A11] leading-snug">
                        {faq.question}
                      </span>
                      <ChevronDown
                        className={`w-5 h-5 text-[#7C1D26] shrink-0 mt-0.5 transition-transform duration-200 ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </h3>
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={btnId}
                    className={isOpen ? 'px-5 sm:px-6 pb-5 pt-0.5' : 'hidden'}
                  >
                    <p className="text-xs font-semibold text-amber-700 mb-1">{faq.category}</p>
                    <p className="text-sm text-slate-600 leading-relaxed">{faq.answer}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
