import type { Metadata } from "next";
import Link from "next/link";
import { OG_IMAGE, ORGANIZATION_ID, SITE_NAME, SITE_URL } from "@/lib/seo/site";

export const metadata: Metadata = {
  title: { absolute: "Live Planetary Transits & 3D Solar System · myAeon Astrology" },
  description: "Track live planetary transits against your natal chart and explore an interactive 2D and 3D solar system inside myAeon.",
  alternates: { canonical: `${SITE_URL}/transits` },
  openGraph: {
    title: "Live Planetary Transits & 3D Solar System · myAeon Astrology",
    description: "Track live planetary transits against your natal chart and explore an interactive 2D and 3D solar system inside myAeon.",
    url: `${SITE_URL}/transits`,
    siteName: SITE_NAME,
    locale: "en_GB",
    type: "website",
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "Live Planetary Transits & 3D Solar System · myAeon Astrology",
    description: "Track live planetary transits against your natal chart and explore an interactive 2D and 3D solar system inside myAeon.",
    images: [OG_IMAGE.url],
  },
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": `${SITE_URL}/transits#webpage`,
      url: `${SITE_URL}/transits`,
      name: "Live Planetary Transits & 3D Solar System · myAeon Astrology",
      description: "Track live planetary transits against your natal chart and explore an interactive 2D and 3D solar system inside myAeon.",
      isPartOf: { "@id": `${SITE_URL}/#website` },
      publisher: { "@id": ORGANIZATION_ID },
      inLanguage: "en-GB",
    },
    {
      "@type": "FAQPage",
      "@id": `${SITE_URL}/transits#faq`,
      mainEntity: [{"q":"How does myAeon show current planetary transits?","a":"myAeon overlays real-time planetary positions onto your natal chart and provides an interactive 2D and 3D solar system view alongside personalised readings."}].map((item) => ({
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
          <p className="text-xs uppercase tracking-[0.2em] text-[#d4a843]">Sky & Timing</p>
          <h1 className="text-4xl font-light tracking-tight text-[#f5efe2] sm:text-5xl">Live planetary transits & 3D solar system</h1>
          <p className="text-lg leading-relaxed text-[#c6c3cf]">See how today’s moving sky interacts with your natal chart. Inspect active transits, toggle between a crisp 2D wheel and an interactive 3D solar system, and ask Zeus what a transit highlights.</p>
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
            <h2 className="text-xl font-normal text-[#e8c96a]">Transits matched to your natal wheel</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#c6c3cf]">Understand which houses and natal planets are currently activated, with clear timing windows and grounded interpretations.</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-6">
            <h2 className="text-xl font-normal text-[#e8c96a]">Interactive 2D & 3D solar system</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#c6c3cf]">Visualise planetary alignments in three dimensions alongside your traditional astrology wheel to connect astronomical motion with symbolic meaning.</p>
          </div>
        </section>

        <section className="space-y-4 border-t border-white/10 pt-8">
          <h2 className="text-2xl font-light text-[#f5efe2]">Frequently asked questions</h2>
          <dl className="space-y-4">
            <div>
              <dt className="font-medium text-[#e8c96a]">How does myAeon show current planetary transits?</dt>
              <dd className="mt-1 text-sm leading-relaxed text-[#c6c3cf]">myAeon overlays real-time planetary positions onto your natal chart and provides an interactive 2D and 3D solar system view alongside personalised readings.</dd>
            </div>
          </dl>
        </section>
      </div>
    </main>
  );
}
