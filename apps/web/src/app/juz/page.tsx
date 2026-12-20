import type { Metadata } from "next";
import { QuranIndex } from "@/components/quran/QuranIndex";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Juz",
  description: "Browse the Quran by its 30 Juz reading divisions and open any Juz in the public reader.",
};

export default function JuzPage() {
  return (
    <main className="qx-page" id="main-content">
      <h1 className="qx-heading">The Quran</h1>
      <QuranIndex view="juz" />
    </main>
  );
}
