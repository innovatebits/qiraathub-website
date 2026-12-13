import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ReadingGoal } from "./ReadingGoal";

describe("ReadingGoal", () => {
  it("renders nothing on the server, because the local date is only known in the browser", () => {
    expect(renderToStaticMarkup(<ReadingGoal />)).toBe("");
  });
});
