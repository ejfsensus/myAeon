import type { Metadata } from "next";
import Link from "next/link";
import { OG_IMAGE, ORGANIZATION_ID, SITE_NAME, SITE_URL } from "@/lib/seo/site";

export const metadata: Metadata = {
  title: { absolute: "Natal Birth Chart & Deep Profile · myAeon Astrology" },
  description: "Generate an astronomically calculated natal birth chart with Standard and Deep profiles, narrated audio listening, and PDF export in myAeon.",
  alternates: { canonical: `${SITE_URL}/birth-chart` },
  openGraph: {
    title: "Natal Birth Chart & Deep Profile · myAeon Astrology",
    description: "Generate an astronomically calculated natal birth chart with Standard and Deep profiles, narrated audio listening, and PDF export in myAeon.",
    url: `${SITE_URL}/birth-chart`,
    siteName: SITE_NAME,
    locale: "en_GB",
    type: "website",
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "Natal Birth Chart & Deep Profile · myAeon Astrology",
    description: "Generate an astronomically calculated natal birth chart with Standard and Deep profiles, narrated audio listening, and PDF export in myAeon.",
    images: [OG_IMAGE.url],
  },
};

const structuredData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebPage",
      "@id": `${SITE_URL}/birth-chart#webpage`,
      url: `${SITE_URL}/birth-chart`,
      name: "Natal Birth Chart & Deep Profile · myAeon Astrology",
      description: "Generate an astronomically calculated natal birth chart with Standard and Deep profiles, narrated audio listening, and PDF export in myAeon.",
      isPartOf: { "@id": `${SITE_URL}/#website` },
      publisher: { "@id": ORGANIZATION_ID },
      inLanguage: "en-GB",
    },
    {
      "@type": "FAQPage",
      "@id": `${SITE_URL}/birth-chart#faq`,
      mainEntity: [{"q":"Can I export my myAeon birth chart reading as a PDF?","a":"Yes. myAeon supports narrated audio listening and PDF export for your personal birth chart readings."}].map((item) => ({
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
          <p className="text-xs uppercase tracking-[0.2em] text-[#d4a843]">Natal Astrology</p>
          <h1 className="text-4xl font-light tracking-tight text-[#f5efe2] sm:text-5xl">Your natal birth chart, clearly read</h1>
          <p className="text-lg leading-relaxed text-[#c6c3cf]">Enter your birth date, time, and location to calculate an accurate natal wheel across planets, houses, and major aspects. Explore Standard and Deep birth profiles across love, purpose, body, and inner world.</p>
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
            <h2 className="text-xl font-normal text-[#e8c96a]">Precision astronomical calculation</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#c6c3cf]">myAeon computes exact planetary positions, house cusps, and aspect orbs so your natal chart reflects the real sky at your moment of birth.</p>
          </div>
          <div className="rounded-xl border border-white/10 bg-white/[0.03] p-6">
            <h2 className="text-xl font-normal text-[#e8c96a]">Standard & Deep birth profiles</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#c6c3cf]">Move from a clear synthesis of your core placements to a multi-chapter Deep profile with narrated listening and clean PDF export to revisit over time.</p>
          </div>
        </section>

        <section className="space-y-4 border-t border-white/10 pt-8">
          <h2 className="text-2xl font-light text-[#f5efe2]">Frequently asked questions</h2>
          <dl className="space-y-4">
            <div>
              <dt className="font-medium text-[#e8c96a]">Can I export my myAeon birth chart reading as a PDF?</dt>
              <dd className="mt-1 text-sm leading-relaxed text-[#c6c3cf]">Yes. myAeon supports narrated audio listening and PDF export for your personal birth chart readings.</dd>
            </div>
          </dl>
        </section>
      </div>
    </main>
  );
}
