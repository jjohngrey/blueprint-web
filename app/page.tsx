import { AsteroidBelt } from "@/components/asteroid-belt";
import { LogoCloud } from "@/components/logo-cloud";
import { AnimatedCountdown } from "@/components/ui/animated-countdown";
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
            <h3 className="site-eyebrow mb-3">UBC BIZTECH PRESENTS</h3>
            <h1 className="site-display-title relative isolate"><AsteroidBelt />BluePrint <span className="hero-tech-week inline-block italic">Tech Week</span></h1>
            <h2 className="site-hero-subtitle text-balance">
              Western Canada&apos;s largest tech conference.
            </h2>
          </div>
          <div className="relative z-10 flex w-full flex-col items-center gap-10">
            <div className="flex w-full flex-col items-center gap-5">
              <p className="event-date">January 28–30, 2027 · Vancouver, BC</p>
              <AnimatedCountdown targetDate="2027-01-28T00:00:00-08:00" />
            </div>
            <SubscriberForm available={signupAvailable} />
          </div>
        </div>

      </section>

      <div className="relative z-40">
        <StoryScroll />
      </div>

      <hr className="section-divider relative z-10" />

      <div className="relative z-10">
        <ImpactSection />
      </div>
    </main>
  );
}
