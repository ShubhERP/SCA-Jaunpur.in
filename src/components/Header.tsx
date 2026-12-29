import { useState } from 'react';
import { Lock, Menu, X } from 'lucide-react';
import { DEFAULT_BRANDING, SCHOOL_INFO, toTelHref, type BrandingData } from '../data/schoolData';
import type { SeoPagePath } from '../data/seoContent';
import { SafeImage } from './SafeImage';

interface HeaderProps {
  branding?: BrandingData;
  isAdminLoggedIn: boolean;
  currentPath?: SeoPagePath;
  onNavigate?: (path: SeoPagePath, hash?: string) => void;
  onOpenModal: (preselectedClass?: string) => void;
  onOpenPortal: () => void;
}

const NAV_LINKS: { label: string; path: SeoPagePath; hash?: string }[] = [
  { label: 'About', path: '/about-school', hash: '#about' },
  { label: 'Academics', path: '/academics', hash: '#academics' },
  { label: 'Facilities', path: '/facilities', hash: '#facilities' },
  { label: 'Disclosure', path: '/mandatory-disclosure', hash: '#disclosure' },
  { label: 'TC Verify', path: '/transfer-certificate', hash: '#tc-verify' },
  { label: 'Gallery', path: '/activities-events', hash: '#gallery' },
];

export function Header({
  branding = DEFAULT_BRANDING,
  isAdminLoggedIn,
  currentPath = '/',
  onNavigate,
  onOpenModal,
  onOpenPortal,
}: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  function handleNavClick(
    e: React.MouseEvent<HTMLAnchorElement>,
    path: SeoPagePath,
    hash?: string
  ) {
    if (!onNavigate) return;
    e.preventDefault();
    if (currentPath === '/' && hash) {
      onNavigate('/', hash);
    } else {
      onNavigate(path);
    }
    setMobileMenuOpen(false);
  }

  return (
    <>
      {/* Slim Heritage Announcement Bar */}
      <div className="bg-[#3B0A11] text-white/90 text-[11px] sm:text-xs py-1.5 sm:py-2 px-3 sm:px-4 border-b border-white/10">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center sm:justify-between gap-x-4 gap-y-0.5">
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-2 gap-y-0.5 text-center sm:text-left">
            <span className="font-semibold text-amber-300 tracking-wide">
              Admissions Open · {branding.admissionSession || '2027–28'}
            </span>
            <span className="text-white/30 hidden sm:inline" aria-hidden="true">
              ·
            </span>
            <span className="text-white/85 hidden sm:inline">
              Nursery to Class XII (Science &amp; Commerce)
            </span>
          </div>
          <div className="hidden md:flex items-center gap-3 text-white/75 tabular-nums">
            <span>CBSE Affiliation No. {SCHOOL_INFO.affiliationNo}</span>
            <span className="text-white/30" aria-hidden="true">
              ·
            </span>
            <span>School Code {SCHOOL_INFO.schoolCode}</span>
            <span className="text-white/30" aria-hidden="true">
              ·
            </span>
            <a
              href={toTelHref(branding.contactPhone)}
              className="text-amber-300 hover:text-amber-200 font-medium transition-colors"
            >
              {branding.contactPhone || SCHOOL_INFO.phoneDisplay}
            </a>
          </div>
        </div>
      </div>

      {/* Executive Three-Zone Navigation Header */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200/90">
        <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-2 sm:gap-4 lg:gap-6">
          {/* Zone 1: Official Crest + Full Proud School Name */}
          <a
            href="/"
            onClick={(e) => {
              if (!onNavigate) return;
              e.preventDefault();
              onNavigate('/');
            }}
            className="flex items-center gap-2 sm:gap-3 min-w-0 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7C1D26]"
          >
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full overflow-hidden shrink-0 bg-white border border-slate-200">
              <SafeImage
                src={branding.logoUrl}
                alt="Suprabhat Children's Academy Crest"
                className="w-full h-full object-contain"
                fallbackTitle="SCA"
                loading="eager"
                width={36}
                height={36}
              />
            </div>
            <span className="text-[13px] sm:text-base lg:text-[17px] font-bold tracking-tight text-[#4E1016] leading-tight whitespace-normal sm:whitespace-nowrap max-w-[165px] sm:max-w-none">
              Suprabhat Children&apos;s Academy
            </span>
          </a>

          {/* Zone 2: Clean Single-Line Text Navigation (visible on wide desktop >=1280px so school name stays full & airy) */}
          <nav
            aria-label="Primary Navigation"
            className="hidden xl:flex items-center gap-5 text-sm font-medium text-slate-600"
          >
            {NAV_LINKS.map((item) => {
              const isActive = currentPath === item.path;
              return (
                <a
                  key={item.path}
                  href={item.path}
                  onClick={(e) => handleNavClick(e, item.path, item.hash)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`hover:text-[#7C1D26] hover:underline underline-offset-8 decoration-amber-500 decoration-2 transition-colors whitespace-nowrap shrink-0 py-1 ${
                    isActive ? 'text-[#7C1D26] font-semibold underline' : ''
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Portal Access & Primary Apply CTA */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenPortal}
              className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isAdminLoggedIn
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                  : 'text-[#7C1D26] hover:bg-[#FAF9F6] border border-slate-200'
              }`}
            >
              <Lock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{isAdminLoggedIn ? 'Admin Panel' : 'Portal Login'}</span>
            </button>

            <button
              type="button"
              onClick={() => onOpenModal()}
              className="px-3 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-[#3B0A11] bg-[#F59E0B] hover:bg-amber-400 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Apply Now
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open navigation menu'}
              className="xl:hidden inline-flex items-center justify-center gap-1.5 px-2.5 h-9 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors shrink-0 cursor-pointer"
            >
              {mobileMenuOpen ? (
                <X className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
              ) : (
                <Menu className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
              )}
              <span className="hidden sm:inline text-xs font-semibold">Menu</span>
            </button>
          </div>
        </div>

        {/* Navigation Drawer (below xl / tablet / mobile) */}
        {mobileMenuOpen && (
          <div className="xl:hidden bg-white border-t border-slate-200 px-4 py-4 shadow-lg">
            <nav aria-label="Mobile Navigation" className="grid grid-cols-2 gap-2">
              {NAV_LINKS.map((item) => (
                <a
                  key={item.path}
                  href={item.path}
                  onClick={(e) => handleNavClick(e, item.path, item.hash)}
                  className="px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-[#FAF9F6] hover:text-[#7C1D26] rounded-lg transition-colors"
                >
                  {item.label}
                </a>
              ))}
              <a
                href="/admissions"
                onClick={(e) => handleNavClick(e, '/admissions')}
                className="px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-[#FAF9F6] hover:text-[#7C1D26] rounded-lg transition-colors"
              >
                Admissions
              </a>
              <a
                href="/faqs"
                onClick={(e) => handleNavClick(e, '/faqs')}
                className="px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-[#FAF9F6] hover:text-[#7C1D26] rounded-lg transition-colors"
              >
                Parent FAQs
              </a>
              <a
                href="/contact"
                onClick={(e) => handleNavClick(e, '/contact', '#contact')}
                className="px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-[#FAF9F6] hover:text-[#7C1D26] rounded-lg transition-colors"
              >
                Contact
              </a>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  onOpenPortal();
                }}
                className="px-3 py-2.5 text-left text-sm font-semibold text-[#7C1D26] bg-[#FAF9F6] hover:bg-slate-100 rounded-lg transition-colors flex items-center gap-2 cursor-pointer"
              >
                <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{isAdminLoggedIn ? 'Admin Panel' : 'Portal / ERP'}</span>
              </button>
            </nav>
            <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
              <span>{SCHOOL_INFO.addressShort}</span>
              <a
                href={toTelHref(branding.contactPhone)}
                className="font-semibold text-[#7C1D26] whitespace-nowrap"
              >
                {branding.contactPhone || SCHOOL_INFO.phoneDisplay}
              </a>
            </div>
          </div>
        )}
      </header>
    </>
  );
}
