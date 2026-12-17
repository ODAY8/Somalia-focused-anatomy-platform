import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';

interface LandingNavItem {
  readonly label: string;
  readonly to: string;
}

const LANDING_NAV_ITEMS: readonly LandingNavItem[] = [
  { label: 'Anatomy', to: '/anatomy' },
  { label: 'Systems', to: '/systems' },
  { label: 'Learning', to: '/learning' },
  { label: 'About', to: '/dashboard' },
] as const;

const HERO_VIDEO_MP4_SRC =
  import.meta.env.VITE_HERO_VIDEO_URL ?? '/videos/anatomy-hero.mp4';
const HERO_VIDEO_WEBM_SRC = '/videos/anatomy-hero.webm';

function VirtualAnatomyLogo() {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-7 w-7 sm:h-8 sm:w-8"
      aria-hidden="true"
    >
      <circle cx="18" cy="18" r="16" fill="#101820" />
      <circle
        cx="18"
        cy="18"
        r="12.5"
        stroke="#FFFFFF"
        strokeOpacity="0.22"
        strokeWidth="0.9"
      />
      <line
        x1="18"
        y1="6.5"
        x2="18"
        y2="29.5"
        stroke="#FFFFFF"
        strokeOpacity="0.3"
        strokeWidth="0.8"
      />
      <circle cx="18" cy="10.25" r="2.1" fill="#FFFFFF" />
      <path
        d="M10.25 14.9C12.7 13.75 15.2 13.25 18 13.25C20.8 13.25 23.3 13.75 25.75 14.9"
        stroke="#FFFFFF"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      <path
        d="M15.2 14.3L16.25 21.1H19.75L20.8 14.3"
        fill="#FFFFFF"
        fillOpacity="0.92"
      />
      <path
        d="M16.65 21.1L15.15 27.6M19.35 21.1L20.85 27.6"
        stroke="#FFFFFF"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Cinematic landing page adapted from the MotionSites.ai visual language
 * for Virtual Anatomy Lab, linking directly into the interactive 3D Anatomy Lab.
 */
export function LandingPage() {
  const [videoReady, setVideoReady] = useState(false);

  return (
    <div id="top" className="relative min-h-screen overflow-hidden bg-[#101820]">
      {/* Fullscreen background video with studio fallback */}
      <div
        className="pointer-events-none absolute inset-0 overflow-hidden bg-[#101820]"
        aria-hidden="true"
      >
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(65% 60% at 62% 42%, rgba(44, 78, 122, 0.28) 0%, rgba(16, 24, 32, 0.92) 68%, #101820 100%)',
          }}
        />
        <video
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          onLoadedData={() => setVideoReady(true)}
          onError={() => setVideoReady(false)}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
            videoReady ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <source src={HERO_VIDEO_WEBM_SRC} type="video/webm" />
          <source src={HERO_VIDEO_MP4_SRC} type="video/mp4" />
        </video>
        <div className="absolute inset-0 bg-[#101820]/40" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#101820]/85 via-[#101820]/30 to-[#101820]/35" />
        <div className="absolute inset-0 bg-gradient-to-r from-[#101820]/70 via-[#101820]/20 to-transparent" />
      </div>

      <div className="relative z-10 flex min-h-screen flex-col">
        {/* Centered two-pill navigation */}
        <header className="w-full px-4 pt-5 sm:px-6 sm:pt-7">
          <nav
            aria-label="Primary navigation"
            className="mx-auto flex w-fit max-w-full items-center justify-center gap-2 sm:gap-2.5"
          >
            <Link
              to="/"
              aria-label="Virtual Anatomy Lab"
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EDEDED] shadow-[0_8px_28px_rgba(0,0,0,0.28)] transition-transform duration-200 hover:scale-[1.03] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-[#101820] sm:h-11 sm:w-11"
            >
              <VirtualAnatomyLogo />
            </Link>

            <div className="flex items-center gap-4 rounded-xl bg-[#EDEDED] px-4 py-2.5 shadow-[0_8px_28px_rgba(0,0,0,0.28)] sm:gap-10 sm:px-8 sm:py-3">
              {LANDING_NAV_ITEMS.map((item) => (
                <Link
                  key={item.label}
                  to={item.to}
                  className="text-[12px] font-medium tracking-[-0.01em] text-[#6B7280] transition-colors duration-200 hover:text-[#111827] focus-visible:outline-none focus-visible:underline sm:text-[13px]"
                >
                  {item.label}
                </Link>
              ))}
            </div>
          </nav>
        </header>

        {/* Bottom-left hero content */}
        <main className="flex flex-1 items-end px-6 pb-10 sm:px-12 sm:pb-16 md:px-20 lg:px-28 lg:pb-20">
          <section
            aria-labelledby="hero-heading"
            className="w-full max-w-[440px] text-left"
          >
            <p className="text-[10.5px] font-medium uppercase tracking-[0.2em] text-[#B8D4FF] sm:text-[11px]">
              INTERACTIVE MEDICAL LEARNING
            </p>

            <h1
              id="hero-heading"
              className="mt-3.5 text-[2rem] font-medium leading-[1.1] tracking-tight text-white sm:mt-4 sm:text-[2.75rem]"
            >
              Explore the human body. Understand how life works.
            </h1>

            <p className="mt-4 text-[13px] leading-[1.65] text-white/75 sm:mt-5 sm:text-[14px]">
              Discover every structure, from bones and muscles to organs and
              their functions, through interactive 3D anatomy.
            </p>

            <div className="mt-7 flex flex-col items-start gap-3.5 sm:mt-8">
              <Link
                to="/anatomy"
                className="group inline-flex items-center gap-2.5 rounded-full bg-white px-5 py-2.5 text-[13px] font-medium text-[#101820] shadow-[0_8px_28px_rgba(0,0,0,0.28)] transition-all duration-200 hover:bg-[#EAF2FF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/85 focus-visible:ring-offset-2 focus-visible:ring-offset-[#101820] sm:px-6 sm:py-3 sm:text-[14px]"
              >
                <span>Explore Human Anatomy</span>
                <ArrowRight
                  className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </Link>

              <Link
                to="/learning"
                className="text-[12.5px] font-normal text-white/65 underline-offset-4 transition-colors duration-200 hover:text-white hover:underline focus-visible:outline-none focus-visible:text-white focus-visible:underline sm:text-[13px]"
              >
                Discover the learning experience
              </Link>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
