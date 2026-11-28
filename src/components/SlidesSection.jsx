import React, { useState } from "react";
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
  const [activeSlideId, setActiveSlideId] = useState(null);
  const [reloadKeys, setReloadKeys] = useState({});

  const validSlides = Array.isArray(slides)
    ? slides.filter((s) => s && (s.embedUrl || s.externalUrl))
    : [];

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
          ? "w-full bg-white border border-slate-200 rounded-2xl p-5 shadow-sm"
          : "w-full max-w-5xl mx-auto px-4 py-8"
      }
    >
      {/* Section Header */}
      <div className="mb-4 border-b border-slate-200 pb-3">
        <h2 className="text-lg font-bold text-slate-900">
          Lesson Slides &amp; Presentations
        </h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Tap &ldquo;Load Slides&rdquo; to open the presentation on demand without slowing down the portal.
        </p>
      </div>

      {/* Slides List (Lazy / On-Demand Mount & Unmount) */}
      <div className="space-y-3">
        {validSlides.map((slide, index) => {
          const slideKey = slide.id || `${slide.title || "slide"}-${index}`;
          const isOpen = activeSlideId === slideKey;
          const rawCandidateUrl = slide.embedUrl || slide.externalUrl || "";
          const resolvedEmbedUrl = normalizeSlideEmbedUrl(slide.embedUrl || slide.externalUrl);
          const resolvedExternalUrl = slide.externalUrl || slide.embedUrl || "";
          const isPdfDirect = isPdfLikeUrl(rawCandidateUrl) && !resolvedEmbedUrl;
          const reloadCount = reloadKeys[slideKey] || 0;

          return (
            <div
              key={slideKey}
              className="rounded-xl border border-slate-200 bg-slate-50/60 overflow-hidden"
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 p-3.5 bg-white">
                <div className="min-w-0">
                  {slide.subject && (
                    <span className="inline-block text-[11px] font-semibold text-blue-700 bg-blue-50 px-2.5 py-0.5 rounded-full mb-1">
                      {slide.subject}
                    </span>
                  )}
                  <h3 className="text-sm font-bold text-slate-900">
                    {slide.title || `Presentation ${index + 1}`}
                  </h3>
                  {slide.summary && (
                    <p className="text-xs text-slate-600 mt-0.5">
                      {slide.summary}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {resolvedEmbedUrl && (
                    <button
                      type="button"
                      onClick={() => handleToggleSlide(slideKey)}
                      className="px-3.5 py-2 text-xs font-semibold rounded-xl bg-slate-900 text-white hover:bg-slate-800 transition cursor-pointer"
                    >
                      {isOpen ? "Hide Slides" : "Load Slides"}
                    </button>
                  )}

                  {resolvedExternalUrl && (
                    <a
                      href={resolvedExternalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-2 text-xs font-semibold rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 transition"
                    >
                      {isPdfDirect ? "Open PDF" : "Open Full"}
                    </a>
                  )}
                </div>
              </div>

              {/* Only mounts iframe while open; unmounts when closed to free memory */}
              {isOpen && resolvedEmbedUrl && (
                <div className="border-t border-slate-200 bg-slate-100 p-3 space-y-2.5">
                  <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-slate-950">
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

                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 px-1 text-[11px] text-slate-600">
                    <span>
                      Trouble viewing in the embedded player? Reload or open directly in a new tab.
                    </span>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleReloadSlide(slideKey)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 font-semibold transition cursor-pointer"
                      >
                        <RotateCw className="w-3 h-3" />
                        <span>Reload Embed</span>
                      </button>

                      {resolvedExternalUrl && (
                        <a
                          href={resolvedExternalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600 text-white hover:bg-blue-500 font-semibold transition"
                        >
                          <span>Open in New Tab</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Instructor Footer */}
      <footer className="mt-5 pt-3 border-t border-slate-200 text-xs text-slate-700 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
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
