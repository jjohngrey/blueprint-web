import { AsteroidBelt } from "@/components/asteroid-belt";
import { LogoCloud } from "@/components/logo-cloud";
import { BLUEPRINT_REGISTRATION_URL } from "@/lib/blueprint-registration";
import { StoryScroll } from "@/components/story-scroll";
import { ImpactSection } from "@/components/impact-section-v2";
import { SubscriberForm } from "@/components/subscriber-form";
import { subscriberSignupAvailable } from "@/lib/subscribers";
import { connection } from "next/server";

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
            <a className="subscriber-button" href={BLUEPRINT_REGISTRATION_URL}>Register for BluePrint</a>
          </div>
        </div>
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
