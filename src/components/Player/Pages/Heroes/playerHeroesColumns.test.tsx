import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";
import { Provider } from "react-redux";
import { MemoryRouter } from "react-router-dom";
import React from "react";
import store from "../../../../store";
import strings from "../../../../lang/en-US.json";
import { playerHeroesOverviewColumns } from "./playerHeroesColumns";

const now = 1790000000;
const hour = 3600;
const heroColumn = playerHeroesOverviewColumns("1", strings as Strings)[0];

const renderHero = (row: any) =>
  render(
    <Provider store={store}>
      <MemoryRouter>
        {(heroColumn.displayFn as any)({ hero_id: 1, ...row }, heroColumn)}
      </MemoryRouter>
    </Provider>,
  ).container.textContent;

describe("last played on the player's heroes", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: now * 1000 });
    store.dispatch({ type: "strings", payload: strings } as any);
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("shows when the match ended", () => {
    const text = renderHero({
      last_played: now - 3 * hour,
      last_played_end: now - 2 * hour,
    });
    expect(text).toContain("2 hours ago");
  });

  it("falls back to last_played when the API has no end time", () => {
    expect(renderHero({ last_played: now - 3 * hour })).toContain(
      "3 hours ago",
    );
  });
});
