import { getContentSources } from "@qiraathub/quran-data/reader";
import { validateContentRightsForRelease } from "@qiraathub/quran-data/rights-report";

try {
  validateContentRightsForRelease(getContentSources());
  process.stdout.write("Content rights release validation passed.\n");
} catch (error) {
  console.error(error instanceof Error ? error.message : "Content rights release validation failed.");
  process.exitCode = 1;
}
