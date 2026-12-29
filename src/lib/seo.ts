import { SCHOOL_INFO, type BrandingData } from '../data/schoolData';
import {
  ALL_SEO_PATHS,
  GOOGLE_MAPS_LINK,
  LOGO_URL,
  OG_IMAGE_URL,
  PARENT_FAQS,
  SEO_ROUTES,
  SITE_ORIGIN,
  type SeoPagePath,
} from '../data/seoContent';

export function normalizePathname(rawPath: string): SeoPagePath {
  const cleaned = rawPath.replace(/\/+$/, '') || '/';
  if ((ALL_SEO_PATHS as string[]).includes(cleaned)) {
    return cleaned as SeoPagePath;
  }
  return '/';
}

export function buildRouteJsonLd(
  path: SeoPagePath,
  branding?: Partial<BrandingData>
): Record<string, unknown> {
  const meta = SEO_ROUTES[path];
  const canonicalUrl = path === '/' ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}${path}`;

  const sameAs = [
    branding?.facebookUrl,
    branding?.instagramUrl,
    branding?.youtubeUrl,
    branding?.xUrl,
    branding?.whatsappChannelUrl,
  ]
    .map((u) => (u || '').trim())
    .filter((u) => /^https?:\/\//.test(u) && !/^https:\/\/www\.(facebook|instagram|youtube)\.com\/?$/.test(u));

  const schoolNode: Record<string, unknown> = {
    '@type': ['School', 'EducationalOrganization'],
    '@id': `${SITE_ORIGIN}/#school`,
    name: SCHOOL_INFO.name,
    alternateName: ['SCA Jaunpur', "Suprabhat Children's Academy Gaurabadshahpur"],
    url: `${SITE_ORIGIN}/`,
    logo: {
      '@type': 'ImageObject',
      url: LOGO_URL,
    },
    image: OG_IMAGE_URL,
    description:
      'Co-educational English-medium CBSE Senior Secondary school (Affiliation No. 2133192, School Code 71454) managed by Prabhashu Sansthan, offering Nursery to Class XII (Science & Commerce) in Nayansand, Gaurabadshahpur, Jaunpur, Uttar Pradesh.',
    foundingDate: String(SCHOOL_INFO.foundedYear),
    slogan: SCHOOL_INFO.motto,
    telephone: (branding?.contactPhone || '+91-75057-49760').trim(),
    email: SCHOOL_INFO.email,
    hasMap: GOOGLE_MAPS_LINK,
    address: {
      '@type': 'PostalAddress',
      streetAddress:
        'Village & Post Nayansand, Azamgarh–Jaunpur Road (Near Gaurabadshahpur Police Station)',
      addressLocality: 'Gaurabadshahpur, Jaunpur',
      addressRegion: 'Uttar Pradesh',
      postalCode: '222133',
      addressCountry: 'IN',
    },
    areaServed: [
      { '@type': 'City', name: 'Jaunpur' },
      { '@type': 'Place', name: 'Gaurabadshahpur' },
      { '@type': 'Place', name: 'Nayansand' },
      { '@type': 'Place', name: 'Kheta Sarai Corridor' },
      { '@type': 'Place', name: 'Azamgarh–Jaunpur Road' },
    ],
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
        opens: '08:00',
        closes: '14:30',
      },
    ],
    identifier: [
      {
        '@type': 'PropertyValue',
        name: 'CBSE Affiliation Number',
        value: SCHOOL_INFO.affiliationNo,
      },
      {
        '@type': 'PropertyValue',
        name: 'CBSE School Code',
        value: SCHOOL_INFO.schoolCode,
      },
      {
        '@type': 'PropertyValue',
        name: 'UDISE Code',
        value: SCHOOL_INFO.udiseCode,
      },
    ],
    parentOrganization: {
      '@type': 'Organization',
      name: SCHOOL_INFO.society,
    },
    ...(sameAs.length > 0 ? { sameAs } : {}),
  };

  const websiteNode: Record<string, unknown> = {
    '@type': 'WebSite',
    '@id': `${SITE_ORIGIN}/#website`,
    url: `${SITE_ORIGIN}/`,
    name: SCHOOL_INFO.name,
    inLanguage: 'en-IN',
    publisher: { '@id': `${SITE_ORIGIN}/#school` },
  };

  const breadcrumbNode: Record<string, unknown> = {
    '@type': 'BreadcrumbList',
    '@id': `${canonicalUrl}#breadcrumb`,
    itemListElement: meta.breadcrumb.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: item.path === '/' ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}${item.path}`,
    })),
  };

  const webPageNode: Record<string, unknown> = {
    '@type': 'WebPage',
    '@id': `${canonicalUrl}#webpage`,
    url: canonicalUrl,
    name: meta.title,
    description: meta.description,
    inLanguage: 'en-IN',
    isPartOf: { '@id': `${SITE_ORIGIN}/#website` },
    about: { '@id': `${SITE_ORIGIN}/#school` },
    breadcrumb: { '@id': `${canonicalUrl}#breadcrumb` },
  };

  const graph: Record<string, unknown>[] = [schoolNode, websiteNode, webPageNode, breadcrumbNode];

  if (path === '/' || path === '/faqs' || path === '/admissions' || path === '/cbse-school-in-jaunpur' || path === '/cbse-school-in-gaurabadshahpur') {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${canonicalUrl}#faq`,
      mainEntity: PARENT_FAQS.map((faq) => ({
        '@type': 'Question',
        name: faq.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: faq.answer,
        },
      })),
    });
  }

  return {
    '@context': 'https://schema.org',
    '@graph': graph,
  };
}

function upsertMeta(selector: string, attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function applyRouteSeoHead(path: SeoPagePath, branding?: Partial<BrandingData>): void {
  if (typeof document === 'undefined') return;
  const meta = SEO_ROUTES[path];
  const canonicalUrl = path === '/' ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}${path}`;

  document.title = meta.title;
  upsertMeta('meta[name="description"]', 'name', 'description', meta.description);
  upsertMeta('meta[name="keywords"]', 'name', 'keywords', meta.keywords);
  upsertMeta('meta[property="og:title"]', 'property', 'og:title', meta.title);
  upsertMeta('meta[property="og:description"]', 'property', 'og:description', meta.description);
  upsertMeta('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
  upsertMeta('meta[property="og:image"]', 'property', 'og:image', OG_IMAGE_URL);
  upsertMeta('meta[name="twitter:title"]', 'name', 'twitter:title', meta.title);
  upsertMeta('meta[name="twitter:description"]', 'name', 'twitter:description', meta.description);
  upsertMeta('meta[name="twitter:image"]', 'name', 'twitter:image', OG_IMAGE_URL);

  let canonicalEl = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!canonicalEl) {
    canonicalEl = document.createElement('link');
    canonicalEl.setAttribute('rel', 'canonical');
    document.head.appendChild(canonicalEl);
  }
  canonicalEl.setAttribute('href', canonicalUrl);

  let scriptEl = document.head.querySelector<HTMLScriptElement>('#sca-route-schema');
  if (!scriptEl) {
    scriptEl = document.createElement('script');
    scriptEl.id = 'sca-route-schema';
    scriptEl.type = 'application/ld+json';
    document.head.appendChild(scriptEl);
  }
  scriptEl.textContent = JSON.stringify(buildRouteJsonLd(path, branding));
}

export function initOptionalAnalytics(): void {
  if (typeof document === 'undefined') return;
  const env = import.meta.env as Record<string, string | undefined>;
  const verificationToken = (env.VITE_GOOGLE_SITE_VERIFICATION || '').trim();
  if (verificationToken) {
    upsertMeta(
      'meta[name="google-site-verification"]',
      'name',
      'google-site-verification',
      verificationToken
    );
  }

  const ga4Id = (env.VITE_GA4_MEASUREMENT_ID || '').trim();
  if (!ga4Id || !/^G-[A-Z0-9]+$/i.test(ga4Id)) return;
  if (document.getElementById('sca-ga4-loader')) return;

  const script = document.createElement('script');
  script.id = 'sca-ga4-loader';
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4Id)}`;
  document.head.appendChild(script);

  const inline = document.createElement('script');
  inline.id = 'sca-ga4-init';
  inline.textContent = `
    window.dataLayer = window.dataLayer || [];
    function gtag(){dataLayer.push(arguments);}
    gtag('js', new Date());
    gtag('config', '${ga4Id}', { anonymize_ip: true });
  `;
  document.head.appendChild(inline);
}
