import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { render, waitFor } from "@testing-library/react";
import { Provider } from "react-redux";
import { createStore } from "redux";
import Status from "./Status";
import strings from "../../lang/en-US.json";

const fakeStore = createStore(() => ({ app: { strings } }));

class MockEventSource {
  static CLOSED = 2;
  readyState = 1;
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: (() => void) | null = null;
  close = vi.fn();
}

const renderStatus = () =>
  render(
    <Provider store={fakeStore}>
      <Status />
    </Provider>,
  );

describe("Status", () => {
  beforeEach(() => {
    vi.stubGlobal("EventSource", MockEventSource);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("hides API revenue and API Metrics when apiMetrics is not populated", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          health: {
            postgresUsage: { metric: 100, limit: 1000 },
          },
          counts: {
            matches_last_day: 50000,
          },
          apiMetrics: {},
        }),
      }),
    );

    const { queryByText, findByText } = renderStatus();
    await findByText("Matches (24h)");
    expect(queryByText("API Revenue (MTD)")).toBeNull();
    expect(queryByText("API Metrics")).toBeNull();
  });

  it("renders API Revenue (MTD) card and per-account revenue when apiMetrics is populated", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          health: {
            postgresUsage: { metric: 100, limit: 1000 },
          },
          counts: {
            matches_last_day: 50000,
          },
          apiMetrics: {
            id_101: 250050, // ceil(250050/100) * 0.01 = $25.01
            id_202: 10000, // ceil(10000/100) * 0.01 = $1.00
          },
        }),
      }),
    );

    const { findByText, getByText, queryByText } = renderStatus();
    await findByText("API Revenue (MTD)");
    expect(queryByText("Admin")).toBeNull();
    await waitFor(() => {
      expect(getByText("$26.01")).toBeTruthy();
    });
    expect(getByText("API Metrics")).toBeTruthy();
    expect(getByText("$25.01")).toBeTruthy();
    expect(getByText("$1.00")).toBeTruthy();
  });
});
