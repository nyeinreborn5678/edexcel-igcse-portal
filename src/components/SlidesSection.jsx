import React, { useState, useEffect } from "react";
import { ExternalLink, RotateCw } from "lucide-react";

export const SAMPLE_SLIDES = [
  {
    id: "slide-1",
    lessonId: "",
    subjectId: "4AC1",
    title: "Lesson 04: Introduction to Bookkeeping",
    subject: "Pearson Edexcel Accounting",
    summary: "Teaching Slides",
    embedUrl:
      "https://docs.google.com/presentation/d/1yTmlzHTuXFT3G4lb1ldX65a9fLABqMZW/embed?start=false&loop=false&delayms=3000",
    externalUrl:
      "https://docs.google.com/presentation/d/1yTmlzHTuXFT3G4lb1ldX65a9fLABqMZW/edit?usp=drive_link&ouid=113556351952134185477&rtpof=true&sd=true",
  },
  {
    id: "slide-2",
    lessonId: "",
    subjectId: "",
    title: "Lesson 05: Practical Walkthrough & Case Study",
    subject: "Applied Learning & Revision",
    summary: "Step-by-step breakdown and structured revision notes.",
    embedUrl: "",
    externalUrl: "",
  },
];

function isPdfLikeUrl(url = "") {
  const lower = String(url || "").trim().toLowerCase();
  if (!lower) return false;
  return (
    lower.includes(".pdf") ||
    lower.includes("application/pdf") ||
    lower.includes("mime=pdf")
  );
}

export function normalizeSlideEmbedUrl(url = "") {
  const trimmed = String(url || "").trim();
  if (!trimmed) return "";

  // Fix malformed "...trueembed?..." if present
  const cleaned = trimmed.replace(/trueembed\?/i, "true/embed?");

  // Preserve already-normalized Slides embed / pubembed / Drive preview links
  if (
    /^https:\/\/docs\.google\.com\/presentation\/d\/(e\/)?[^/]+\/(pubembed|embed)/i.test(
      cleaned
    ) ||
    /^https:\/\/drive\.google\.com\/(file\/d\/[^/]+\/preview|open\?.*id=)/i.test(
      cleaned
    )
  ) {
    return cleaned;
  }

  // Convert Google Slides /edit or /view links to /embed
  const slideMatch = cleaned.match(
    /^https:\/\/docs\.google\.com\/presentation\/d\/([a-zA-Z0-9-_]+)/
  );
  if (slideMatch) {
    return `https://docs.google.com/presentation/d/${slideMatch[1]}/embed?start=false&loop=false&delayms=3000`;
  }

  // Convert Google Drive /file/d/<ID>/view or /edit links (including PDFs in Drive) to /preview
  const driveFileMatch = cleaned.match(
    /^https:\/\/drive\.google\.com\/file\/d\/([a-zA-Z0-9-_]+)/
  );
  if (driveFileMatch) {
    return `https://drive.google.com/file/d/${driveFileMatch[1]}/preview`;
  }

  // Convert Google Drive ?id=<ID> links to /preview
  const driveIdMatch = cleaned.match(
    /^https:\/\/drive\.google\.com\/.*[?&]id=([a-zA-Z0-9-_]+)/
  );
  if (driveIdMatch) {
    return `https://drive.google.com/file/d/${driveIdMatch[1]}/preview`;
  }

  // Direct non-Drive .pdf URLs often fail or download inside iframes; return empty
  // so the UI opens them cleanly via externalUrl ("Open Full" / "Open in New Tab").
  if (isPdfLikeUrl(cleaned)) {
    return "";
  }

  return cleaned;
}

export default function SlidesSection({
  slides = [],
  compact = false,
}) {
  const validSlides = Array.isArray(slides)
    ? slides.filter((s) => s && (s.embedUrl || s.externalUrl))
    : [];

  const getInitialSlideKey = () => {
    const first = validSlides[0];
    if (!first) return null;
    return first.id || `${first.title || "slide"}-0`;
  };

  const [activeSlideId, setActiveSlideId] = useState(() => getInitialSlideKey());
  const [reloadKeys, setReloadKeys] = useState({});

  useEffect(() => {
    if (validSlides.length === 0) {
      setActiveSlideId(null);
      return;
    }
    const stillExists = validSlides.some(
      (s, i) => (s.id || `${s.title || "slide"}-${i}`) === activeSlideId
    );
    if (!stillExists) {
      setActiveSlideId(getInitialSlideKey());
    }
  }, [slides, activeSlideId]);

  if (validSlides.length === 0) {
    return null;
  }

  const handleToggleSlide = (id) => {
    setActiveSlideId((prev) => (prev === id ? null : id));
  };

  const handleReloadSlide = (slideKey) => {
    setReloadKeys((prev) => ({
      ...prev,
      [slideKey]: (prev[slideKey] || 0) + 1,
    }));
  };

  return (
    <section
      id="lesson-slides"
      aria-label="Lesson PowerPoint Slides"
      className={
        compact
          ? "w-full divide-y divide-slate-200"
          : "w-full max-w-5xl mx-auto px-4 py-8 divide-y divide-slate-200"
      }
    >
      <div className="divide-y divide-slate-200">
        {validSlides.map((slide, index) => {
          const slideKey = slide.id || `${slide.title || "slide"}-${index}`;
          const isOpen = activeSlideId === slideKey;
          const rawCandidateUrl = slide.embedUrl || slide.externalUrl || "";
          const resolvedEmbedUrl = normalizeSlideEmbedUrl(slide.embedUrl || slide.externalUrl);
          const resolvedExternalUrl = slide.externalUrl || slide.embedUrl || "";
          const isPdfDirect = isPdfLikeUrl(rawCandidateUrl) && !resolvedEmbedUrl;
          const reloadCount = reloadKeys[slideKey] || 0;

          return (
            <div key={slideKey} className="py-3 first:pt-0 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
                <div className="min-w-0">
                  {slide.subject && (
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-700">
                      {slide.subject}
                    </p>
                  )}
                  <h3 className="text-sm font-bold text-slate-900">
                    {slide.title || `Presentation ${index + 1}`}
                  </h3>
                </div>

                <div className="flex items-center gap-3 shrink-0 text-xs font-semibold">
                  {resolvedEmbedUrl && (
                    <button
                      type="button"
                      onClick={() => handleToggleSlide(slideKey)}
                      className="text-slate-900 hover:text-blue-700 underline underline-offset-4 cursor-pointer"
                    >
                      {isOpen ? "Hide Preview" : "Show Preview"}
                    </button>
                  )}

                  {resolvedExternalUrl && (
                    <a
                      href={resolvedExternalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-950"
                    >
                      <span>{isPdfDirect ? "Open PDF" : "Open Full"}</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  )}
                </div>
              </div>

              {isOpen && resolvedEmbedUrl && (
                <div className="space-y-2">
                  <div className="relative w-full aspect-video overflow-hidden bg-slate-950">
                    <iframe
                      key={`${slideKey}-${reloadCount}`}
                      src={resolvedEmbedUrl}
                      title={slide.title || `Presentation ${index + 1}`}
                      loading="lazy"
                      allowFullScreen
                      referrerPolicy="no-referrer-when-downgrade"
                      className="w-full h-full border-0"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                    <button
                      type="button"
                      onClick={() => handleReloadSlide(slideKey)}
                      className="inline-flex items-center gap-1 text-slate-700 hover:text-slate-950 font-semibold cursor-pointer"
                    >
                      <RotateCw className="w-3 h-3" />
                      <span>Reload Preview</span>
                    </button>

                    {resolvedExternalUrl && (
                      <a
                        href={resolvedExternalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-blue-700 hover:underline font-semibold"
                      >
                        <span>Open in New Tab</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      <footer className="pt-3 text-xs text-slate-600 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
        <p className="font-semibold">Instructor : Nyein Thu Aye</p>
        <p>
          <a
            href="mailto:success4myedu@gmail.com"
            className="text-blue-700 hover:underline font-medium"
          >
            success4myedu@gmail.com
          </a>
        </p>
      </footer>
    </section>
  );
}