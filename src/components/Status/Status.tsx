import React, { useEffect, useMemo, useState } from "react";
import Helmet from "react-helmet";
import CountUp from "react-countup";
import { abbreviateNumber } from "../../utility";
import Table from "../Table/Table";
import Spinner from "../Spinner/Spinner";
import config from "../../config";
import LogViewer from "../LogViewer/LogViewer";
import useStrings from "../../hooks/useStrings.hook";
import styles from "./Status.module.css";

const ROW_LIMIT = 100;
const API_BILLING_UNIT = 100;
const API_UNIT_PRICE_USD = 0.01;

const calculateApiRevenue = (calls: number): number => {
  if (!Number.isFinite(calls) || calls <= 0) return 0;
  return Math.ceil(calls / API_BILLING_UNIT) * API_UNIT_PRICE_USD;
};

const formatUsd = (amount: number): string =>
  amount.toLocaleString("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const SECTION_TITLES: Record<string, string> = {
  health: "Health",
  counts: "Counts",
  api_paths: "API Paths",
  api_status: "API Status",
  load_times: "Load Times (ms)",
  steam_api_paths: "Steam API Paths",
  retrieverRegistry: "Retriever Registry",
  retrieverCounts: "Retriever Counts",
  retrieverIPs: "Retriever IPs",
  retrieverSteamIDs: "Retriever Steam IDs",
  apiMetrics: "API Metrics",
  relTuples: "Relation Tuples",
  game_mode: "Game Mode",
  lobby_type: "Lobby Type",
  region: "Region",
};

const ADMIN_SECTIONS = new Set([
  "apiMetrics",
  "retrieverRegistry",
  "retrieverCounts",
  "retrieverIPs",
  "retrieverSteamIDs",
]);

const SECTION_ORDER = [
  "health",
  "counts",
  "apiMetrics",
  "api_status",
  "load_times",
  "api_paths",
  "steam_api_paths",
  "game_mode",
  "lobby_type",
  "region",
  "retrieverRegistry",
];

const formatSectionTitle = (key: string): string => {
  if (SECTION_TITLES[key]) return SECTION_TITLES[key];
  return key
    .replace(/_/g, " ")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/\b\w/g, (c) => c.toUpperCase());
};

const formatMetricValue = (val: number): string => {
  if (Math.abs(val) >= 1_000_000_000) {
    return abbreviateNumber(val);
  }
  return Number.isInteger(val)
    ? val.toLocaleString()
    : val.toLocaleString(undefined, { maximumFractionDigits: 2 });
};

const AnimatedNumber = ({
  start,
  end,
  abbreviateLarge = false,
}: {
  start: number;
  end: number;
  abbreviateLarge?: boolean;
}) => (
  <span title={typeof end === "number" ? end.toLocaleString() : String(end)}>
    <CountUp
      start={start}
      end={end}
      duration={10}
      delay={0}
      useEasing={false}
      separator=","
      decimals={Number.isInteger(end) ? 0 : 2}
      formattingFn={abbreviateLarge ? formatMetricValue : undefined}
    />
  </span>
);

const baseColumns = [
  {
    displayName: "key",
    field: "key",
    displayFn: (row: any) => <span className={styles.keyCell}>{row.key}</span>,
  },
  {
    displayName: "value",
    field: "value",
    displayFn: (row: any) => (
      <span className={styles.numCell}>
        {row.end != null && typeof row.end === "number" ? (
          <AnimatedNumber start={row.start} end={row.end} />
        ) : (
          row.value
        )}
      </span>
    ),
  },
];

const healthColumns = [
  {
    displayName: "key",
    field: "key",
    displayFn: (row: any) => <span className={styles.keyCell}>{row.key}</span>,
  },
  {
    displayName: "value",
    field: "value",
    displayFn: (row: any) => (
      <span className={styles.numCell}>
        {row.end != null && typeof row.end === "number" ? (
          <AnimatedNumber start={row.start} end={row.end} abbreviateLarge />
        ) : (
          row.value
        )}
      </span>
    ),
  },
  {
    displayName: "limit",
    field: "limit",
    displayFn: (row: any) => {
      const limit = Number(row.limit) || 0;
      const metric = Number(row.value) || 0;
      const ratio = limit > 0 ? Math.max(0, metric) / limit : 0;
      const pct = Math.round(ratio * 100);
      const barWidth = Math.min(100, Math.max(0, ratio * 100));
      const isDanger = ratio >= 0.9;
      const isWarn = !isDanger && ratio >= 0.75;
      const textClass = isDanger
        ? styles.healthDanger
        : isWarn
          ? styles.healthWarn
          : styles.healthOk;
      const barClass = isDanger
        ? styles.barDanger
        : isWarn
          ? styles.barWarn
          : styles.barOk;
      return (
        <div
          className={styles.healthCell}
          title={`${metric.toLocaleString()} / ${limit.toLocaleString()} (${pct}%)`}
        >
          <div className={styles.healthValues}>
            <span className={styles.mutedNum}>{abbreviateNumber(limit)}</span>
            <span className={`${styles.healthPct} ${textClass}`}>{pct}%</span>
          </div>
          <div className={styles.healthBarTrack}>
            <div
              className={`${styles.healthBarFill} ${barClass}`}
              style={{ width: `${barWidth}%` }}
            />
          </div>
        </div>
      );
    },
  },
];

const apiMetricsColumns = [
  {
    displayName: "key",
    field: "key",
    displayFn: (row: any) => <span className={styles.keyCell}>{row.key}</span>,
  },
  {
    displayName: "calls",
    field: "value",
    displayFn: (row: any) => (
      <span className={styles.numCell}>
        {row.end != null && typeof row.end === "number" ? (
          <AnimatedNumber start={row.start} end={row.end} />
        ) : (
          row.value
        )}
      </span>
    ),
  },
  {
    displayName: "revenue",
    field: "revenue",
    displayFn: (row: any) => (
      <span className={`${styles.numCell} ${styles.revenueCell}`}>
        {formatUsd(row.revenue)}
      </span>
    ),
  },
];

const retrieverColumns = [
  {
    displayName: "key",
    field: "key",
    displayFn: (row: any) => <span className={styles.keyCell}>{row.key}</span>,
  },
  {
    displayName: "up",
    field: "uptime",
    displayFn: (row: any) => (
      <span className={styles.numCell}>{Math.floor(row.uptime)}</span>
    ),
  },
  {
    displayName: "num",
    field: "numReadyAccounts",
    displayFn: (row: any) => (
      <span className={styles.numCell}>{row.numReadyAccounts}</span>
    ),
  },
  {
    displayName: "suc",
    field: "matchSuccesses",
    displayFn: (row: any) => (
      <span className={styles.numCell}>{row.matchSuccesses}</span>
    ),
  },
  {
    displayName: "req",
    field: "matchRequests",
    displayFn: (row: any) => (
      <span className={styles.numCell}>{row.matchRequests}</span>
    ),
  },
  {
    displayName: "tot",
    field: "limit",
    displayFn: (row: any) => (
      <span className={styles.numCell}>{row.limit}</span>
    ),
  },
];

// Wraps <Table /> inside a titled status card and renders ROW_LIMIT rows by
// default, with a styled footer button to expand and show the rest.
const ExpandableTable = ({
  title,
  data,
  columns,
  wide = false,
  adminOnly = false,
  ...rest
}: any) => {
  const [expanded, setExpanded] = useState(false);
  const truncated = data.length > ROW_LIMIT;
  const visibleData = expanded ? data : data.slice(0, ROW_LIMIT);
  return (
    <section className={`${styles.card} ${wide ? styles.cardWide : ""}`}>
      <div className={styles.cardHeader}>
        <div className={styles.cardTitleGroup}>
          <h2 className={styles.cardTitle}>{title}</h2>
          <span className={styles.countPill}>{data.length}</span>
        </div>
        {adminOnly && <span className={styles.adminPill}>Admin</span>}
      </div>
      <div className={styles.tableWrap}>
        <Table data={visibleData} columns={columns} {...rest} />
      </div>
      {truncated && (
        <button
          type="button"
          className={styles.expandButton}
          onClick={() => setExpanded((prev) => !prev)}
        >
          {expanded ? "Show less" : `Show all ${data.length} rows`}
        </button>
      )}
    </section>
  );
};

const Status = () => {
  const strings = useStrings();
  const [ts, setTs] = useState(Number(new Date()));
  const [logsCollapsed, setLogsCollapsed] = useState(false);
  const [logsExpanded, setLogsExpanded] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState({
    current: {} as Record<string, any>,
    last: {} as Record<string, any>,
  });

  useEffect(() => {
    let active = true;
    let last = state.current;
    const update = async () => {
      try {
        const resp = await fetch(`${config.VITE_API_HOST}/status`, {
          credentials: "include",
        });
        if (!resp.ok) {
          throw new Error(`HTTP ${resp.status}`);
        }
        const json = await resp.json();
        if (!active) return;
        const nextState = { current: json, last };
        setState(nextState);
        setLastUpdated(new Date());
        setError(null);
        // Save the value for the next update
        last = nextState.current;
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Failed to load status data",
        );
      }
    };
    update();
    const statusInterval = window.setInterval(update, 10000);
    const logsInterval = window.setInterval(
      () => {
        // Periodically clear the logs and reconnect
        setTs(Number(new Date()));
      },
      1 * 60 * 1000,
    );
    return () => {
      active = false;
      window.clearInterval(statusInterval);
      window.clearInterval(logsInterval);
    };
  }, []);

  const hasData = Object.keys(state.current).length > 0;

  const healthSummary = useMemo(() => {
    const health = state.current?.health;
    if (!health || typeof health !== "object") {
      return { total: 0, healthy: 0, warning: 0, critical: 0 };
    }
    const entries = Object.values(health) as Array<{
      metric?: number;
      limit?: number;
    }>;
    let warning = 0;
    let critical = 0;
    for (const entry of entries) {
      const limit = Number(entry?.limit) || 0;
      const metric = Number(entry?.metric) || 0;
      const ratio = limit > 0 ? Math.max(0, metric) / limit : 0;
      if (ratio >= 0.9) critical += 1;
      else if (ratio >= 0.75) warning += 1;
    }
    return {
      total: entries.length,
      healthy: entries.length - warning - critical,
      warning,
      critical,
    };
  }, [state.current]);

  const overallStatus = useMemo(() => {
    if (error) return { label: "Connection Issue", tone: "error" as const };
    if (!hasData) return { label: "Connecting…", tone: "ok" as const };
    if (healthSummary.critical > 0) {
      return {
        label: `${healthSummary.critical} Near Limit`,
        tone: "error" as const,
      };
    }
    if (healthSummary.warning > 0) {
      return {
        label: `${healthSummary.warning} Elevated`,
        tone: "warn" as const,
      };
    }
    return { label: "All Systems Operational", tone: "ok" as const };
  }, [error, hasData, healthSummary]);

  const { scalars, sections } = useMemo(() => {
    const scalarList: Array<{ key: string; value: any }> = [];
    const sectionKeys: string[] = [];
    for (const propName of Object.keys(state.current)) {
      const val = state.current[propName];
      if (val === null || typeof val !== "object") {
        scalarList.push({ key: propName, value: val });
      } else if (Object.keys(val).length > 0) {
        sectionKeys.push(propName);
      }
    }
    sectionKeys.sort((a, b) => {
      const ai = SECTION_ORDER.indexOf(a);
      const bi = SECTION_ORDER.indexOf(b);
      if (ai === -1 && bi === -1) return a.localeCompare(b);
      if (ai === -1) return 1;
      if (bi === -1) return -1;
      return ai - bi;
    });
    return { scalars: scalarList, sections: sectionKeys };
  }, [state.current]);

  const counts = state.current?.counts;
  const lastCounts = state.last?.counts;
  const apiStatus = state.current?.api_status;
  const lastApiStatus = state.last?.api_status;
  const loadTimes = state.current?.load_times;

  // apiMetrics is populated by the backend only when the user is an admin.
  const apiRevenueSummary = useMemo(() => {
    const metrics = state.current?.apiMetrics;
    if (!metrics || typeof metrics !== "object") return null;
    const entries = Object.values(metrics).filter(
      (v): v is number => typeof v === "number" && Number.isFinite(v),
    );
    if (entries.length === 0) return null;

    const totalCalls = entries.reduce((sum, n) => sum + n, 0);
    const totalRevenue = entries.reduce(
      (sum, n) => sum + calculateApiRevenue(n),
      0,
    );

    const lastMetrics = state.last?.apiMetrics;
    const lastEntries =
      lastMetrics && typeof lastMetrics === "object"
        ? Object.values(lastMetrics).filter(
            (v): v is number => typeof v === "number" && Number.isFinite(v),
          )
        : [];
    const lastTotalRevenue =
      lastEntries.length > 0
        ? lastEntries.reduce((sum, n) => sum + calculateApiRevenue(n), 0)
        : totalRevenue;

    return {
      totalCalls,
      totalRevenue,
      lastTotalRevenue,
      accountCount: entries.length,
    };
  }, [state.current, state.last]);

  return (
    <div className={styles.page}>
      <Helmet title={strings.title_status} />

      <header className={styles.header}>
        <div className={styles.titleGroup}>
          <h1 className={styles.title}>{strings.title_status}</h1>
          <span
            className={`${styles.statusBadge} ${
              overallStatus.tone === "error"
                ? styles.statusBadgeError
                : overallStatus.tone === "warn"
                  ? styles.statusBadgeWarn
                  : ""
            }`}
          >
            <span className={styles.statusDot} />
            {overallStatus.label}
          </span>
        </div>
        <div className={styles.meta}>
          <span>Auto-refresh: 10s</span>
          {lastUpdated && (
            <>
              <span className={styles.metaDivider}>•</span>
              <span>Updated {lastUpdated.toLocaleTimeString()}</span>
            </>
          )}
        </div>
      </header>

      {error && (
        <div className={styles.errorBanner} role="alert">
          Unable to refresh status metrics ({error}). Retrying automatically…
        </div>
      )}

      {hasData && (
        <div className={styles.summaryGrid}>
          {counts?.matches_last_day != null && (
            <div className={styles.summaryCard}>
              <span className={styles.summaryLabel}>Matches (24h)</span>
              <span className={styles.summaryValue}>
                <AnimatedNumber
                  start={lastCounts?.matches_last_day ?? counts.matches_last_day}
                  end={counts.matches_last_day}
                />
              </span>
              {counts.matches_prev_hour != null && (
                <span className={styles.summarySub}>
                  {Number(counts.matches_prev_hour).toLocaleString()} last hour
                </span>
              )}
            </div>
          )}

          {counts?.parsed_matches_last_day != null && (
            <div className={styles.summaryCard}>
              <span className={styles.summaryLabel}>Parsed Matches (24h)</span>
              <span className={styles.summaryValue}>
                <AnimatedNumber
                  start={
                    lastCounts?.parsed_matches_last_day ??
                    counts.parsed_matches_last_day
                  }
                  end={counts.parsed_matches_last_day}
                />
              </span>
              {counts.registry_parser != null && (
                <span className={styles.summarySub}>
                  {counts.registry_parser} active parsers
                </span>
              )}
            </div>
          )}

          {apiStatus?.["200"] != null && (
            <div className={styles.summaryCard}>
              <span className={styles.summaryLabel}>API 200 Responses</span>
              <span className={styles.summaryValue}>
                <AnimatedNumber
                  start={lastApiStatus?.["200"] ?? apiStatus["200"]}
                  end={apiStatus["200"]}
                />
              </span>
              {apiStatus["500"] != null && (
                <span className={styles.summarySub}>
                  {Number(apiStatus["500"]).toLocaleString()} errors (500)
                </span>
              )}
            </div>
          )}

          {loadTimes?.["50"] != null && (
            <div className={styles.summaryCard}>
              <span className={styles.summaryLabel}>API Latency (P50)</span>
              <span className={styles.summaryValue}>{loadTimes["50"]} ms</span>
              {loadTimes["95"] != null && (
                <span className={styles.summarySub}>
                  P95: {loadTimes["95"]} ms
                  {loadTimes["99"] != null ? ` • P99: ${loadTimes["99"]} ms` : ""}
                </span>
              )}
            </div>
          )}

          {healthSummary.total > 0 && (
            <div
              className={`${styles.summaryCard} ${
                healthSummary.critical > 0
                  ? styles.summaryCardError
                  : healthSummary.warning > 0
                    ? styles.summaryCardWarn
                    : styles.summaryCardSuccess
              }`}
            >
              <span className={styles.summaryLabel}>Health Checks</span>
              <span className={styles.summaryValue}>
                {healthSummary.healthy} / {healthSummary.total}
              </span>
              <span className={styles.summarySub}>
                {healthSummary.critical > 0
                  ? `${healthSummary.critical} ≥ 90% limit`
                  : healthSummary.warning > 0
                    ? `${healthSummary.warning} ≥ 75% limit`
                    : "All within normal limits"}
              </span>
            </div>
          )}

          {apiRevenueSummary && (
            <div
              className={`${styles.summaryCard} ${styles.summaryCardGold}`}
              title={`Estimated from ${apiRevenueSummary.totalCalls.toLocaleString()} billed API calls at $${API_UNIT_PRICE_USD.toFixed(2)} per ${API_BILLING_UNIT} calls`}
            >
              <div className={styles.summaryHeader}>
                <span className={styles.summaryLabel}>API Revenue (MTD)</span>
                <span className={styles.adminPill}>Admin</span>
              </div>
              <span className={styles.summaryValue}>
                <CountUp
                  start={apiRevenueSummary.lastTotalRevenue}
                  end={apiRevenueSummary.totalRevenue}
                  duration={10}
                  delay={0}
                  useEasing={false}
                  prefix="$"
                  separator=","
                  decimals={2}
                />
              </span>
              <span className={styles.summarySub}>
                {abbreviateNumber(apiRevenueSummary.totalCalls)} calls •{" "}
                {apiRevenueSummary.accountCount}{" "}
                {apiRevenueSummary.accountCount === 1 ? "account" : "accounts"}
              </span>
            </div>
          )}
        </div>
      )}

      <section className={styles.card}>
        <div className={styles.cardHeader}>
          <div className={styles.cardTitleGroup}>
            <h2 className={styles.cardTitle}>Live Logs</h2>
            <span className={styles.countPill}>Stream</span>
          </div>
          <div className={styles.cardActions}>
            {!logsCollapsed && (
              <button
                type="button"
                className={styles.ghostButton}
                onClick={() => setLogsExpanded((prev) => !prev)}
              >
                {logsExpanded ? "Compact" : "Expand"}
              </button>
            )}
            <button
              type="button"
              className={styles.ghostButton}
              onClick={() => setLogsCollapsed((prev) => !prev)}
            >
              {logsCollapsed ? "Show" : "Hide"}
            </button>
          </div>
        </div>
        {!logsCollapsed && (
          <div
            className={`${styles.logBody} ${logsExpanded ? styles.logBodyExpanded : ""}`}
          >
            <LogViewer
              key={ts}
              url={`${config.VITE_API_HOST}/logs`}
              enableSearch
              onLoad={() => {
                // Trigger a reload since socket connection ended
                setTs(Number(new Date()));
              }}
            />
          </div>
        )}
      </section>

      {scalars.length > 0 && (
        <div className={styles.scalarsRow}>
          {scalars.map((item) => (
            <div key={item.key} className={styles.scalarChip}>
              <span className={styles.scalarKey}>
                {formatSectionTitle(item.key)}
              </span>
              <span className={styles.scalarVal}>{String(item.value)}</span>
            </div>
          ))}
        </div>
      )}

      {!hasData && !error ? (
        <div className={styles.loadingState}>
          <Spinner />
          <span>Loading system metrics…</span>
        </div>
      ) : (
        <div className={styles.tablesGrid}>
          {sections.map((propName) => {
            const title = formatSectionTitle(propName);
            const sectionVal = state.current[propName];
            const adminOnly = ADMIN_SECTIONS.has(propName);

            if (propName === "retrieverRegistry") {
              return (
                <ExpandableTable
                  key={propName}
                  title={title}
                  wide
                  adminOnly={adminOnly}
                  data={Object.values(sectionVal)}
                  columns={retrieverColumns}
                />
              );
            }

            if (propName === "apiMetrics") {
              const data = Object.keys(sectionVal || {}).map((key) => {
                const calls = Number(sectionVal?.[key]) || 0;
                return {
                  key,
                  value: calls,
                  start: state.last?.[propName]?.[key] ?? calls,
                  end: calls,
                  revenue: calculateApiRevenue(calls),
                };
              });
              return (
                <ExpandableTable
                  key={propName}
                  title={title}
                  adminOnly={adminOnly}
                  data={data}
                  columns={apiMetricsColumns}
                />
              );
            }

            if (typeof Object.values(sectionVal)[0] !== "number") {
              // multi-column (metric + limit)
              const data = Object.keys(sectionVal || {}).map((key) => ({
                key,
                value: sectionVal?.[key]?.metric,
                start:
                  state.last?.[propName]?.[key]?.metric ??
                  sectionVal?.[key]?.metric,
                end: sectionVal?.[key]?.metric,
                limit: sectionVal?.[key]?.limit,
              }));
              return (
                <ExpandableTable
                  key={propName}
                  title={title}
                  adminOnly={adminOnly}
                  data={data}
                  columns={healthColumns}
                />
              );
            }

            const data = Object.keys(sectionVal || {}).map((key) => ({
              key,
              value: sectionVal?.[key],
              start: state.last?.[propName]?.[key] ?? sectionVal?.[key],
              end: sectionVal?.[key],
            }));
            return (
              <ExpandableTable
                key={propName}
                title={title}
                adminOnly={adminOnly}
                data={data}
                columns={baseColumns}
              />
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Status;
