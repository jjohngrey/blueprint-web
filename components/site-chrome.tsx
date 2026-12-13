"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

type ContactIconProps = {
  className?: string;
};

function GlobeIcon({ className }: ContactIconProps) {
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 24 24">
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.4 2.5 3.6 5.5 3.6 9S14.4 18.5 12 21c-2.4-2.5-3.6-5.5-3.6-9S9.6 5.5 12 3Z" />
    </svg>
  );
}

function InstagramIcon({ className }: ContactIconProps) {
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 24 24">
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.4" cy="6.6" r="1" fill="currentColor" stroke="none" />
    </svg>
  );
}

function LinkedInIcon({ className }: ContactIconProps) {
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 24 24">
      <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.34V8.98h3.41v1.57h.05c.47-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.29ZM5.32 7.41a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12ZM7.1 20.45H3.54V8.98H7.1v11.47Z" />
    </svg>
  );
}

function EmailIcon({ className }: ContactIconProps) {
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 24 24">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m4 7 8 6 8-6" />
    </svg>
  );
}

const navigation = [
  ["About", "/our-story"],
  ["Partners", "/partners"],
  ["FAQ", "/faq"],
] as const;

export function SiteHeader() {
  const pathname = usePathname();
  const [navVisible, setNavVisible] = useState(true);
  const lastScrollPosition = useRef(0);
  const scrollFrame = useRef(0);

  useEffect(() => {
    lastScrollPosition.current = window.scrollY;
    const handleScroll = () => {
      if (scrollFrame.current) return;
      scrollFrame.current = requestAnimationFrame(() => {
        const nextPosition = window.scrollY;
        const delta = nextPosition - lastScrollPosition.current;
        if (nextPosition < 24 || delta < -3) setNavVisible(true);
        else if (delta > 6) setNavVisible(false);
        lastScrollPosition.current = nextPosition;
        scrollFrame.current = 0;
      });
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll);
    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
      cancelAnimationFrame(scrollFrame.current);
    };
  }, [pathname]);

  return (
    <header className="site-header-sticky w-full">
      <nav className="site-scroll-navbar w-full" data-visible={navVisible} onFocusCapture={() => setNavVisible(true)}>
        <div className="mx-auto grid w-full max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-4 px-3 py-4 max-sm:grid-cols-1 max-sm:gap-3">
          <div className="flex flex-wrap gap-4 max-sm:order-2 max-sm:justify-center">
            {navigation.map(([label, href]) => (
              <Link
                key={href}
                href={href}
                aria-current={pathname === href ? "page" : undefined}
                className="site-nav-link site-nav-underline"
              >
                {label}
              </Link>
            ))}
          </div>
          <div className="justify-self-center max-sm:order-1">
            <Link href="/" className="site-wordmark site-nav-underline">
              BluePrint Tech Week
            </Link>
          </div>
        </div>
      </nav>
    </header>
  );
}

export function SiteFooter({ signup }: { signup: ReactNode }) {
  return (
    <footer id="site-footer" className="site-footer relative isolate w-full overflow-hidden border-t border-rule">
      <div className="footer-video-wrap mx-auto w-full max-w-7xl px-3 pt-8">
        <video src="/hero.mp4" aria-label="BluePrint Tech Week video" autoPlay loop muted playsInline className="block w-full rounded-lg" />
      </div>
      <div className="site-footer-inner relative z-10 mx-auto flex w-full max-w-7xl flex-col justify-between px-3 pb-6 pt-8">
        <div className="flex w-full flex-col gap-8 sm:flex-row sm:justify-between sm:gap-14">
          <div className="space-y-3 text-left">
            <p className="site-eyebrow">Contacts</p>
            <div className="flex flex-col items-start gap-2">
              <a className="site-nav-underline inline-flex w-fit items-center gap-2" href="https://www.ubcbiztech.com">
                <GlobeIcon className="h-4 w-4 shrink-0 fill-none stroke-current stroke-[1.75]" />
                <span>www.ubcbiztech.com</span>
              </a>
              <a className="site-nav-underline inline-flex w-fit items-center gap-2" href="https://www.instagram.com/ubcbiztech">
                <InstagramIcon className="h-4 w-4 shrink-0 fill-none stroke-current stroke-[1.75]" />
                <span>ubcbiztech</span>
              </a>
              <a className="site-nav-underline inline-flex w-fit items-center gap-2" href="https://www.linkedin.com/company/ubcbiztech/">
                <LinkedInIcon className="h-4 w-4 shrink-0 fill-current" />
                <span>ubcbiztech</span>
              </a>
              <a className="site-nav-underline inline-flex w-fit items-center gap-2" href="mailto:blueprint@ubcbiztech.com">
                <EmailIcon className="h-4 w-4 shrink-0 fill-none stroke-current stroke-[1.75]" />
                <span>blueprint@ubcbiztech.com</span>
              </a>
            </div>
          </div>
          <div className="w-full max-w-md self-end text-right sm:self-start">
            {signup}
          </div>
        </div>
      </div>
    </footer>
  );
}
