import { heroes } from "dotaconstants";
import { describe, expect, it } from "vitest";
import matchesSearch from "./matchesSearch";

const heroList = Object.values(heroes);
const found = (query: string) =>
  heroList
    .filter((hero) => matchesSearch(hero, query))
    .map((hero) => hero.localized_name);

describe("matchesSearch", () => {
  it("finds a hero by the short names the game uses", () => {
    expect(found("sf")).toEqual(["Shadow Fiend"]);
    expect(found("np")).toEqual(["Nature's Prophet"]);
    expect(found("WR")).toContain("Windranger");
  });

  it("finds every hero by each of its aliases", () => {
    heroList.forEach((hero) =>
      hero.aliases.forEach((alias) =>
        expect(found(alias)).toContain(hero.localized_name),
      ),
    );
  });

  it("still finds every hero by any part of its name", () => {
    heroList.forEach((hero) => {
      expect(found(hero.localized_name)).toContain(hero.localized_name);
      expect(found(hero.localized_name.slice(1, 4))).toContain(
        hero.localized_name,
      );
    });
  });

  it("matches nothing for text no hero has", () => {
    expect(found("zzz")).toEqual([]);
  });
});
