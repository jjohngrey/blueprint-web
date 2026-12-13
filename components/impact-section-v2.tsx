"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { HairlineFigure } from "@/components/hairline-figure";
import type { HairlineVariant } from "@/lib/hairline/runtime";
import { ButtonRollLabel } from "@/components/button-roll-label";

const partners = [
  ["RBC", "rbc"],
  ["a16z", "a16z"],
  ["GeoComply", "geocomply"],
  ["Deloitte", "deloitte"],
  ["Tesla", "tesla"],
  ["Kardium", "kardium"],
  ["EA", "ea"],
  ["EY", "ey"],
  ["Fetch.ai", "fetch-ai"],
  ["Investly", "investly"],
  ["TransLink", "translink"],
  ["Boomi", "boomi"],
  ["Internet Backyard", "internet-backyard"],
] as const;
const sprites = [
  ["Google", "google"],
  ["Intuit", "intuit"],
  ["Spring", "spring"],
  ["OPAL", "opal"],
  ["vidIQ", "vidiq"],
] as const;
const facultyMix = [
  ["Science", "36.3%"],
  ["Commerce", "36.1%"],
  ["Engineering", "11.3%"],
  ["Arts", "10.9%"],
  ["Other", "5.4%"],
] as const;
const benefits = [
  [
    "01",
    "Meet and recruit emerging technical talent",
    "Connect directly with students across business and technology.",
  ],
  [
    "02",
    "Share work directly with students",
    "Lead workshops, join panels and bring real challenges into the room.",
  ],
  [
    "03",
    "Build long-term visibility",
    "Create meaningful touchpoints in Vancouver’s technology community.",
  ],
] as const;
const speakers = [
  {
    first: "Anna",
    last: "Baird",
    title: "Former Chief Customer Officer, Generative AI at Google Cloud",
    image: "/speakers/anna-baird.webp",
    linkedin: "https://ca.linkedin.com/in/bairdanna",
    position: "center 72%",
    scale: 1.14,
  },
  {
    first: "Si Jia",
    last: "Wen",
    title: "Founder, Creatorgen",
    image: "/speakers/si-jia-wen-new.jpg",
    linkedin: "https://www.linkedin.com/in/sijiawen",
    position: "center",
    scale: 1,
  },
  {
    first: "Leo",
    last: "Zhang",
    title: "Community Staff, Tech Career North",
    image: "/speakers/leo-zhang.webp",
    linkedin: "https://www.linkedin.com/in/leonidas-zhang/",
    position: "center 48%",
  },
  {
    first: "Cornelius",
    last: "van Heerden",
    title: "Data Analytics Expert, Google Cloud",
    image: "/speakers/cornelius-van-heerden.webp",
    linkedin: "https://ca.linkedin.com/in/corneliusvh",
    position: "center",
    scale: 1.14,
  },
  {
    first: "Jonathan",
    last: "Javier",
    title: "Co-Founder, Wonsulting",
    image: "/speakers/jonathan-javier.webp",
    linkedin: "https://www.linkedin.com/in/jonathan-wonsulting",
    position: "76% center",
  },
  {
    first: "Jeff",
    last: "Nguyen",
    title: "Tech Recruiter and Founder, Tesla & BobaTalks",
    image: "/speakers/jeff-nguyen.webp",
    linkedin: "https://www.linkedin.com/in/jvngyn/",
    position: "center",
  },
] as const;
const testimonials = [
  [
    "Landing an internship at Electronic Arts was a dream come true. It all started with my involvement in BizTech, a club sponsored by EA. Attending BluePrint, gave me direct exposure to the gaming industry and helped me land this opportunity.",
    "Mikayla Liang",
    "Full-time Data Analyst at Electronic Arts",
    "/testimonials/mikayla-liang.webp",
  ],
  [
    "Going to BizTech's BluePrint helped me learn skills outside of the classroom and gave me an opportunity to talk to founders. Those conversations led me to build SetDM, which reached $38K per month and generated $1M for clients in eight months.",
    "Ayden Lum",
    "Founder of SetDM",
    "/testimonials/ayden-lum-blueprint.webp",
  ],
  [
    "BluePrint gave me direction when I was a first-year student. It introduced me to people, companies and paths, shaping the opportunities I pursued. We want every student to leave with that same sense of direction and opportunities.",
    "Chris Lee",
    "BizTech President",
    "/testimonials/chris-lee.webp",
  ],
] as const;

function AnimatedStat({
  target,
  suffix = "",
  decimals = 0,
}: {
  target: number;
  suffix?: string;
  decimals?: number;
}) {
  const valueRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const value = valueRef.current;
    if (!value || typeof IntersectionObserver === "undefined") return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let animation: Animation | undefined;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      if (motion.matches) return;

      animation = value.animate(
        [
          { transform: "perspective(700px) translateY(-12%) rotateX(-45deg)" },
          { transform: "perspective(700px) translateY(0) rotateX(0deg)" },
        ],
        { duration: 850, easing: "cubic-bezier(0.16, 1, 0.3, 1)" }
      );
    }, { threshold: 0.35 });
    observer.observe(value);

    const stopForReducedMotion = () => {
      if (motion.matches) animation?.cancel();
    };
    motion.addEventListener("change", stopForReducedMotion);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", stopForReducedMotion);
      animation?.cancel();
    };
  }, []);

  return (
    <span className="impact-stat-value">
      <span ref={valueRef} className="impact-stat-flip">{target.toFixed(decimals)}{suffix}</span>
    </span>
  );
}

function PartnerCarousel() {
  const track = useRef<HTMLDivElement>(null);
  const frame = useRef(0);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  function easeSpeed(target: number) {
    cancelAnimationFrame(frame.current);
    const animation = track.current?.getAnimations()[0];
    if (!animation) return; // Reduced motion disables the marquee.

    const initial = animation.playbackRate;
    const start = performance.now();
    const step = (now: number) => {
      const progress = Math.min(1, Math.max(0, now - start) / 320);
      const eased = progress * progress * (3 - 2 * progress);
      animation.updatePlaybackRate(initial + (target - initial) * eased);
      if (progress < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  }

  return (
    <div
      className="partner-carousel"
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") easeSpeed(0.3);
      }}
      onPointerLeave={() => easeSpeed(1)}
      onPointerCancel={() => easeSpeed(1)}
    >
      <div ref={track} className="partner-track">
        {[false, true].map((duplicate) => (
          <div
            className="partner-group"
            aria-hidden={duplicate}
            key={String(duplicate)}
          >
            {partners.map(([name, asset]) => (
              <span className="partner-logo-frame" key={`${duplicate}-${name}`}>
                <Image
                  src={`/partners/${asset}.svg`}
                  alt={duplicate ? "" : name}
                  className={`partner-logo partner-logo-${asset}`}
                  width={160}
                  height={64}
                />
              </span>
            ))}
            {sprites.map(([name, sprite]) => (
              <span className="partner-logo-frame" key={`${duplicate}-${name}`}>
                <span
                  className={`partner-sprite partner-sprite-${sprite}`}
                  role={duplicate ? undefined : "img"}
                  aria-label={duplicate ? undefined : name}
                />
              </span>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function TestimonialCarousel() {
  const [slide, setSlide] = useState({ index: 0, direction: 0 });
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const advance = (direction: number) => setSlide(({ index }) => ({
    index: (index + direction + testimonials.length) % testimonials.length,
    direction,
  }));

  return (
    <div
      className="testimonial-shell"
      role="region"
      aria-roledescription="carousel"
      aria-label="Attendee testimonials"
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          advance(event.key === "ArrowLeft" ? -1 : 1);
        }
      }}
    >
      <p className="site-eyebrow">Testimonials</p>
      <div
        className="testimonial-slides"
        data-direction={slide.direction}
        aria-live="polite"
        aria-atomic="true"
        onTouchStart={(event) => {
          const touch = event.touches[0];
          touchStart.current = { x: touch.clientX, y: touch.clientY };
        }}
        onTouchCancel={() => { touchStart.current = null; }}
        onTouchEnd={(event) => {
          const start = touchStart.current;
          touchStart.current = null;
          if (!start) return;
          const touch = event.changedTouches[0];
          const dx = touch.clientX - start.x;
          const dy = touch.clientY - start.y;
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) advance(dx < 0 ? 1 : -1);
        }}
      >
        {testimonials.map(([quote, name, role, portrait], index) => (
          <article
            key={name}
            className="testimonial-card"
            data-active={index === slide.index}
            aria-hidden={index !== slide.index}
          >
            <div className="testimonial-avatar">
              <Image
                alt=""
                fill
                sizes="(max-width: 768px) 112px, 160px"
                src={portrait}
              />
            </div>
            <blockquote className="testimonial-quote">“{quote}”</blockquote>
            <footer>
              <p className="font-semibold">{name}</p>
              <p className="text-xs text-muted">{role}</p>
            </footer>
          </article>
        ))}
      </div>
      <div className="testimonial-controls">
        <button className="testimonial-control" type="button" onClick={() => advance(-1)} aria-label="Previous testimonial"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><path d="m14 5-7 7 7 7M7 12h13" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
        <div className="flex" aria-label="Choose a testimonial">
          {testimonials.map((item, index) => (
            <button
              className="testimonial-dot"
              data-active={index === slide.index}
              aria-current={index === slide.index ? "true" : undefined}
              aria-label={`Show testimonial ${index + 1}: ${item[1]}`}
              key={index}
              onClick={() => setSlide((current) => index === current.index ? current : { index, direction: Math.sign(index - current.index) })}
              type="button"
            />
          ))}
        </div>
        <button className="testimonial-control" type="button" onClick={() => advance(1)} aria-label="Next testimonial"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><path d="m10 5 7 7-7 7m7-7H4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg></button>
      </div>
    </div>
  );
}

function BenefitCard({ index }: { index: 0 | 1 | 2 }) {
  const [number, title, description] = benefits[index];
  return (
    <article className="partner-benefit-card" data-object={index === 0 ? "nfc" : index === 1 ? "laptop" : "billboard"}>
      <span>{number}</span>
      {index === 0 && <HairlineFigure variant="nfc" />}
      {index === 1 && <HairlineFigure variant="laptop" />}
      {index === 2 && <HairlineFigure variant="billboard" />}
      <div>
        <h3>{title}</h3>
        <p>{description}</p>
      </div>
    </article>
  );
}

function StatCard({
  className,
  target,
  suffix,
  decimals,
  label,
  detail,
  graphic,
}: {
  className: string;
  target: number;
  suffix?: string;
  decimals?: number;
  label: string;
  detail?: string;
  graphic: Extract<HairlineVariant, "registrations" | "partners" | "satisfaction" | "megaphone">;
}) {
  return (
    <article
      className={`impact-card impact-stat-card ${className}`}
    >
      <div className="impact-stat-card-layout">
        <div>
          <AnimatedStat target={target} suffix={suffix} decimals={decimals} />
          <h3>{label}</h3>
          {detail ? <p>{detail}</p> : null}
        </div>
        <HairlineFigure variant={graphic} />
      </div>
    </article>
  );
}

function AwardCard({ className, year }: { className: string; year: string }) {
  return (
    <article
      className={`impact-card impact-stat-card ${className}`}
    >
      <div className="impact-stat-card-layout">
        <div>
          <span className="impact-stat-value">
            <span className="impact-stat-flip">{year}</span>
          </span>
          <h3>Conference of the Year</h3>
        </div>
        <HairlineFigure variant="trophy" />
      </div>
    </article>
  );
}

function SpeakerGrid() {
  return (
    <div className="speaker-section space-y-5">
      <p className="site-eyebrow">Speakers from past editions</p>
      <div className="speaker-compact-grid">
        {speakers.map((speaker) => (
          <a className="speaker-card" key={speaker.last} href={speaker.linkedin} target="_blank" rel="noopener noreferrer" aria-label={`View ${speaker.first} ${speaker.last} on LinkedIn`}>
            <div className="speaker-headshot">
              <Image
                alt={`${speaker.first} ${speaker.last}`}
                fill
                sizes="(max-width: 768px) 50vw, 17vw"
                src={speaker.image}
                style={{
                  objectFit: "cover",
                  objectPosition: speaker.position,
                  transform: `scale(${"scale" in speaker ? speaker.scale : 1})`,
                }}
              />
            </div>
            <h3>
              {speaker.first} <span>{speaker.last}</span>
            </h3>
            <p>{speaker.title}</p>
          </a>
        ))}
      </div>
    </div>
  );
}

export function PastPartnersSection() {
  return (
    <section
      id="our-partners"
      className="scroll-mt-28"
    >
      <div className="sticky-section-label">
        <h1 className="site-eyebrow">Past partners &amp; represented companies</h1>
      </div>
      <div className="space-y-16 pb-8 pt-8">
        <div className="partner-intro">
          <a className="impact-section-title partner-email-link" href="mailto:blueprint@ubcbiztech.com?subject=BluePrint%20Tech%20Week%20Partnership">Partner with BluePrint. <svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><path d="M4 12h15m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg></a>
        </div>
        <div className="partner-carousel-block">
          <PartnerCarousel />
          <p className="partner-carousel-caption">Companies represented at past BluePrint events.</p>
        </div>
        <div className="why-partner-layout">
          <div className="why-partner-heading">
            <h2 className="text-balance">Why partner.</h2>
            <a
              href="https://drive.google.com/file/d/1wUM-Cc48KIVXdOzm3LyitYlD0DXPy_65/view?usp=sharing"
              className="partner-cta button-roll"
              target="_blank"
              rel="noreferrer"
            >
              <ButtonRollLabel label="View partnership package" />
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none"><path d="M4 12h15m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
              <span className="sr-only">View partnership package in a new tab</span>
            </a>
          </div>
          <div className="partner-benefit-grid">
            <BenefitCard index={0} />
            <div className="partner-benefit-image">
              <Image
                alt="Students and industry partners connecting at BluePrint"
                fill
                sizes="(max-width: 768px) 100vw, 33vw"
                src="/why-partner/meet-and-recruit.webp"
              />
            </div>
            <BenefitCard index={2} />
            <div className="partner-benefit-image">
              <Image
                alt="Industry speaker presenting at a BizTech event"
                fill
                sizes="(max-width: 768px) 100vw, 33vw"
                src="/why-partner/build-visibility.webp"
              />
            </div>
            <BenefitCard index={1} />
            <div className="partner-benefit-image partner-benefit-image-share">
              <Image
                alt="Students exploring a partner demonstration"
                fill
                sizes="(max-width: 768px) 100vw, 33vw"
                src="/why-partner/share-work.webp"
              />
            </div>
          </div>
        </div>
        <SpeakerGrid />
      </div>
    </section>
  );
}

export function ImpactSection() {
  return (
    <section
      id="our-impact"
      data-impact-section
      className="scroll-mt-28"
    >
      <div className="sticky-section-label">
        <p className="site-eyebrow">Our impact</p>
      </div>
      <div className="impact-sticky-stage">
        <div className="impact-sticky-frame">
          <h2 className="impact-section-title text-balance">
            2026 impact
          </h2>
          <div className="impact-grid">
            <StatCard
              className="impact-attendees"
              target={380}
              suffix="+"
              label="Attendee registrations"
              graphic="registrations"
            />
            <StatCard
              className="impact-partners"
              target={100}
              suffix="+"
              label="Partners"
              graphic="partners"
            />
            <StatCard
              className="impact-nps"
              target={87}
              suffix="%"
              label="Net promoter score"
              graphic="satisfaction"
            />
            <article className="impact-card impact-faculties">
              <div className="impact-faculty-heading">
                <h3 className="text-xl">Faculty representation</h3>
                <hr className="impact-faculty-divider" />
                <HairlineFigure variant="faculty" />
              </div>
              <dl className="impact-faculty-list">
                {facultyMix.map(([faculty, value]) => (
                  <div key={faculty} data-faculty-label={faculty} tabIndex={0}>
                    <dt>{faculty}</dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            </article>
            <AwardCard className="impact-award-2025" year="2025" />
            <AwardCard className="impact-award-2026" year="2026" />
            <StatCard
              className="impact-impressions"
              target={1.3}
              suffix="M+"
              decimals={1}
              label="Social media impressions"
              graphic="megaphone"
            />
            <a
              className="impact-card impact-news"
              href="https://globalnews.ca/video/11648924/ubc-biztechs-2026-blueprint-conference"
              rel="noreferrer"
              target="_blank"
            >
              <div className="impact-news-content">
                <div className="impact-news-header">
                  <p className="site-eyebrow">Featured on Global News</p>
                  <Image
                    className="impact-news-logo"
                    src="/global-news-logo.svg"
                    alt=""
                    width={88}
                    height={49}
                  />
                </div>
                <div className="impact-news-footer">
                  <HairlineFigure variant="television" />
                  <span className="impact-news-arrow" aria-hidden="true">
                    ↗
                  </span>
                </div>
              </div>
            </a>
          </div>
        </div>
      </div>
      <TestimonialCarousel />
    </section>
  );
}
