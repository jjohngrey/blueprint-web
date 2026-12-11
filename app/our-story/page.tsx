import type { Metadata } from "next";
import { StoryScroll } from "@/components/story-scroll";

export const metadata: Metadata = {
  title: "Our Story | BluePrint Tech Week",
};

export default function OurStoryPage() {
  return (
    <main className="relative isolate mx-auto w-full max-w-7xl px-3 pt-[max(6rem,calc(50svh-10rem))] pb-10 sm:pb-14 md:pt-24">
      <StoryScroll />
    </main>
  );
}
