import { describe, expect, it } from "vitest";
import type { Answer } from "../server/types.ts";
import { grade } from "./grade.ts";

const tree: Answer = { word: "árbol", article: "el" };
const synonyms: Answer[] = [{ word: "hogar", article: "el" }];

describe("grade", () => {
  it.each([
    ["el árbol", "ok"],
    [" El  Árbol ", "ok"],
    ["el arbol", "fix"],
    ["árbol", "fix"],
    ["arbol", "fix"],
    ["el arbal", "near"],
    ["el rabol", "near"],
    ["arbl", "near"],
    ["la árbol", "wrong"],
    ["la arbal", "wrong"],
    ["el perro", "wrong"],
  ])("grades %j as %s", (typed, result) => {
    expect(grade(typed, tree, [])).toBe(result);
  });

  it("accepts a synonym", () => {
    const house: Answer = { word: "casa", article: "la" };

    expect(grade("hogar", house, synonyms)).toBe("synonym");
  });

  it("keeps ñ distinct from n", () => {
    expect(grade("nino", { word: "niño", article: "el" }, [])).toBe("near");
  });

  it("expects no article when there is no single one, and takes either", () => {
    const young: Answer = { word: "joven", article: null };

    for (const typed of ["joven", "el joven", "la joven"]) {
      expect(grade(typed, young, [])).toBe("ok");
    }
  });

  it("takes either article for a noun of both genders", () => {
    const teacher: Answer = { word: "profesor", article: "either" };

    expect(grade("el profesor", teacher, [])).toBe("ok");
    expect(grade("la profesor", teacher, [])).toBe("ok");
    expect(grade("profesor", teacher, [])).toBe("fix");
  });

  it("accepts any form of a headword that lists several", () => {
    const the: Answer = { word: "el, la", article: null };

    expect(grade("el", the, [])).toBe("ok");
    expect(grade("la", the, [])).toBe("ok");
  });

  it("does not treat a short wrong word as a typo", () => {
    expect(grade("la", { word: "de", article: null }, [])).toBe("wrong");
  });
});
