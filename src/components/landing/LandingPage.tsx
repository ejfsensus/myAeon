"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { questions } from "./faq";
import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUpRight,
  AudioLines,
  Check,
  ChevronDown,
  Compass,
  FileDown,
  Heart,
  Menu,
  Moon,
  Orbit,
  Pause,
  Play,
  ShieldCheck,
  Sparkles,
  Sun,
  X,
} from "lucide-react";
import type { ThemeMode } from "@/components/ui/types";
import ChartIllustration from "./ChartIllustration";
import "./landing.css";

const OrbitScene = dynamic(() => import("./OrbitScene"), { ssr: false });
const HowItWorksModal = dynamic(
  () => import("@/components/ui/HowItWorksModal"),
  { ssr: false },
);
const horizons = ["Today", "3 days", "Week", "Month"] as const;
const reflections = {
  Today: {
    title: "Make room for what matters.",
    copy: "A small pause can change the shape of your day. Notice where your attention is going, and choose one thing worth giving it to.",
    prompt: "What deserves a little more of your presence today?",
  },
  "3 days": {
    title: "Give a new thought some space.",
    copy: "You do not need to turn every possibility into a plan. Let a conversation, an idea or a quiet moment show you what feels worth exploring.",
    prompt: "Which possibility would you like to stay curious about?",
  },
  Week: {
    title: "Find a rhythm that feels like yours.",
    copy: "Look at the balance between what you give and what restores you. A useful boundary can make space for a more wholehearted yes.",
    prompt: "Where could a gentler pace help you show up more fully?",
  },
  Month: {
    title: "Look at the bigger picture.",
    copy: "Some patterns become clearer with a little distance. Return to what you value, and let that shape the next small step you take.",
    prompt: "What would you like to carry forward, and what can you release?",
  },
};


function EnterLink({
  children = "Open myAeon",
  secondary = false,
}: {
  children?: React.ReactNode;
  secondary?: boolean;
}) {
  return (
    <Link
      href="/app"
      prefetch={false}
      className={`landing-button ${secondary ? "landing-button-secondary" : "landing-button-primary"}`}
    >
      {children}
      <ArrowUpRight size={17} aria-hidden="true" />
    </Link>
  );
}

export default function LandingPage() {
  const [theme, setTheme] = useState<ThemeMode>("dark");
  const [menuOpen, setMenuOpen] = useState(false);
  const [paused, setPaused] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [horizon, setHorizon] = useState<(typeof horizons)[number]>("Today");
  const menuButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!guideOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, [guideOpen]);
  useEffect(() => {
    try {
      const saved = localStorage.getItem("aeon-theme");
      if (saved === "light" || saved === "dark") setTheme(saved);
    } catch {
      /* Browsing stays available when storage is blocked. */
    }
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.body.dataset.theme = theme;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute("content", theme === "dark" ? "#050616" : "#eef6f9");
  }, [theme]);
  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    try {
      localStorage.setItem("aeon-theme", next);
    } catch {
      /* Preference is optional. */
    }
  }
  const reflection = reflections[horizon];
  return (
    <div
      className="landing"
      data-theme={theme}
      data-motion={paused ? "paused" : "playing"}
    >
      <a className="landing-skip" href="#main">
        Skip to content
      </a>
      <header
        className="landing-header"
        onKeyDown={(event) => {
          if (event.key === "Escape" && menuOpen) {
            setMenuOpen(false);
            menuButton.current?.focus();
          }
        }}
      >
        <div className="landing-header-inner">
          <Link href="/" aria-label="myAeon home" className="landing-brand">
            <Image
              src="/brand/my-aeon-wordmark.png"
              alt="myAeon"
              width={1456}
              height={449}
              sizes="132px"
              priority
            />
          </Link>
          <nav
            className={`landing-nav ${menuOpen ? "is-open" : ""}`}
            id="landing-navigation"
            aria-label="Main navigation"
          >
            <a href="#experience" onClick={() => setMenuOpen(false)}>
              The experience
            </a>
            <a href="#how-it-works" onClick={() => setMenuOpen(false)}>
              How it works
            </a>
            <a href="#questions" onClick={() => setMenuOpen(false)}>
              Questions
            </a>
            <Link href="/app" prefetch={false} className="landing-mobile-enter">
              Open myAeon <ArrowUpRight size={16} aria-hidden="true" />
            </Link>
          </nav>
          <div className="landing-header-actions">
            <button
              type="button"
              className="landing-icon-button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
            >
              {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <Link href="/app" prefetch={false} className="landing-header-enter">
              Open myAeon <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
            <button
              ref={menuButton}
              type="button"
              className="landing-menu-button landing-icon-button"
              aria-label={menuOpen ? "Close navigation" : "Open navigation"}
              aria-expanded={menuOpen}
              aria-controls="landing-navigation"
              onClick={() => setMenuOpen((open) => !open)}
            >
              {menuOpen ? <X size={21} /> : <Menu size={21} />}
            </button>
          </div>
        </div>
      </header>

      <main id="main">
        <section
          className="landing-hero landing-container"
          aria-labelledby="landing-title"
        >
          <div className="landing-hero-copy">
            <p className="landing-eyebrow">
              <span className="landing-spark" /> YOUR COSMIC ASTROLOGICAL GUIDE
            </p>
            <h1 id="landing-title">
              A little perspective.
              <br />
              <span>A wider sky.</span>
            </h1>
            <p className="landing-hero-description">
              Meet yourself in the bigger picture. Explore your sky, understand
              your patterns, and find a thoughtful way into the day.
            </p>
            <div className="landing-hero-actions">
              <EnterLink>Explore your sky</EnterLink>
              <a href="#experience" className="landing-text-link">
                Discover myAeon <ArrowDown size={16} aria-hidden="true" />
              </a>
            </div>
            <p className="landing-hero-note">
              Astrology as reflection. The choices remain yours.
            </p>
          </div>
          <div className="landing-orbit-panel">
            <div className="landing-orbit-meta">
              <span>
                <span className="landing-status-dot" /> A DIFFERENT KIND OF
                PERSPECTIVE
              </span>
              <Orbit size={17} aria-hidden="true" />
            </div>
            <div
              className="landing-orbit-art"
              role="img"
              aria-label="A slowly rotating three-dimensional solar orrery, with golden orbital rings and textured planets. An artistic illustration, not the current sky."
            >
              <div className="landing-orbit-fallback" aria-hidden="true">
                <div className="landing-fallback-ring" />
                <div className="landing-fallback-ring" />
                <div className="landing-fallback-ring" />
                <div className="landing-fallback-ring" />
                <div className="landing-fallback-sun" />
                <i />
                <i />
              </div>
              <OrbitScene paused={paused} light={theme === "light"} />
              <div
                className="landing-orbit-label landing-orbit-label-one"
                aria-hidden="true"
              >
                <span>☉</span> THE CENTRE OF YOUR SKY
              </div>
              <div
                className="landing-orbit-label landing-orbit-label-two"
                aria-hidden="true"
              >
                A WORLD OF POSSIBILITY <span>↗</span>
              </div>
            </div>
            <div className="landing-orbit-footer">
              <span>
                SOLAR SYSTEM <i /> ILLUSTRATIVE VIEW
              </span>
              <button
                type="button"
                className="landing-motion-button"
                onClick={() => setPaused((value) => !value)}
                aria-label={
                  paused
                    ? "Resume decorative animations"
                    : "Pause decorative animations"
                }
                aria-pressed={paused}
              >
                {paused ? <Play size={12} /> : <Pause size={12} />}
                <span>{paused ? "Resume" : "Pause"} motion</span>
              </button>
            </div>
          </div>
          <div className="landing-hero-index">
            <span>01 / A MOMENT OF DISCOVERY</span>
            <a href="#experience" aria-label="Scroll to the experience">
              <ArrowDown size={16} />
            </a>
            <span>LOOK UP. LOOK WITHIN.</span>
          </div>
        </section>

        <div className="landing-capabilities">
          <div className="landing-container">
            <span>
              <Orbit size={17} /> An immersive sky
            </span>
            <span>
              <Compass size={17} /> A personal perspective
            </span>
            <span>
              <AudioLines size={17} /> A voice to guide you
            </span>
            <span>
              <FileDown size={17} /> Something to keep
            </span>
          </div>
        </div>

        <section
          id="experience"
          className="landing-experience landing-container"
          aria-labelledby="experience-title"
        >
          <div className="landing-section-heading">
            <p className="landing-eyebrow">THE MYAEON EXPERIENCE</p>
            <h2 id="experience-title">
              The sky is expansive.
              <br />
              <span>Make it personal.</span>
            </h2>
            <p>
              From the movement of the planets to the patterns that make you, a
              space to explore with curiosity.
            </p>
          </div>
          <article className="landing-reading-feature">
            <div className="landing-feature-copy">
              <span className="landing-feature-icon">
                <Sparkles size={22} />
              </span>
              <p className="landing-eyebrow">01 / READ YOUR MOMENT</p>
              <h3>
                A reading for the
                <br />
                life you’re living.
              </h3>
              <p>
                Bring your birth details and a sky date. myAeon turns planetary
                context into a personal, AI-generated reflection across love,
                purpose, body and your inner world.
              </p>
              <p>
                Take a moment for today, or look across the next three days,
                week and month. Read it quietly, listen to the narration, or
                keep a beautifully designed PDF.
              </p>
              <div className="landing-mini-tags">
                <span>
                  <AudioLines size={14} /> Read or listen
                </span>
                <span>
                  <FileDown size={14} /> Keep your PDF
                </span>
              </div>
              <EnterLink secondary>Find your perspective</EnterLink>
            </div>
            <div className="landing-reading-preview">
              <div className="landing-preview-heading">
                <span>
                  <Sparkles size={14} /> YOUR READING
                </span>
                <span>ILLUSTRATIVE EXAMPLE</span>
              </div>
              <div
                className="landing-horizons"
                role="group"
                aria-label="Preview a reading horizon"
              >
                {horizons.map((item) => (
                  <button
                    type="button"
                    key={item}
                    onClick={() => setHorizon(item)}
                    aria-pressed={horizon === item}
                  >
                    {item}
                  </button>
                ))}
              </div>
              <div
                className="landing-reflection"
                aria-live="polite"
                aria-atomic="true"
              >
                <p className="landing-eyebrow">
                  {horizon.toUpperCase()} / INNER WORLD
                </p>
                <h4>{reflection.title}</h4>
                <p>{reflection.copy}</p>
                <div className="landing-reflection-prompt">
                  <span>AN INVITATION TO REFLECT</span>
                  <p>{reflection.prompt}</p>
                </div>
              </div>
              <div className="landing-reading-domains">
                <span>
                  <Heart size={13} /> Love
                </span>
                <span>
                  <Compass size={13} /> Purpose
                </span>
                <span>
                  <Sun size={13} /> Body
                </span>
                <span>
                  <Moon size={13} /> Inner world
                </span>
              </div>
            </div>
          </article>

          <div className="landing-feature-pair">
            <article className="landing-chart-feature">
              <div className="landing-chart-visual">
                <ChartIllustration />
                <span className="landing-visual-caption">
                  NATAL PATTERNS / ILLUSTRATIVE CHART
                </span>
                <div className="landing-chart-badge">
                  <span>☉</span> YOUR ORIGINAL CONSTELLATION
                </div>
              </div>
              <div className="landing-feature-copy">
                <p className="landing-eyebrow">02 / UNDERSTAND YOUR PATTERNS</p>
                <h3>More than your Sun sign.</h3>
                <p>
                  Explore your natal and transit wheels, then go deeper with an
                  independent Standard or Deep birth profile. Discover themes in
                  communication, emotional needs, relationships, motivation and
                  growth.
                </p>
                <a href="/app" className="landing-text-link">
                  Explore your birth chart <ArrowUpRight size={16} />
                </a>
              </div>
            </article>
            <article className="landing-sky-feature">
              <div className="landing-mini-sky" aria-hidden="true">
                <div className="landing-mini-sky-ring" />
                <div className="landing-mini-sky-ring" />
                <div className="landing-mini-sky-ring" />
                <div className="landing-mini-planet">
                  <span />
                </div>
                <span className="landing-mini-label">
                  ♄ &nbsp; SATURN<span>Structure · time · mastery</span>
                </span>
                <span className="landing-mini-sky-cross">+</span>
              </div>
              <div className="landing-feature-copy">
                <p className="landing-eyebrow">03 / FOLLOW YOUR CURIOSITY</p>
                <h3>A whole sky to explore.</h3>
                <p>
                  Move through an interactive solar system. Switch between flat
                  and 3D views, select a planet, or choose another date to see
                  the sky from a different moment.
                </p>
                <a href="/app" className="landing-text-link">
                  Step into the solar system <ArrowUpRight size={16} />
                </a>
              </div>
            </article>
          </div>
        </section>

        <section className="landing-zeus-section" aria-labelledby="zeus-title">
          <div className="landing-container landing-zeus-inner">
            <div className="landing-zeus-visual">
              <div className="landing-zeus-orbit" aria-hidden="true" />
              <div className="landing-zeus-orbit" aria-hidden="true" />
              <Image
                src={`/zeus/${theme}.png`}
                alt="Zeus, myAeon’s illustrated cosmic conversation companion"
                width={330}
                height={330}
                sizes="(max-width: 800px) 215px, 330px"
                className="landing-zeus-image"
              />
              <span className="landing-zeus-caption">
                <AudioLines size={14} /> A CONVERSATION, NOT JUST A READING
              </span>
            </div>
            <div className="landing-zeus-copy">
              <p className="landing-eyebrow">04 / ASK A LITTLE MORE</p>
              <h2 id="zeus-title">
                Meet Zeus.
                <br />
                <span>Bring your questions.</span>
              </h2>
              <p>
                Some thoughts need a conversation. Talk with Zeus about your
                selected sky, your reading and the calculated chart facts
                available in your session.
              </p>
              <p>
                Follow a thread, ask what a placement means, or simply explore a
                question that’s on your mind.
              </p>
              <EnterLink secondary>Discover Zeus</EnterLink>
              <p className="landing-small-note">
                <ShieldCheck size={14} /> Your microphone starts only when you
                begin a conversation.
              </p>
            </div>
          </div>
        </section>

        <section
          id="how-it-works"
          className="landing-how landing-container"
          aria-labelledby="how-title-home"
        >
          <div className="landing-section-heading">
            <p className="landing-eyebrow">A SIMPLE WAY IN</p>
            <h2 id="how-title-home">Start where you are.</h2>
            <p>No astrology expertise needed. Just a little curiosity.</p>
          </div>
          <div className="landing-steps">
            <article>
              <span className="landing-step-number">01</span>
              <h3>Choose your way in.</h3>
              <p>
                Start with a quick reading, take the longer journey, explore the
                planets or meet Zeus.
              </p>
            </article>
            <article>
              <span className="landing-step-number">02</span>
              <h3>Make it yours.</h3>
              <p>
                For a personal reading, confirm your birth details and choose
                today’s sky or another date.
              </p>
            </article>
            <article>
              <span className="landing-step-number">03</span>
              <h3>Take something with you.</h3>
              <p>
                Read, listen and reflect. Download the insights you want to
                return to, in your own time.
              </p>
            </article>
          </div>
          <button
            type="button"
            className="landing-text-link landing-guide-link"
            onClick={() => setGuideOpen(true)}
          >
            Read the full user guide{" "}
            <ArrowUpRight size={16} aria-hidden="true" />
          </button>
        </section>

        <section className="landing-principle landing-container">
          <span className="landing-principle-symbol" aria-hidden="true">
            ✧
          </span>
          <p>
            A lens for reflection.
            <br />
            <span>A little more space to choose.</span>
          </p>
          <span className="landing-principle-description">
            Rooted in calculated planetary positions.
            <br />
            Interpreted through astrology. Always open to you.
          </span>
        </section>

        <section
          id="questions"
          className="landing-faq landing-container"
          aria-labelledby="questions-title"
        >
          <div>
            <p className="landing-eyebrow">BEFORE YOU BEGIN</p>
            <h2 id="questions-title">
              A few things
              <br />
              <span>you might wonder.</span>
            </h2>
            <Link href="/privacy" className="landing-text-link">
              Your privacy matters <ArrowUpRight size={16} />
            </Link>
          </div>
          <div className="landing-faq-items">
            {questions.map((item) => (
              <details key={item.title}>
                <summary>
                  {item.title}
                  <ChevronDown size={17} aria-hidden="true" />
                </summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </div>
        </section>

        <section
          className="landing-final landing-container"
          aria-labelledby="final-title"
        >
          <div className="landing-final-orbits" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <p className="landing-eyebrow">YOUR NEXT MOMENT STARTS HERE</p>
          <h2 id="final-title">
            There’s a wider sky
            <br />
            waiting for you.
          </h2>
          <EnterLink>Open myAeon</EnterLink>
          <p>A little perspective can go a long way.</p>
        </section>
      </main>

      <footer className="landing-footer landing-container">
        <div>
          <Link href="/" aria-label="myAeon home">
            <Image
              src="/brand/my-aeon-wordmark.png"
              alt="myAeon"
              width={1456}
              height={449}
              sizes="107px"
              className="landing-footer-brand"
            />
          </Link>
          <p>Your cosmic astrological guide.</p>
        </div>
        <div className="landing-footer-links">
          <Link href="/birth-chart">Birth chart</Link>
          <Link href="/transits">Transits</Link>
          <Link href="/zeus">Talk to Zeus</Link>
          <button type="button" onClick={() => setGuideOpen(true)}>
            User guide
          </button>
          <Link href="/privacy">Privacy</Link>
          <a href="https://acuity.institute/">Acuity Institute</a>
          <Link href="/app" prefetch={false}>
            Open the app <ArrowUpRight size={14} />
          </Link>
        </div>
        <p className="landing-footer-note">
          <Check size={13} /> Astrology as reflection. The choices remain yours.
        </p>
      </footer>
      {guideOpen && (
        <HowItWorksModal open={guideOpen} onClose={() => setGuideOpen(false)} />
      )}
    </div>
  );
}
