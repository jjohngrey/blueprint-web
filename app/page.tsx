import Image from "next/image";
import { ButtonRollLabel } from "@/components/button-roll-label";
import { AsteroidBelt } from "@/components/asteroid-belt";
import { LogoCloud } from "@/components/logo-cloud";
import { BLUEPRINT_REGISTRATION_URL } from "@/lib/blueprint-registration";
import { ImpactSection } from "@/components/impact-section-v2";
import { connection } from "next/server";

const ticketLabel = "Early bird tickets out";

function ProgramChip({ label }: { label: string }) {
  return (
    <span className="site-eyebrow site-highlight inline-block whitespace-nowrap rounded-full border border-rule px-2.5 py-0.5">
      {label}
    </span>
  );
}

const program = [
  {
    date: "2027-01-28",
    label: "Thursday, January 28",
    title: "Opening Night",
    theme: "Ignite",
    sessions: [
      { type: "Keynote", title: "Owning Your Future" },
      { type: "Panel", title: "Moonshots and Inventing Tomorrow" },
      "Light networking and refreshments",
    ],
  },
  {
    date: "2027-01-29",
    label: "Friday, January 29",
    title: "Office Tours",
    theme: "Takeoff",
    sessions: [
      "Office tours (lineup to be released)",
      "Evening builder meetup",
    ],
  },
  {
    date: "2027-01-30",
    label: "Saturday, January 30",
    title: "Networking",
    theme: "Touchdown",
    fullWidth: true,
    sessions: [
      { type: "Panel", title: "Tomorrow’s Biggest Bets" },
      { type: "Masterclass", title: "Your Elevator Pitch" },
      { type: "Masterclass", title: "Live Product Teardown" },
      { type: "Fireside Chat", title: "Breaking into Tech without Tech" },
      { type: "Fireside Chat", title: "Spilling the Tea" },
      "Lunch (provided)",
      "Company booths",
      { type: "Panel", title: "Ask Me Away Rooms" },
      { type: "Fireside Chat", title: "Failure Stories: Mistakes that Matter" },
      { type: "Masterclass", title: "Resume Roast" },
      { type: "Panel", title: "Industry Spotlight: FinTech" },
      { type: "Keynote", title: "How to Win in AI?" },
    ],
  },
];

const lineup: { company: string; participation: string; website: string; featuredFrom?: keyof typeof lineupVisibility; wordmark?: string; logo?: string; treatment?: "contrast" | "threshold" | "reverse" | "powell-symbol" | "telus-symbol" | "compact" }[] = [
  { company: "Activision", featuredFrom: "tablet", website: "https://www.activision.com/", participation: "Roundtable discussion", logo: "activision.svg" },
  { company: "adMare / M4", featuredFrom: "tablet", website: "https://admarebio.com/", participation: "Office tour", logo: "admare.png" },
  { company: "BC + AI Club", website: "https://bc-ai.ca/", participation: "Workshop", logo: "bc-ai-club.png", treatment: "contrast" },
  { company: "Designed Forward", website: "https://designedforward.com/", participation: "Fireside", logo: "designed-forward.svg" },
  { company: "Foresight Health", website: "https://www.foresighthealth.ai/", participation: "Booth", wordmark: "Foresight" },
  { company: "Frontier Collective", website: "https://www.thefrontiercollective.com/", participation: "Panel", logo: "frontier-collective.png", treatment: "contrast" },
  { company: "Google", featuredFrom: "mobile", website: "https://about.google/", participation: "Booth", logo: "google.svg" },
  { company: "Gumloop", featuredFrom: "tablet", website: "https://www.gumloop.com/", participation: "Office tour", logo: "gumloop.png", treatment: "reverse" },
  { company: "IBM", featuredFrom: "mobile", website: "https://www.ibm.com/", participation: "Office tour", logo: "ibm.svg" },
  { company: "Industrial Light & Magic", featuredFrom: "mobile", website: "https://www.ilm.com/", participation: "Office tour", logo: "ilm.png", treatment: "contrast" },
  { company: "Intern Insider", website: "https://interninsider.me/", participation: "Booth", logo: "intern-insider.png", treatment: "reverse" },
  { company: "Jane App", website: "https://jane.app/", participation: "Roundtable discussion", logo: "jane.png" },
  { company: "Lovable", website: "https://lovable.dev/", participation: "Builder meetup", logo: "lovable.svg" },
  { company: "Magnet Forensics", website: "https://www.magnetforensics.com/", participation: "Fireside", logo: "magnet-forensics.svg", treatment: "reverse" },
  { company: "Microsoft", featuredFrom: "mobile", website: "https://www.microsoft.com/", participation: "Booth", logo: "microsoft.svg" },
  { company: "n8n", website: "https://n8n.io/", participation: "Builder meetup", logo: "n8n.svg", treatment: "compact" },
  { company: "Netflix", featuredFrom: "mobile", website: "https://about.netflix.com/", participation: "Coffee chat", logo: "netflix.svg" },
  { company: "Nutanix", featuredFrom: "mobile", website: "https://www.nutanix.com/", participation: "Office tour", logo: "nutanix.png" },
  { company: "Powell Street Research", website: "https://www.powellstreetresearch.com/", participation: "Panel", logo: "powell-street-research.png", treatment: "powell-symbol" },
  { company: "Salesforce", featuredFrom: "mobile", website: "https://www.salesforce.com/", participation: "Office tour", logo: "salesforce.svg", treatment: "reverse" },
  { company: "Square One Insurance", featuredFrom: "tablet", website: "https://www.squareone.ca/", participation: "Booth", logo: "square-one.png" },
  { company: "Tavily / Nebius", website: "https://www.tavily.com/", participation: "Builder meetup", logo: "tavily.svg", treatment: "contrast" },
  { company: "TELUS", featuredFrom: "mobile", website: "https://www.telus.com/", participation: "Office tour", logo: "telus.png", treatment: "telus-symbol" },
  { company: "Visier", website: "https://www.visier.com/", participation: "Roundtable discussion", logo: "visier.png", treatment: "threshold" },
];

const lineupVisibility = {
  mobile: "",
  tablet: "hidden sm:list-item",
  desktop: "hidden lg:list-item",
};

export default async function Home() {
  await connection();
  return (
    <main className="relative isolate mx-auto flex w-full max-w-7xl flex-col gap-16 px-3 pb-10 sm:pb-14">
      <div className="scroll-edge-fade scroll-edge-fade-top" aria-hidden="true" />
      <div className="scroll-edge-fade scroll-edge-fade-bottom" aria-hidden="true" />
      <section data-hero-section className="relative z-10 flex min-h-[calc(100svh-2.5rem)] flex-col items-center justify-center gap-10 py-16">
        <div className="relative flex w-full flex-col items-center gap-6">
          <LogoCloud className="hero-art" />
          <div className="relative z-10 flex max-w-5xl flex-col items-center gap-8 text-center [&>p]:[text-box:trim-both_cap_alphabetic] [&>h1]:[text-box:trim-both_cap_alphabetic]">
            <p className="site-eyebrow">UBC BIZTECH PRESENTS</p>
            <h1 className="site-display-title relative isolate text-balance"><AsteroidBelt />BluePrint <span className="hero-tech-week inline-block italic">Tech Week</span></h1>
            <p className="site-hero-subtitle">Dare to imagine.</p>
            <div className="flex flex-col items-center gap-5 sm:flex-row sm:gap-6">
              <p className="event-date">January 28–30, 2027</p>
              <a className="subscriber-button button-roll" href={BLUEPRINT_REGISTRATION_URL} aria-label={ticketLabel}>
                <ButtonRollLabel label={ticketLabel} />
                <svg aria-hidden="true" className="size-4 shrink-0" viewBox="0 0 24 24" fill="none">
                  <path d="M6 18 18 6M8 6h10v10" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </a>
            </div>
          </div>
        </div>
      </section>

      <section id="program" aria-labelledby="program-title" className="relative z-40 scroll-mt-28 border-t border-rule">
        <h2 id="program-title" className="sticky-section-label sticky-section-label-overlay site-eyebrow flex items-center">Event program</h2>
        <ol className="grid border-t border-rule md:grid-cols-2">
          {program.map(({ date, label, title, theme, sessions, fullWidth }, index) => (
            <li
              key={date}
              className={fullWidth
                ? "border-t border-rule py-7 md:col-span-2"
                : "py-7 first:border-b first:border-rule md:first:border-b-0 md:first:pr-8 md:even:border-l md:even:border-rule md:even:pl-8"}
            >
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="site-eyebrow flex flex-wrap items-center gap-x-3 tracking-wide text-muted">
                    <span>Day {index + 1}</span>
                    <time dateTime={date} className="border-l border-rule pl-3">{label}</time>
                  </div>
                  <h3 className="mt-2 text-2xl font-semibold leading-tight md:text-3xl">{title}</h3>
                </div>
                <ProgramChip label={theme} />
              </div>
              <ol className={fullWidth
                ? "mt-5 leading-snug md:grid md:grid-flow-col md:grid-cols-2 md:grid-rows-6 md:gap-x-16"
                : "mt-5 leading-snug"}>
                {sessions.map((session) => {
                  const { type, title } = typeof session === "string"
                    ? { type: null, title: session }
                    : session;
                  return (
                    <li key={title} className="program-session">
                      <span className="text-pretty">{title}</span>
                      {type && <span className="program-format" data-format={type}>{type}</span>}
                    </li>
                  );
                })}
              </ol>
            </li>
          ))}
        </ol>
      </section>

      <section id="partner-lineup" aria-labelledby="lineup-title" className="relative z-40 scroll-mt-28 border-t border-rule pb-8">
        <h2 id="lineup-title" className="sticky-section-label sticky-section-label-overlay site-eyebrow flex items-center">2027 partners featuring</h2>
        <ul className="grid gap-x-4 sm:grid-cols-2 lg:grid-cols-4">
          {lineup.map(({ company, participation, website, featuredFrom = "desktop", wordmark, logo, treatment }) => (
            <li key={company} className={`border-b border-rule ${lineupVisibility[featuredFrom]}`}>
              <a href={website} className="partner-lineup-link">
                {logo && (
                  <div className="partner-lineup-logo" data-treatment={treatment}>
                    <Image
                      src={`/partners/2027/${logo}`}
                      alt=""
                      width={160}
                      height={112}
                      unoptimized
                    />
                  </div>
                )}
                {wordmark && <span className="partner-lineup-wordmark" aria-hidden="true">{wordmark}</span>}
                <div className={logo || wordmark ? "space-y-1" : "col-span-2 space-y-1"}>
                  <p className="font-semibold">{company}</p>
                  <p className="text-sm text-muted">{participation}</p>
                </div>
                <svg aria-hidden="true" className="partner-lineup-arrow" viewBox="0 0 24 24" fill="none">
                  <path d="M4 12h15m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </a>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-center text-lg text-muted">and many more...</p>
      </section>

      <hr className="section-divider relative z-10" />

      <div className="relative z-10">
        <ImpactSection />
      </div>
    </main>
  );
}
