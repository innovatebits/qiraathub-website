import type { Metadata } from "next";
import { QuranIndex, parseQuranIndexView } from "@/components/quran/QuranIndex";

export const metadata: Metadata = {
  title: "Quran reader",
  description: "Browse the Quran in Arabic, with any currently available companion resources.",
};

export default async function QuranPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string | string[] }>;
}) {
  const { view } = await searchParams;
  return (
    <main className="qx-page" id="main-content">
      <h1 className="qx-heading">The Quran</h1>
      <QuranIndex view={parseQuranIndexView(view)} />
    </main>
  );
}
