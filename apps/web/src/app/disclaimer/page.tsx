import type { Metadata } from "next";
import { LegalPage, LegalSection } from "../../components/legal/LegalPage";
import { siteConfig } from "../../lib/site-config";

export const metadata: Metadata = {
  title: "Content Disclaimer",
  description: `Sources, attribution and limits of the content shown in ${siteConfig.name}.`,
};

export default function DisclaimerPage() {
  return (
    <LegalPage
      intro={`${siteConfig.name} presents the Quran and related materials from third-party sources. This page explains what that means for accuracy and rights.`}
      title="Content Disclaimer"
    >
      <LegalSection title="Quran text">
        <p>
          The Arabic text is shown from a recorded source and edition and is not generated, paraphrased or silently
          changed by us. Despite structural checks, errors can occur. For recitation or study, please verify against a
          trusted printed mushaf and consult qualified scholars.
        </p>
      </LegalSection>

      <LegalSection title="Translations, transliteration, tafsir and word glosses">
        <p>
          These are human works distinct from the Quran text. They reflect their authors&apos; understanding, are not
          authoritative rulings and have not been independently reviewed by scholars on this service.
        </p>
      </LegalSection>

      <LegalSection title="Recitation audio">
        <p>
          Audio is streamed from a third-party provider. The reciters and their recordings remain the property of
          their rights holders, and availability depends on that provider.
        </p>
      </LegalSection>

      <LegalSection title="Source attribution">
        <p>
          Each resource identifies its original source or provider where known, with a link to the source catalogue.
          The reader credits Quranic Universal Library, Quran.com, Quran411 and AlQuran Cloud as applicable. Third-party
          creators and providers remain the source of their respective materials.
        </p>
      </LegalSection>

      <LegalSection title="Not religious or legal advice">
        <p>Nothing here is a fatwa, religious ruling or legal advice. The service is a reading aid.</p>
      </LegalSection>
    </LegalPage>
  );
}
