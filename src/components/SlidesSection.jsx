import React, { useState } from "react";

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

export function normalizeSlideEmbedUrl(url = "") {
  const trimmed = String(url || "").trim();
  if (!trimmed) return "";

  // Fix malformed "...trueembed?..." if present
  const cleaned = trimmed.replace(/trueembed\?/i, "true/embed?");

  // Convert Google Slides /edit or /view links to /embed
  const slideMatch = cleaned.match(
    /^https:\/\/docs\.google\.com\/presentation\/d\/([a-zA-Z0-9-_]+)/
  );
  if (slideMatch) {
    return `https://docs.google.com/presentation/d/${slideMatch[1]}/embed?start=false&loop=false&delayms=3000`;
  }

  return cleaned;
}

export default function SlidesSection({
  slides = SAMPLE_SLIDES,
  compact = false,
}) {
  const [activeSlideId, setActiveSlideId] = useState(null);

  const validSlides = Array.isArray(slides)
    ? slides.filter((s) => s && (s.embedUrl || s.externalUrl))
    : [];

  if (validSlides.length === 0) {
    return null;
  }

  const handleToggleSlide = (id) => {
    setActiveSlideId((prev) => (prev === id ? null : id));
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
          const resolvedEmbedUrl = normalizeSlideEmbedUrl(slide.embedUrl);
          const resolvedExternalUrl = slide.externalUrl || resolvedEmbedUrl;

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
                      Open Full
                    </a>
                  )}
                </div>
              </div>

              {/* Only mounts iframe while open; unmounts when closed to free memory */}
              {isOpen && resolvedEmbedUrl && (
                <div className="border-t border-slate-200 bg-slate-100 p-3">
                  <div className="relative w-full aspect-video rounded-xl overflow-hidden bg-slate-950">
                    <iframe
                      src={resolvedEmbedUrl}
                      title={slide.title || `Presentation ${index + 1}`}
                      loading="lazy"
                      allowFullScreen
                      referrerPolicy="no-referrer-when-downgrade"
                      className="w-full h-full border-0"
                    />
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
