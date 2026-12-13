import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { getSurahDetails } from "@qiraathub/quran-data/reader";
import { parseQuranIndexView, QuranIndex } from "./QuranIndex";

const render = (view: Parameters<typeof QuranIndex>[0]["view"]) =>
  renderToStaticMarkup(createElement(QuranIndex, { view }));

describe("QuranIndex", () => {
  it("lists all 114 surahs in surah order with links, names and ayah counts", () => {
    const markup = render("surah");
    expect(markup.match(/href="\/surah\/\d+"/gu)).toHaveLength(114);
    expect(markup).toContain("Al-Fātiĥah");
    expect(markup).toContain("7 ayahs");
    expect(markup.indexOf('href="/surah/1"')).toBeLessThan(markup.indexOf('href="/surah/2"'));
  });

  it("marks the current view and keeps every tab a real link", () => {
    const markup = render("surah");
    expect(markup.match(/aria-current="page"/gu)).toHaveLength(1);
    for (const href of ['href="/quran"', 'href="/juz"', 'href="/quran?view=revelation"']) {
      expect(markup).toContain(href);
    }
  });

  it("orders revelation view by revelation order, with the first revealed surah first", () => {
    const markup = render("revelation");
    const first = [...Array(114).keys()].map((index) => index + 1).find((n) => getSurahDetails(n)?.revelationOrder === 1)!;
    const second = [...Array(114).keys()].map((index) => index + 1).find((n) => getSurahDetails(n)?.revelationOrder === 2)!;
    expect(markup.indexOf(`href="/surah/${first}"`)).toBeLessThan(markup.indexOf(`href="/surah/${second}"`));
    expect(markup.match(/href="\/surah\/\d+"/gu)).toHaveLength(114);
  });

  it("lists all 30 Juz linking to their first ayah", () => {
    const markup = render("juz");
    expect(markup.match(/Juz \d+<\/span>/gu)).toHaveLength(30);
    expect(markup).toContain('href="/surah/1#ayah-1"');
  });

  it("treats anything but 'revelation' as the surah view", () => {
    expect(parseQuranIndexView("revelation")).toBe("revelation");
    for (const value of [undefined, "juz", "x", ["revelation"]]) expect(parseQuranIndexView(value)).toBe("surah");
  });
});
