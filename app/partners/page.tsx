import type { Metadata } from "next";
import { PastPartnersSection } from "@/components/impact-section-v2";

export const metadata: Metadata = {
  title: "Partners | BluePrint Tech Week",
};

export default function PartnersPage() {
  return (
    <main className="relative isolate mx-auto flex w-full max-w-7xl flex-col gap-16 px-3 pt-24 pb-10 sm:pb-14">
      <PastPartnersSection />
    </main>
  );
}
