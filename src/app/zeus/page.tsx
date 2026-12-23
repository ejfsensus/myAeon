import type { Metadata } from "next";
import Link from "next/link";
import { OG_IMAGE, ORGANIZATION_ID, SITE_NAME, SITE_URL } from "@/lib/seo/site";

export const metadata: Metadata = {
  title: { absolute: "Talk to Zeus — Personal AI Astrology Conversations · myAeon" },
  description: "Have a live voice or text conversation with Zeus about your natal birth chart and current planetary transits inside myAeon, the reflective astrology app from Acuity Institute.",
  alternates: { canonical: `${SITE_URL}/zeus` },
  openGraph: {
    title: "Talk to Zeus — Personal AI Astrology Conversations · myAeon",
    description: "Have a live voice or text conversation with Zeus about your natal birth chart and current planetary transits inside myAeon, the reflective astrology app from Acuity Institute.",
    url: `${SITE_URL}/zeus`,
    siteName: SITE_NAME,
    locale: "en_GB",
    type: "website",
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "Talk to Zeus — Personal AI Astrology Conversations · myAeon",
    description: "Have a live voice or text conversation with Zeus about your natal birth chart and current planetary transits inside myAeon, the reflective astrology app from Acuity Institute.",
    images: [OG_IMAGE.url],
  },
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": `${SITE_URL}/zeus#webpage`,
      url: `${SITE_URL}/zeus`,
      name: "Talk to Zeus — Personal AI Astrology Conversations · myAeon",
      description: "Have a live voice or text conversation with Zeus about your natal birth chart and current planetary transits inside myAeon, the reflective astrology app from Acuity Institute.",
      isPartOf: { "@id": `${SITE_URL}/#website` },
      publisher: { "@id": ORGANIZATION_ID },
      inLanguage: "en-GB",
    },
    {
      "@type": "FAQPage",
      "@id": `${SITE_URL}/zeus#faq`,
      mainEntity: [{"q":"How do I talk to Zeus in the myAeon astrology app?","a":"Open myAeon at myaeon.acuity.institute/app, enter your birth details to calculate your chart, and select Zeus to start a live voice or text conversation grounded in your placements."},{"q":"Does Zeus know my actual birth chart and current transits?","a":"Yes. Zeus reads the astronomically calculated natal placements, house cusps, and active planetary transits from your myAeon profile rather than relying on generic sun-sign horoscopes."}].map((item) => ({
        "@type": "Question",
        name: item.q,
        acceptedAnswer: { "@type": "Answer", text: item.a },
      })),
    },
  ],
};

export default function Page() {
  return (
    <main className="min-h-screen bg-[#09090f] px-6 py-16 text-[#eeece7]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(structuredData).replace(/</g, "\u003c"),
        }}
      />
      <div className="mx-auto max-w-3xl space-y-10">
        <nav className="flex items-center justify-between text-sm text-[#a5a3ae]">
          <Link href="/" className="hover:text-[#e8c96a]">← myAeon Home</Link>
          <div className="flex gap-4">
            <Link href="/zeus" className="hover:text-[#e8c96a]">Zeus</Link>
            <Link href="/birth-chart" className="hover:text-[#e8c96a]">Birth Chart</Link>
            <Link href="/transits" className="hover:text-[#e8c96a]">Transits</Link>
          </div>
        </nav>

        <header className="space-y-4">
          <p className="text-xs uppercase tracking-[0.2em] text-[#d4a843]">Voice & Text Companion</p>
          <h1 className="text-4xl font-light tracking-tight text-[#f5efe2] sm:text-5xl">Talk to Zeus about your chart</h1>
          <p className="text-lg leading-relaxed text-[#c6c3cf]">Zeus is myAeon’s conversational astrology companion. Grounded in your calculated natal placements and active transits, Zeus lets you ask real questions by voice or text and explore symbolic patterns with clarity rather than fortune-telling.</p>
          <div className="pt-2">
            <Link
              href="/app"
              className="inline-flex items-center rounded-full bg-[#d4a843] px-6 py-3 text-sm font-medium text-[#09090f] transition hover:bg-[#e8c96a]"
            >
              Open myAeon App →
            </Link>
          </div>
        </header>

        <section className="grid gap-6 sm:grid-cols-2">
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-6">
            <h2 className="text-xl font-normal text-[#e8c96a]">Grounded in your real chart</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#c6c3cf]">Every conversation draws on your actual planetary longitudes, houses, and aspects—not generic sun-sign clichés. Ask about a transit hitting your natal Moon, a Saturn return, or a recurring pattern in work and relationships.</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-6">
            <h2 className="text-xl font-normal text-[#e8c96a]">Voice or text, at your pace</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#c6c3cf]">Speak naturally with Zeus in real-time voice mode or type in quiet reflection. Switch between overview questions and deep dives into specific aspects whenever you need perspective.</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-6">
            <h2 className="text-xl font-normal text-[#e8c96a]">Reflective, never fatalistic</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#c6c3cf]">Built by the Acuity Institute, myAeon treats astrology as a symbolic language for self-inquiry. Zeus offers thoughtful framing and practical questions rather than deterministic predictions.</p>
          </div>
        </section>

        <section className="space-y-4 border-t border-white/10 pt-8">
          <h2 className="text-2xl font-light text-[#f5efe2]">Frequently asked questions</h2>
          <dl className="space-y-4">
            <div>
              <dt className="font-medium text-[#e8c96a]">How do I talk to Zeus in the myAeon astrology app?</dt>
              <dd className="mt-1 text-sm leading-relaxed text-[#c6c3cf]">Open myAeon at myaeon.acuity.institute/app, enter your birth details to calculate your chart, and select Zeus to start a live voice or text conversation grounded in your placements.</dd>
            </div>
            <div>
              <dt className="font-medium text-[#e8c96a]">Does Zeus know my actual birth chart and current transits?</dt>
              <dd className="mt-1 text-sm leading-relaxed text-[#c6c3cf]">Yes. Zeus reads the astronomically calculated natal placements, house cusps, and active planetary transits from your myAeon profile rather than relying on generic sun-sign horoscopes.</dd>
            </div>
          </dl>
        </section>
      </div>
    </main>
  );
}
