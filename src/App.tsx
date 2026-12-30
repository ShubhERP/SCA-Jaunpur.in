import { useCallback, useEffect, useState } from 'react';
import { AboutLeadership } from './components/AboutLeadership';
import { AcademicsFacilities } from './components/AcademicsFacilities';
import { FaqSection } from './components/FaqSection';
import {
  AdmissionModal,
  FloatingWhatsApp,
  Footer,
  ToastBanner,
} from './components/FooterAndOverlays';
import { GalleryTestimonials } from './components/GalleryTestimonials';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { MandatoryDisclosure } from './components/MandatoryDisclosure';
import {
  PortalWorkspace,
  type AdminWorkspaceTab,
} from './components/PortalWorkspace';
import { SeoPageView } from './components/SeoPages';
import { TransferCertificateSection } from './components/TransferCertificateSection';
import {
  DEFAULT_BRANDING,
  DEFAULT_DISCLOSURE_DATA,
  GALLERY_ITEMS,
  type BrandingData,
  type ErpConfig,
  type GalleryItem,
  type MandatoryDisclosureData,
} from './data/schoolData';
import type { SeoPagePath } from './data/seoContent';
import { isStaticHostResponse } from './lib/apiFallback';
import { fetchPublicSiteDataFromFirestore, testFirestoreConnection } from './lib/firebase';
import {
  applyRouteSeoHead,
  initOptionalAnalytics,
  normalizePathname,
} from './lib/seo';

export default function App() {
  const [currentPath, setCurrentPath] = useState<SeoPagePath>(() =>
    typeof window !== 'undefined' ? normalizePathname(window.location.pathname) : '/'
  );
  const [modalOpen, setModalOpen] = useState(false);
  const [preselectedClass, setPreselectedClass] = useState<string | undefined>(undefined);
  const [portalOpen, setPortalOpen] = useState(false);
  const [portalAdminTab, setPortalAdminTab] = useState<AdminWorkspaceTab>('gallery');
  // Session token kept strictly in React memory (never persisted to localStorage/sessionStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);

  const [branding, setBranding] = useState<BrandingData>(DEFAULT_BRANDING);
  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>(GALLERY_ITEMS);
  const [disclosure, setDisclosure] = useState<MandatoryDisclosureData>(
    DEFAULT_DISCLOSURE_DATA
  );
  const [erpConfig, setErpConfig] = useState<ErpConfig>({
    enabled: false,
    erpUrl: '',
    providerLabel: 'SCA Jaunpur School ERP',
    notes: '',
  });

  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(
    null
  );

  const loadSiteData = useCallback(async () => {
    try {
      const res = await fetch('/api/site-data');
      if (res.ok && !isStaticHostResponse(res)) {
        const data = await res.json();
        if (data.branding) setBranding(data.branding);
        if (Array.isArray(data.gallery) && data.gallery.length > 0) {
          setGalleryItems(data.gallery);
        }
        if (data.disclosure) setDisclosure(data.disclosure);
        if (data.erpConfig) setErpConfig(data.erpConfig);
        return;
      }
    } catch {
      // Static hosting (Cloudflare Pages/Vercel/Netlify): fall back to Firebase Firestore
    }

    try {
      const cloud = await fetchPublicSiteDataFromFirestore();
      if (cloud.branding) setBranding(cloud.branding);
      if (Array.isArray(cloud.gallery) && cloud.gallery.length > 0) {
        setGalleryItems(cloud.gallery);
      }
      if (cloud.erpConfig) setErpConfig(cloud.erpConfig);
      if (cloud.disclosure) setDisclosure(cloud.disclosure);
    } catch {
      // Keep bundled real school defaults
    }
  }, []);

  useEffect(() => {
    loadSiteData();
    initOptionalAnalytics();
    void testFirestoreConnection();
  }, [loadSiteData]);

  useEffect(() => {
    function handlePopState() {
      setCurrentPath(normalizePathname(window.location.pathname));
    }
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  useEffect(() => {
    applyRouteSeoHead(currentPath, branding);
  }, [currentPath, branding]);

  const navigateTo = useCallback((path: SeoPagePath, hash?: string) => {
    if (typeof window === 'undefined') return;
    const normalized = normalizePathname(path);
    const targetUrl = hash ? `${normalized}${hash}` : normalized;
    if (window.location.pathname !== normalized || hash) {
      window.history.pushState({}, '', targetUrl);
    }
    setCurrentPath(normalized);
    if (hash) {
      window.setTimeout(() => {
        const id = hash.replace(/^#/, '');
        document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, []);

  const handleOpenModal = useCallback((cls?: string) => {
    setPreselectedClass(cls);
    setModalOpen(true);
  }, []);

  const handleOpenPortal = useCallback((tab: AdminWorkspaceTab = 'gallery') => {
    setPortalAdminTab(tab);
    setPortalOpen(true);
  }, []);

  const handleNotify = useCallback(
    (message: string, type: 'success' | 'error' = 'success') => {
      setToast({ message, type });
    },
    []
  );

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const admissionSession = branding.admissionSession || '2027–28';

  return (
    <div className="min-h-screen w-full overflow-x-clip flex flex-col bg-white text-slate-700">
      <Header
        branding={branding}
        isAdminLoggedIn={Boolean(authToken)}
        currentPath={currentPath}
        onNavigate={navigateTo}
        onOpenModal={handleOpenModal}
        onOpenPortal={() => handleOpenPortal('gallery')}
      />

      <main className="flex-1 min-w-0">
        {currentPath === '/' ? (
          <>
            <HeroSection
              branding={branding}
              onOpenModal={handleOpenModal}
              onNotify={handleNotify}
            />
            <AboutLeadership branding={branding} />
            <AcademicsFacilities
              admissionSession={admissionSession}
              onOpenModal={handleOpenModal}
            />
            <MandatoryDisclosure
              disclosure={disclosure}
              admissionSession={admissionSession}
              onOpenAdminDisclosure={() => handleOpenPortal('disclosure')}
            />
            <TransferCertificateSection onOpenAdminTc={() => handleOpenPortal('tc')} />
            <GalleryTestimonials
              galleryItems={galleryItems}
              admissionSession={admissionSession}
              onOpenModal={handleOpenModal}
              onOpenAdminGallery={() => handleOpenPortal('gallery')}
            />
            <FaqSection compact onNavigate={navigateTo} />
          </>
        ) : (
          <SeoPageView
            path={currentPath}
            branding={branding}
            galleryItems={galleryItems}
            disclosure={disclosure}
            admissionSession={admissionSession}
            onNavigate={navigateTo}
            onOpenModal={handleOpenModal}
            onOpenAdminDisclosure={() => handleOpenPortal('disclosure')}
            onOpenAdminTc={() => handleOpenPortal('tc')}
            onOpenAdminGallery={() => handleOpenPortal('gallery')}
          />
        )}
      </main>

      <Footer
        admissionSession={admissionSession}
        contactPhone={branding.contactPhone}
        socialLinks={{
          facebookUrl: branding.facebookUrl,
          instagramUrl: branding.instagramUrl,
          youtubeUrl: branding.youtubeUrl,
          xUrl: branding.xUrl,
          whatsappChannelUrl: branding.whatsappChannelUrl,
        }}
        onNavigate={navigateTo}
        onOpenModal={handleOpenModal}
        onOpenPortal={() => handleOpenPortal('gallery')}
      />

      <AdmissionModal
        open={modalOpen}
        initialClass={preselectedClass}
        onClose={() => setModalOpen(false)}
        onNotify={handleNotify}
      />

      <PortalWorkspace
        open={portalOpen}
        initialAdminTab={portalAdminTab}
        authToken={authToken}
        onAuthChange={setAuthToken}
        onSiteDataUpdated={loadSiteData}
        onClose={() => setPortalOpen(false)}
        onNotify={handleNotify}
        erpConfig={erpConfig}
      />

      <FloatingWhatsApp whatsappNumber={branding.whatsappNumber} />
      <ToastBanner toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
