import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
      // Emits static route HTML files with unique title, meta description, canonical,
      // and Open Graph tags so static hosts (Cloudflare Pages / Netlify / Vercel) serve
      // crawler-ready SEO metadata without needing SSR.
      {
        name: 'prerender-seo-routes',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) return;
          const distDir = path.resolve(__dirname, 'dist');
          const indexPath = path.resolve(distDir, 'index.html');
          if (!fs.existsSync(indexPath)) return;
          const template = fs.readFileSync(indexPath, 'utf-8');
          const esc = (s: string) =>
            s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
          const routes: { path: string; title: string; description: string; h1: string; intro: string }[] = [
            {
              path: '/about-school',
              title: "About Suprabhat Children's Academy | CBSE Profile Jaunpur",
              description: "Learn about Suprabhat Children's Academy (Est. 2016), managed by Prabhashu Sansthan. View CBSE affiliation No. 2133192, leadership, vision, and school profile.",
              h1: "About Suprabhat Children's Academy, Jaunpur",
              intro: 'Co-educational English-medium CBSE Senior Secondary school managed by Prabhashu Sansthan (Est. 2016), Affiliation No. 2133192, School Code 71454.',
            },
            {
              path: '/cbse-school-in-jaunpur',
              title: "CBSE School in Jaunpur | Suprabhat Children's Academy",
              description: 'Looking for a trusted CBSE English medium school in Jaunpur? Explore Nursery to Class XII Science & Commerce, labs, transport, fees, and verified board results.',
              h1: 'CBSE English-Medium Education in Jaunpur — Nursery to Class XII',
              intro: 'Located on Azamgarh–Jaunpur Road at Nayansand, Gaurabadshahpur, serving families across Jaunpur district with Nursery to Class XII Science & Commerce.',
            },
            {
              path: '/cbse-school-in-gaurabadshahpur',
              title: "CBSE School in Gaurabadshahpur | Suprabhat Children's Academy",
              description: 'Co-educational CBSE school near Gaurabadshahpur Police Station, Nayansand, Jaunpur (222133). Check bus routes, Nursery–XII classes, fee structure & office hours.',
              h1: 'CBSE School in Nayansand, Gaurabadshahpur (Near Police Station)',
              intro: 'Serving Nayansand, Gaurabadshahpur, Kheta Sarai corridor, and neighbouring villages with GPS bus transport and CBSE Senior Secondary schooling.',
            },
            {
              path: '/admissions',
              title: 'School Admissions in Jaunpur | Nursery–Class XII | SCA',
              description: "Apply for admission at Suprabhat Children's Academy, Jaunpur. View eligibility, 4-step admission procedure, required documents, and transparent fee structure.",
              h1: 'CBSE School Admissions in Jaunpur & Gaurabadshahpur',
              intro: 'Fresh admissions open for Nursery to Class IX and Class XI (Science & Commerce) following U.P. Fee Regulation Act transparency.',
            },
            {
              path: '/academics',
              title: 'Academic Excellence & CBSE Streams | SCA Jaunpur',
              description: 'Explore NEP 2020 wings from Nursery to Class XII, NCERT curriculum, Senior Secondary Science (PCM/PCB) & Commerce streams, and verified CBSE board results.',
              h1: 'Academic Excellence, NEP 2020 Wings & Senior Secondary Streams',
              intro: 'Structured progression across Foundational, Preparatory, Middle, Secondary, and Senior Secondary (Science & Commerce) wings.',
            },
            {
              path: '/facilities',
              title: 'Campus Facilities & Safe Transport | SCA Jaunpur',
              description: '2.01-acre CBSE campus in Nayansand with 22 classrooms, Science & Computer labs, 4,500+ book library, playground, 24×7 CCTV, RO water, and GPS school buses.',
              h1: 'School Facilities, Laboratories & Student Safety Infrastructure',
              intro: '8,150 sq. mtr. campus featuring Science & IT labs, 150 Mbps fiber broadband, library, playground, CCTV, RO water, and GPS transport.',
            },
            {
              path: '/activities-events',
              title: 'Student Activities, Sports & Events | SCA Jaunpur',
              description: 'Browse Annual Cultural Functions, Sports Meet, Martial Arts, Yoga, Science Exhibitions, and creative competitions at Suprabhat Children’s Academy, Jaunpur.',
              h1: 'Student Activities, Sports & Cultural Events',
              intro: 'Annual cultural programs, sports championships, martial arts, yoga, and creative competitions at Suprabhat Children’s Academy.',
            },
            {
              path: '/why-choose-sca',
              title: "Why Choose Suprabhat Children's Academy | Jaunpur",
              description: 'Factual guide for parents comparing CBSE schools in Jaunpur and Gaurabadshahpur: affiliation records, 18:1 ratio, labs, fee transparency, and campus safety.',
              h1: "Why Parents Choose Suprabhat Children's Academy",
              intro: 'Verified CBSE affiliation (2133192), 18:1 student-teacher ratio, regulated fees, practical labs, and safe campus transport.',
            },
            {
              path: '/mandatory-disclosure',
              title: 'CBSE Mandatory Public Disclosure | SCA Jaunpur (2133192)',
              description: 'Official CBSE Appendix IX Mandatory Public Disclosure for Suprabhat Children’s Academy (Affiliation No. 2133192, School Code 71454): documents, fees, staff & infra.',
              h1: 'CBSE Mandatory Public Disclosure (Appendix IX)',
              intro: 'Verified institutional documents, safety certificates, fee schedule, SMC/PTA lists, faculty roster, and infrastructure records.',
            },
            {
              path: '/transfer-certificate',
              title: 'Transfer Certificate (TC) Verification | SCA Jaunpur',
              description: "Verify issued Transfer Certificates online for Suprabhat Children's Academy, Jaunpur using Admission Number, TC Number, or student name.",
              h1: 'Online Transfer Certificate (TC) Verification',
              intro: 'Search issued Transfer Certificates by Admission Number, TC Number, or student name on scajaunpur.in.',
            },
            {
              path: '/faqs',
              title: "Parent Information & FAQs | Suprabhat Children's Academy",
              description: 'Clear answers about CBSE affiliation, Nursery–XII admission process, Science & Commerce streams, fees, school bus routes, timings, and TC verification.',
              h1: 'Parent Information & Frequently Asked Questions',
              intro: 'Factual answers covering CBSE affiliation, admissions, fees, bus routes, timings, and Transfer Certificate verification.',
            },
            {
              path: '/contact',
              title: 'Contact & Campus Location | SCA Gaurabadshahpur, Jaunpur',
              description: "Visit or contact Suprabhat Children's Academy at Nayansand, Azamgarh–Jaunpur Road, Gaurabadshahpur, Jaunpur (222133). Call +91 75057 49760.",
              h1: 'Contact & Campus Location',
              intro: 'Village & Post Nayansand, Azamgarh–Jaunpur Road (Near Gaurabadshahpur Police Station), Jaunpur, UP – 222133. Phone: +91 75057 49760.',
            },
          ];
          for (const route of routes) {
            const canonical = `https://scajaunpur.in${route.path}`;
            const pageHtml = template
              .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(route.title)}</title>`)
              .replace(/<meta\s+name="description"\s+content="[^"]*"\s*\/>/, `<meta name="description" content="${esc(route.description)}" />`)
              .replace(/<link\s+rel="canonical"\s+href="[^"]*"\s*\/>/, `<link rel="canonical" href="${canonical}" />`)
              .replace(/<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/, `<meta property="og:url" content="${canonical}" />`)
              .replace(/<meta\s+property="og:title"\s+content="[^"]*"\s*\/>/, `<meta property="og:title" content="${esc(route.title)}" />`)
              .replace(/<meta\s+property="og:description"\s+content="[^"]*"\s*\/>/, `<meta property="og:description" content="${esc(route.description)}" />`)
              .replace(/<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/>/, `<meta name="twitter:title" content="${esc(route.title)}" />`)
              .replace(/<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/>/, `<meta name="twitter:description" content="${esc(route.description)}" />`)
              .replace(/<h1>[^<]*<\/h1>/, `<h1>${esc(route.h1)}</h1>`)
              .replace(/<noscript>\s*<main>\s*<h1>[^<]*<\/h1>\s*<p>[\s\S]*?<\/p>/, `<noscript><main><h1>${esc(route.h1)}</h1><p>${esc(route.intro)}</p>`);
            const routeDir = path.join(distDir, route.path.replace(/^\/+/, ''));
            fs.mkdirSync(routeDir, {recursive: true});
            fs.writeFileSync(path.join(routeDir, 'index.html'), pageHtml, 'utf-8');
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
