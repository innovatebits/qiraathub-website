import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import GlobalError from "../../app/global-error";
import NotFound from "../../app/not-found";
import SurahNotFound from "../../app/surah/[surahId]/not-found";
import { siteConfig } from "../../lib/site/site-config";
import { ErrorRecovery } from "./ErrorRecovery";

describe("error and recovery UI", () => {
  it("renders ErrorRecovery without leaking internal error text", () => {
    const error = Object.assign(new Error("SELECT * FROM secret_table failed"), { digest: "dig_9876" });
    const markup = renderToStaticMarkup(<ErrorRecovery error={error} reset={() => {}} />);

    expect(markup).toContain("We could not load this page");
    expect(markup).toContain("Try again");
    expect(markup).toContain('href="/quran"');
    expect(markup).toContain('href="/"');
    expect(markup).toContain("dig_9876");
    expect(markup).not.toContain("secret_table");
    expect(markup).not.toContain("SELECT *");
  });

  it("renders contextual quran recovery without substituting text", () => {
    const markup = renderToStaticMarkup(
      <ErrorRecovery context="quran" error={new Error("corpus error")} reset={() => {}} />,
    );
    expect(markup).toContain("We could not load this Quran view");
    expect(markup).toContain("never substitute unverified text");
  });

  it("renders custom 404 and Surah 404 pages with reader navigation", () => {
    const notFoundMarkup = renderToStaticMarkup(<NotFound />);
    expect(notFoundMarkup).toContain("Page not found");
    expect(notFoundMarkup).toContain('href="/quran"');
    expect(notFoundMarkup).toContain('href="/juz"');
    expect(notFoundMarkup).toContain('href="/"');

    const surahNotFoundMarkup = renderToStaticMarkup(<SurahNotFound />);
    expect(surahNotFoundMarkup).toContain("Surah not found");
    expect(surahNotFoundMarkup).toContain("1 to 114");
    expect(surahNotFoundMarkup).toContain('href="/quran"');
  });

  it("renders self-contained GlobalError with central brand name", () => {
    const markup = renderToStaticMarkup(
      <GlobalError error={Object.assign(new Error("root boom"), { digest: "root_1234" })} reset={() => {}} />,
    );
    expect(markup).toContain(siteConfig.name);
    expect(markup).toContain("Try again");
    expect(markup).toContain('href="/quran"');
    expect(markup).toContain("root_1234");
    expect(markup).not.toContain("root boom");
  });
});
