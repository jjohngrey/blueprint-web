import { AsteroidBelt } from "@/components/asteroid-belt";
import { LogoCloud } from "@/components/logo-cloud";
import { BLUEPRINT_REGISTRATION_URL } from "@/lib/blueprint-registration";
import { StoryScroll } from "@/components/story-scroll";
import { ImpactSection } from "@/components/impact-section-v2";
import { SubscriberForm } from "@/components/subscriber-form";
import { subscriberSignupAvailable } from "@/lib/subscribers";
import { connection } from "next/server";

const program = [
  { date: "2027-01-28", label: "Thursday, January 28", title: "Opening Night", description: "Kick off Tech Week with conversations and talks from people working in tech." },
  { date: "2027-01-29", label: "Friday, January 29", title: "Office Tours", description: "Visit Vancouver tech offices and get a look at how local teams work. Tour spots are limited." },
  { date: "2027-01-30", label: "Saturday, January 30", title: "Builders Meetup and Closing Ceremony", description: "Meet fellow builders and close out Tech Week together." },
];

export default async function Home() {
  await connection();
  const signupAvailable = subscriberSignupAvailable();
  return (
    <main className="landing-page relative isolate mx-auto flex w-full max-w-7xl flex-col gap-16 px-3 pb-26">
      <div className="scroll-edge-fade scroll-edge-fade-top" aria-hidden="true" />
      <div className="scroll-edge-fade scroll-edge-fade-bottom" aria-hidden="true" />
      <section data-hero-section className="relative z-10 flex min-h-[calc(100svh-2.5rem)] flex-col items-center justify-center gap-10 py-16">
        <div className="relative flex w-full flex-col items-center gap-10">
          <LogoCloud className="hero-art" />
          <div className="relative z-10 max-w-5xl text-center">
            <p className="site-eyebrow mb-3">UBC BIZTECH PRESENTS</p>
            <h1 className="site-display-title relative isolate"><AsteroidBelt />BluePrint <span className="hero-tech-week inline-block italic">Tech Week</span></h1>
            <p className="site-hero-subtitle text-balance">
              Three days of tech talks, office tours and meeting Vancouver&apos;s builders.
            </p>
          </div>
          <div className="relative z-10 flex flex-col items-center gap-5">
            <p className="event-date">January 28 to 30, 2027 · Vancouver, BC</p>
            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
              <a className="subscriber-button" href={BLUEPRINT_REGISTRATION_URL}>Register for BluePrint</a>
              <a className="site-nav-underline inline-flex min-h-11 items-center underline underline-offset-4" href="#program">View the program</a>
            </div>
          </div>
        </div>
      </section>

      <section id="program" aria-labelledby="program-title" className="relative z-10 scroll-mt-28 border-t border-rule py-8">
        <h2 id="program-title" className="impact-section-title mb-8">The three-day program</h2>
        <ol className="grid border-y border-rule md:grid-cols-3">
          {program.map(({ date, label, title, description }) => (
            <li key={date} className="space-y-3 py-5 md:px-5 md:first:pl-0 [&+li]:border-t [&+li]:border-rule md:[&+li]:border-l md:[&+li]:border-t-0">
              <time dateTime={date} className="site-eyebrow">{label}</time>
              <h3 className="text-2xl font-semibold leading-tight">{title}</h3>
              <p className="max-w-sm leading-relaxed text-muted">{description}</p>
            </li>
          ))}
        </ol>
      </section>

      <div className="relative z-40">
        <StoryScroll />
      </div>

      <section className="relative z-10 flex flex-col items-center gap-5 border-t border-rule py-12" aria-labelledby="event-updates">
        <h2 id="event-updates" className="text-xl font-semibold">Get BluePrint updates</h2>
        <SubscriberForm available={signupAvailable} />
      </section>

      <hr className="section-divider relative z-10" />

      <div className="relative z-10">
        <ImpactSection />
      </div>
    </main>
  );
}
