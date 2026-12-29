import { useEffect, useMemo, useState } from 'react';
import { Calendar, ChevronLeft, ChevronRight, Images, X } from 'lucide-react';
import {
  GALLERY_ITEMS,
  PARENT_TESTIMONIALS,
  SCHOOL_INFO,
  type GalleryItem,
  type GalleryPhoto,
} from '../data/schoolData';
import { SafeImage } from './SafeImage';

interface GalleryTestimonialsProps {
  galleryItems?: GalleryItem[];
  admissionSession?: string;
  onOpenModal: (preselectedClass?: string) => void;
  onOpenAdminGallery?: () => void;
}

const CATEGORIES: ('All' | GalleryItem['category'])[] = [
  'All',
  'Events',
  'Sports',
  'Campus',
  'Academics',
  'Labs',
];

function getAlbumPhotos(item: GalleryItem): GalleryPhoto[] {
  if (Array.isArray(item.photos) && item.photos.length > 0) {
    return item.photos.filter((p) => Boolean(p && p.url));
  }
  return item.image ? [{ url: item.image, caption: item.caption }] : [];
}

export function GalleryTestimonials({
  galleryItems = GALLERY_ITEMS,
  admissionSession = '2027–28',
  onOpenModal,
  onOpenAdminGallery,
}: GalleryTestimonialsProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | GalleryItem['category']>('All');
  const [activeEventIndex, setActiveEventIndex] = useState<number | null>(null);
  const [activePhotoIndex, setActivePhotoIndex] = useState<number>(0);

  const filteredItems =
    selectedCategory === 'All'
      ? galleryItems
      : galleryItems.filter((item) => item.category === selectedCategory);

  const activeEvent =
    activeEventIndex !== null ? filteredItems[activeEventIndex] ?? null : null;

  const activeAlbumPhotos = useMemo(
    () => (activeEvent ? getAlbumPhotos(activeEvent) : []),
    [activeEvent]
  );

  const currentPhoto =
    activeAlbumPhotos[activePhotoIndex] ?? activeAlbumPhotos[0] ?? null;

  useEffect(() => {
    if (activeEventIndex === null) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setActiveEventIndex(null);
        return;
      }
      if (e.key === 'ArrowRight' && activeAlbumPhotos.length > 1) {
        setActivePhotoIndex((prev) => (prev + 1) % activeAlbumPhotos.length);
      }
      if (e.key === 'ArrowLeft' && activeAlbumPhotos.length > 1) {
        setActivePhotoIndex(
          (prev) => (prev - 1 + activeAlbumPhotos.length) % activeAlbumPhotos.length
        );
      }
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeEventIndex, activeAlbumPhotos.length]);

  function openEventAlbum(eventIdx: number) {
    setActiveEventIndex(eventIdx);
    setActivePhotoIndex(0);
  }

  return (
    <>
      {/* Event Albums & Photo Gallery with Category Filter & Multi-Photo Lightbox */}
      <section id="gallery" className="py-16 sm:py-24 bg-[#FAF9F6] border-t border-slate-200/90">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <p className="text-xs sm:text-sm font-semibold text-[#7C1D26] tracking-wide">
                Events, Celebrations &amp; Campus Albums
              </p>
              <h2 className="mt-2.5 text-3xl sm:text-4xl font-bold text-[#3B0A11] tracking-tight">
                Inside Suprabhat Children&apos;s Academy
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Click any event or campus card below to view all photos from that album.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-3 w-full lg:w-auto min-w-0">
              {/* Segmented Filter Tabs */}
              <div
                role="group"
                aria-label="Filter gallery albums by category"
                className="flex flex-nowrap overflow-x-auto sm:flex-wrap items-center gap-1 p-1 bg-slate-200/75 rounded-lg w-full sm:w-fit"
              >
                {CATEGORIES.map((cat) => {
                  const active = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cat);
                        setActiveEventIndex(null);
                      }}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                        active
                          ? 'bg-[#7C1D26] text-white shadow-xs'
                          : 'text-slate-600 hover:text-[#7C1D26]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>

              {onOpenAdminGallery && (
                <button
                  type="button"
                  onClick={onOpenAdminGallery}
                  className="px-3.5 py-2 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-[#7C1D26] cursor-pointer whitespace-nowrap"
                >
                  Update Events &amp; Photos
                </button>
              )}
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredItems.map((item, idx) => {
              const albumPhotos = getAlbumPhotos(item);
              const photoCount = albumPhotos.length || 1;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => openEventAlbum(idx)}
                  className="group text-left rounded-xl border border-slate-200 overflow-hidden bg-white hover:border-[#7C1D26]/45 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7C1D26] flex flex-col"
                >
                  <div className="relative aspect-[4/3] w-full bg-slate-100 overflow-hidden">
                    <SafeImage
                      src={item.image}
                      alt={item.title}
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      fallbackTitle={item.title}
                    />
                    <div
                      className="absolute inset-0 bg-gradient-to-t from-[#3B0A11]/70 via-transparent to-transparent flex items-end justify-between p-3.5"
                      aria-hidden="true"
                    >
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white bg-black/55 backdrop-blur-xs px-2.5 py-1 rounded-md">
                        <Images className="w-3.5 h-3.5 text-amber-300" />
                        <span>
                          {photoCount} {photoCount === 1 ? 'Photo' : 'Photos'} · View Event
                        </span>
                      </span>
                    </div>
                  </div>
                  <div className="p-5 flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500">
                        <span className="text-[#7C1D26] font-semibold">{item.category}</span>
                        {item.date && (
                          <span className="inline-flex items-center gap-1 tabular-nums text-slate-500">
                            <Calendar className="w-3 h-3" aria-hidden="true" />
                            <span>{item.date}</span>
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1.5 text-base font-bold text-[#3B0A11] group-hover:text-[#7C1D26] transition-colors">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {item.caption}
                      </p>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Parent Testimonials & Final Admission Banner */}
      <section className="py-16 sm:py-24 bg-white border-t border-slate-200/90">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs sm:text-sm font-semibold text-[#7C1D26] tracking-wide">
              Voices of Trust · Gaurabadshahpur &amp; Jaunpur Parents
            </p>
            <h2 className="mt-2.5 text-3xl sm:text-4xl font-bold text-[#3B0A11] tracking-tight [text-wrap:balance]">
              Why Families Choose Suprabhat Children&apos;s Academy
            </h2>
          </div>

          {/* Editorial Hairline-Divided Testimonials */}
          <div className="mt-10 rounded-xl border border-slate-200 bg-[#FAF9F6] grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-slate-200">
            {PARENT_TESTIMONIALS.map((review, idx) => (
              <article
                key={review.name}
                className="p-6 sm:p-8 flex flex-col justify-between"
              >
                <div>
                  <span className="font-serif text-2xl font-bold text-amber-600/80 leading-none select-none">
                    0{idx + 1}
                  </span>
                  <p className="mt-4 text-sm sm:text-base text-slate-700 leading-relaxed">
                    &ldquo;{review.quote}&rdquo;
                  </p>
                </div>
                <div className="mt-6 pt-4 border-t border-slate-200/80">
                  <p className="text-sm font-bold text-[#3B0A11]">{review.name}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{review.role}</p>
                </div>
              </article>
            ))}
          </div>

          {/* Campus Visit & Admission Banner */}
          <div className="mt-14 rounded-xl bg-[#3B0A11] text-white p-6 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-6 sm:gap-8">
            <div className="max-w-2xl">
              <p className="text-xs sm:text-sm font-semibold text-amber-300">
                Admissions Open · Session {admissionSession} (Nursery to Class XII · Science &amp;
                Commerce)
              </p>
              <h3 className="mt-2 font-serif text-2xl sm:text-3xl font-bold tracking-tight [text-wrap:balance]">
                Experience Our Classrooms &amp; Meet the Faculty in Person
              </h3>
              <p className="mt-3 text-sm sm:text-base text-white/85 leading-relaxed">
                Visit our Nayansand, Gaurabadshahpur campus with your child for a guided tour,
                interaction with Principal {SCHOOL_INFO.principalName}, and complete admission
                counselling.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 shrink-0 w-full lg:w-auto">
              <button
                type="button"
                onClick={() => onOpenModal()}
                className="w-full sm:w-auto px-6 py-3.5 rounded-lg bg-[#F59E0B] hover:bg-amber-400 text-[#3B0A11] font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap text-center"
              >
                Apply Now for {admissionSession}
              </button>
              <a
                href={SCHOOL_INFO.phoneHref}
                className="w-full sm:w-auto px-5 py-3.5 rounded-lg border border-white/25 hover:bg-white/10 text-white font-semibold text-sm transition-colors whitespace-nowrap text-center"
              >
                Call {SCHOOL_INFO.phoneDisplay}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Multi-Photo Event Album Modal */}
      {activeEvent && currentPhoto && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/90 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label={activeEvent.title}
          onClick={() => setActiveEventIndex(null)}
        >
          <div
            className="relative max-w-4xl w-full bg-white rounded-xl overflow-hidden shadow-2xl max-h-[94vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Album Header */}
            <div className="px-4 sm:px-6 py-3.5 border-b border-slate-200 flex items-center justify-between gap-3 bg-[#FAF9F6]">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#7C1D26]">
                  {activeEvent.category}
                  {activeEvent.date ? ` · ${activeEvent.date}` : ''}
                </p>
                <h4 className="text-base sm:text-lg font-bold text-[#3B0A11] truncate">
                  {activeEvent.title}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setActiveEventIndex(null)}
                aria-label="Close event album"
                className="p-2 rounded-lg text-slate-600 hover:bg-slate-200 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Active Photo Stage */}
            <div className="relative bg-slate-900 aspect-[16/10] w-full shrink-0">
              <SafeImage
                src={currentPhoto.url}
                alt={currentPhoto.caption || activeEvent.title}
                className="w-full h-full object-contain"
                fallbackTitle={activeEvent.title}
              />

              {activeAlbumPhotos.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous photo in event"
                    onClick={() =>
                      setActivePhotoIndex(
                        (activePhotoIndex - 1 + activeAlbumPhotos.length) %
                          activeAlbumPhotos.length
                      )
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 p-2.5 rounded-lg bg-black/65 text-white hover:bg-black/85 cursor-pointer"
                  >
                    <ChevronLeft className="w-5 h-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next photo in event"
                    onClick={() =>
                      setActivePhotoIndex((activePhotoIndex + 1) % activeAlbumPhotos.length)
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2.5 rounded-lg bg-black/65 text-white hover:bg-black/85 cursor-pointer"
                  >
                    <ChevronRight className="w-5 h-5" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>

            {/* Caption + Event Photo Thumbnail Strip */}
            <div className="p-4 sm:p-5 bg-white overflow-y-auto space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <p className="text-sm text-slate-700">
                  {currentPhoto.caption || activeEvent.caption}
                </p>
                <span className="text-xs font-mono font-semibold text-[#7C1D26] tabular-nums shrink-0">
                  Photo {activePhotoIndex + 1} / {activeAlbumPhotos.length}
                </span>
              </div>

              {activeAlbumPhotos.length > 1 && (
                <div className="pt-3 border-t border-slate-100">
                  <p className="text-[11px] font-semibold text-slate-500 mb-2">
                    All Photos in this Event ({activeAlbumPhotos.length})
                  </p>
                  <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                    {activeAlbumPhotos.map((photo, pIdx) => {
                      const isCurrent = pIdx === activePhotoIndex;
                      return (
                        <button
                          key={`${photo.url}-${pIdx}`}
                          type="button"
                          onClick={() => setActivePhotoIndex(pIdx)}
                          aria-label={`View photo ${pIdx + 1}`}
                          className={`relative w-20 h-14 sm:w-24 sm:h-16 rounded-lg overflow-hidden shrink-0 border-2 transition-all cursor-pointer ${
                            isCurrent
                              ? 'border-[#7C1D26] ring-2 ring-[#7C1D26]/30'
                              : 'border-slate-200 opacity-75 hover:opacity-100'
                          }`}
                        >
                          <SafeImage
                            src={photo.url}
                            alt={photo.caption || `${activeEvent.title} photo ${pIdx + 1}`}
                            className="w-full h-full object-cover"
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
