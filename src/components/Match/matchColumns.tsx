import React from "react";
import { Tooltip } from "@mui/material";
import {
  heroes,
  player_colors as playerColors,
  order_types as orderTypes,
  item_ids as itemIds,
  permanent_buffs as buffs,
} from "dotaconstants";
import ReactTooltip from "react-tooltip";
import { Radio as RadioButton } from "@mui/material";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import {
  formatSeconds,
  abbreviateNumber,
  percentile,
  sum,
  subTextStyle,
  getHeroesById,
  rankTierToString,
  groupBy,
  compileLevelOneStats,
  formatTemplateToString,
} from "../../utility";
import { TableHeroImage, inflictorWithValue } from "../Visualizations";
import { CompetitiveRank } from "../Visualizations/Table/HeroImage";
import { IconBackpack, IconRadiant, IconDire } from "../Icons";
import constants from "../constants";
import {
  StyledAbilityUpgrades,
  StyledBackpack,
  StyledCosmetic,
  StyledDeathsSummary,
  StyledDivClearBoth,
  StyledPlayersDeath,
  StyledRunes,
  StyledUnusedItem,
  StyledAghanimsBuffs,
  StyledLevel,
  StyledPlayerColor,
} from "./StyledMatch";
import sword from "../Icons/Sword.svg";
import lightning from "../Icons/Lightning.svg";
import TargetsBreakdown from "./TargetsBreakdown";
import HeroImage from "./../Visualizations/HeroImage";
import ItemTooltip from "../ItemTooltip/ItemTooltip";
import config from "../../config";
import { items } from "dotaconstants";
import {
  getRoleLabels,
  rolePositions,
  type LaneRole,
  type StatPlayer,
} from "./Laning/laning.utils";
import styles from "./StyledMatch.module.css";

const heroNames = getHeroesById();
const parsedBenchmarkCols = ["lhten", "stuns_per_min"];

const shardTooltip = <ItemTooltip item={items.aghanims_shard} />;
const scepterTooltip = <ItemTooltip item={items.ultimate_scepter} />;
const AGHANIMS_SHARD = 12;
const AGHANIMS_SCEPTER = 2;

export default (strings: Strings, beta = false) => {
  const heroTd = (
    row: MatchPlayer,
    col?: any,
    field?: any,
    index?: number,
    hideName?: boolean,
    party?: React.ReactNode,
  ): React.ReactNode | null => {
    const heroName =
      heroes[row.hero_id] &&
      heroes[row.hero_id].localized_name.toLowerCase().replace(" ", "-");
    return (
      <TableHeroImage
        title={row.name || row.personaname || strings.general_anonymous}
        registered={row.last_login}
        contributor={row.is_contributor}
        subscriber={row.is_subscriber}
        accountId={row.account_id}
        playerSlot={row.player_slot}
        subtitle={
          <CompetitiveRank
            rankTier={rankTierToString(row.rank_tier)}
            computedMmr={beta ? row.computed_mmr : undefined}
          />
        }
        hideText={hideName}
        confirmed={Boolean(row.account_id && row.name)}
        party={party}
        heroName={
          heroes[row.hero_id]
            ? heroes[row.hero_id].localized_name
            : strings.general_no_hero
        }
        heroID={String(row.hero_id)}
        facet={row.hero_variant}
        // showGuide={showGuide}
        // guideType={guideType}
        // guideUrl={
        //   heroes[row.hero_id] &&
        //   `https://moremmr.com/en/heroes/${heroName}/videos?utm_source=opendota&utm_medium=heroes&utm_campaign=${heroName}`
        // }
        randomed={row.randomed}
        repicked={row.repicked}
        predictedVictory={row.pred_vict}
        leaverStatus={row.leaver_status}
        hero={compileLevelOneStats(heroes[row.hero_id])}
      />
    );
  };

  const heroTdColumn = {
    displayName: strings.th_avatar,
    field: "player_slot",
    key: "heroTd",
    displayFn: heroTd,
    sortFn: true,
  };

  const partyStyles = (row: MatchPlayer, match: Match) => {
    if (
      row.party_size === 1 ||
      (match.players &&
        !match.players.map((player) => player.party_id).reduce(sum))
    ) {
      return null;
    }
    // groupBy party id, then remove all the solo players, then find the index the party the row player is in
    const index = Object.values<any[]>(groupBy(match.players, "party_id"))
      .filter((x) => x.length > 1)
      .findIndex((x) => x.find((y) => y.player_slot === row.player_slot));
    return (
      <div className={`group group${index}`}>
        <div className="numerals">{["I", "II", "III", "IV"][index]}</div>
      </div>
    );
  };

  const findBuyTime = (
    purchaseLog: any[],
    itemKey: string,
    _itemSkipCount: number,
  ) => {
    let skipped = 0;
    let itemSkipCount = _itemSkipCount || 0;
    const purchaseEvent = purchaseLog?.findLast((item) => {
      if (item.key !== itemKey) {
        return false;
      }

      if (!itemSkipCount || itemSkipCount <= skipped) {
        itemSkipCount += 1;
        return true;
      }

      skipped += 1;
      return false;
    });

    return {
      itemSkipCount,
      purchaseEvent,
    };
  };

  const itemsTd = (row: MatchPlayer) => {
    const itemArray = [];
    const additionalItemArray = [];
    const backpackItemArray = [];

    const visitedItemsCount: Record<string, number> = {};

    for (let i = 0; i < 6; i += 1) {
      const itemKey =
        itemIds[row[`item_${i}` as keyof MatchPlayer] as keyof typeof itemIds];
      const { itemSkipCount, purchaseEvent } = findBuyTime(
        row.purchase_log,
        itemKey,
        visitedItemsCount[itemKey],
      );
      visitedItemsCount[itemKey] = itemSkipCount;

      if (items[itemKey as keyof Items]) {
        itemArray.push(
          inflictorWithValue(
            itemKey,
            formatSeconds(purchaseEvent && purchaseEvent.time),
          ),
        );
      }

      // Use hero_id because Meepo showing up as an additional unit in some matches http://dev.dota2.com/showthread.php?t=132401
      // This is actually a number but we type it as string to match keys of Heroes
      if ((row.hero_id as unknown as number) === 80 && row.additional_units) {
        const additionalItemKey =
          itemIds[row.additional_units[0][`item_${i}`] as keyof typeof itemIds];
        const additionalFirstPurchase =
          row.first_purchase_time && row.first_purchase_time[additionalItemKey];

        if (items[additionalItemKey as keyof Items]) {
          additionalItemArray.push(
            inflictorWithValue(
              additionalItemKey,
              formatSeconds(additionalFirstPurchase),
            ),
          );
        }
      }

      const backpackItemKey =
        itemIds[
          row[`backpack_${i}` as keyof MatchPlayer] as keyof typeof itemIds
        ];
      const backpackfirstPurchase =
        row.first_purchase_time && row.first_purchase_time[backpackItemKey];

      if (items[backpackItemKey as keyof Items]) {
        backpackItemArray.push(
          inflictorWithValue(
            backpackItemKey,
            formatSeconds(backpackfirstPurchase),
            "backpack",
          ),
        );
      }
    }

    return (
      <StyledDivClearBoth>
        {itemArray && <div>{itemArray}</div>}
        {additionalItemArray && <div>{additionalItemArray}</div>}
        {backpackItemArray && backpackItemArray.length > 0 && (
          <StyledBackpack>
            <div
              data-hint={strings.tooltip_backpack}
              data-hint-position="bottom"
            >
              <IconBackpack />
            </div>
            {backpackItemArray}
          </StyledBackpack>
        )}
      </StyledDivClearBoth>
    );
  };

  const overviewColumns = (match: Match) => {
    const cols = (
      [
        {
          displayName: strings.th_avatar,
          field: "player_slot",
          displayFn: (row: MatchPlayer, col: any, field: any, i: number) =>
            heroTd(row, col, field, i, false, partyStyles(row, match)),
          sortFn: true,
          width: 170,
        },
        {
          displayName: strings.th_level,
          tooltip: strings.tooltip_level,
          field: "level",
          sortFn: true,
          maxFn: true,
          sumFn: true,
          textAlign: "center",
          paddingRight: 7,
          width: 41,
          displayFn: (row: MatchPlayer, col: any, field: any) => (
            <StyledLevel>
              <span>{field}</span>
              <svg viewBox="0 0 36 36" className="circular_chart">
                <path
                  className="circle"
                  strokeDasharray={`${
                    (field / constants.dotaMaxLevel) * 100
                  }, 100`}
                  d="M18 2.0845
                a 15.9155 15.9155 0 0 1 0 31.831
                a 15.9155 15.9155 0 0 1 0 -31.831"
                />
              </svg>
            </StyledLevel>
          ),
        },
        {
          displayName: strings.th_kills,
          tooltip: strings.tooltip_kills,
          field: "kills",
          displayFn: (row: MatchPlayer, col: any, field: any) => field || "-",
          sortFn: true,
          sumFn: true,
          color: "hsla(123, 25%, 57%, 1)",
          textAlign: "right",
          paddingLeft: 10,
          paddingRight: 5,
          width: 21,
          underline: "max",
        },
        {
          displayName: strings.th_deaths,
          tooltip: strings.tooltip_deaths,
          field: "deaths",
          displayFn: (row: MatchPlayer, col: any, field: any) => field || "-",
          sortFn: true,
          sumFn: true,
          color: "hsla(0, 80%, 65%, 1)",
          textAlign: "right",
          paddingLeft: 5,
          paddingRight: 5,
          width: 21,
          underline: "min",
        },
        {
          displayName: strings.th_assists,
          tooltip: strings.tooltip_assists,
          field: "assists",
          displayFn: (row: MatchPlayer, col: any, field: any) => field || "-",
          sortFn: true,
          sumFn: true,
          color: constants.colorBlueGray,
          textAlign: "right",
          paddingLeft: 5,
          paddingRight: 14,
          width: 21,
          underline: "max",
        },
        {
          displayName: strings.th_last_hits,
          tooltip: strings.tooltip_last_hits,
          field: "last_hits",
          displayFn: (row: MatchPlayer, col: any, field: any) => field || "-",
          sortFn: true,
          sumFn: true,
          // relativeBars: true,
          textAlign: "right",
          paddingRight: 0,
          paddingLeft: 14,
          width: 21,
          underline: "max",
        },
        {
          displayName: "/",
          displayFn: () => "/",
          sumFn: true,
          displaySumFn: () => "/",
          width: 5,
          paddingRight: 2,
          paddingLeft: 2,
          color: "rgba(255, 255, 255, 0.4)",
          className: "no-col-hover",
        },
        {
          displayName: strings.th_denies,
          tooltip: strings.tooltip_denies,
          field: "denies",
          displayFn: (row: MatchPlayer, col: any, field: any) => field || "-",
          sortFn: true,
          sumFn: true,
          // relativeBars: true,
          paddingLeft: 0,
          paddingRight: 8,
          width: 21,
          underline: "max",
        },
        {
          displayName: strings.th_net_worth,
          tooltip: strings.tooltip_net_worth,
          field: "net_worth",
          sortFn: true,
          color: constants.golden,
          sumFn: true,
          displayFn: (row: MatchPlayer) => abbreviateNumber(row.net_worth),
          textAlign: "right",
          width: 32,
          underline: "max",
        },
        {
          displayName: strings.th_gold_per_min,
          tooltip: strings.tooltip_gold_per_min,
          field: "gold_per_min",
          sortFn: true,
          sumFn: true,
          // relativeBars: true,
          textAlign: "right",
          paddingRight: 0,
          paddingLeft: 10,
          width: 25,
          underline: "max",
        },
        {
          displayName: "/",
          displayFn: () => "/",
          sumFn: true,
          displaySumFn: () => "/",
          width: 5,
          paddingRight: 2,
          paddingLeft: 2,
          color: "rgba(255, 255, 255, 0.4)",
          className: "no-col-hover",
        },
        {
          displayName: strings.th_xp_per_min,
          tooltip: strings.tooltip_xp_per_min,
          field: "xp_per_min",
          sortFn: true,
          sumFn: true,
          // relativeBars: true,
          paddingLeft: 0,
          paddingRight: 11,
          width: 25,
          underline: "max",
        },
        {
          displayName: strings.th_hero_damage,
          tooltip: strings.tooltip_hero_damage,
          field: "hero_damage",
          sortFn: true,
          sumFn: true,
          displayFn: (row: MatchPlayer) => abbreviateNumber(row.hero_damage),
          // relativeBars: true,
          textAlign: "right",
          paddingLeft: 14,
          paddingRight: 5,
          width: 32,
          underline: "max",
        },
        {
          displayName: strings.th_tower_damage,
          tooltip: strings.tooltip_tower_damage,
          field: "tower_damage",
          displayFn: (row: MatchPlayer) => abbreviateNumber(row.tower_damage),
          sortFn: true,
          sumFn: true,
          // relativeBars: true,
          textAlign: "right",
          paddingLeft: 5,
          paddingRight: 5,
          width: 32,
          underline: "max",
        },
        {
          displayName: strings.th_hero_healing,
          tooltip: strings.tooltip_hero_healing,
          field: "hero_healing",
          sortFn: true,
          sumFn: true,
          displayFn: (row: MatchPlayer) => abbreviateNumber(row.hero_healing),
          // relativeBars: true,
          textAlign: "right",
          paddingLeft: 5,
          paddingRight: 14,
          width: 32,
          underline: "max",
        },
        {
          displayName: strings.th_items,
          tooltip: strings.tooltip_items,
          field: "items",
          width: 240,
          displayFn: itemsTd,
        },
      ] as any[]
    )
      .concat(
        match.players.map((player) => player.item_neutral).reduce(sum, 0) > 0
          ? {
              field: "item_neutral",
              width: 20,
              paddingRight: 23,
              paddingLeft: 5,
              displayFn: (row: MatchPlayer) => (
                <div
                  style={{
                    height: 30,
                    width: 30,
                    backgroundColor: "rgba(38, 71, 90, 0.29)",
                    borderRadius: "15px",
                  }}
                >
                  {row.item_neutral
                    ? inflictorWithValue(
                        itemIds[
                          row.item_neutral as unknown as keyof typeof itemIds
                        ],
                        itemIds[
                          row.item_neutral2 as unknown as keyof typeof itemIds
                        ],
                        "neutral",
                      )
                    : null}
                </div>
              ),
            }
          : [],
      )
      .concat({
        paddingLeft: 5,
        paddingRight: 0,
        width: 32,
        displayFn: (row: MatchPlayer) => (
          <StyledAghanimsBuffs>
            <ReactTooltip id="scepter" effect="solid" place="left">
              {scepterTooltip}
            </ReactTooltip>
            <ReactTooltip id="shard" effect="solid" place="left">
              {shardTooltip}
            </ReactTooltip>
            <img
              src={`/assets/images/dota2/scepter_${
                row.permanent_buffs &&
                row.permanent_buffs.some(
                  (b) => b.permanent_buff === AGHANIMS_SCEPTER,
                )
                  ? "1"
                  : "0"
              }.png`}
              alt="Aghanim's Scepter"
              data-tip={scepterTooltip}
              data-for="scepter"
            />
            <img
              src={`/assets/images/dota2/shard_${
                row.permanent_buffs &&
                row.permanent_buffs.some(
                  (b) => b.permanent_buff === AGHANIMS_SHARD,
                )
                  ? "1"
                  : "0"
              }.png`}
              alt="Aghanim's Shard"
              data-tip={shardTooltip}
              data-for="shard"
            />
          </StyledAghanimsBuffs>
        ),
      })
      .concat(
        match.players
          .map(
            (player) => player.permanent_buffs && player.permanent_buffs.length,
          )
          .reduce(sum, 0) > 0
          ? {
              displayName: strings.th_permanent_buffs,
              tooltip: strings.tooltip_permanent_buffs,
              field: "permanent_buffs",
              width: 60,
              displayFn: (row: MatchPlayer) =>
                row.permanent_buffs && row.permanent_buffs.length > 0
                  ? row.permanent_buffs
                      .filter(
                        (b) =>
                          b.permanent_buff !== AGHANIMS_SCEPTER &&
                          b.permanent_buff !== AGHANIMS_SHARD,
                      )
                      .map((buff) =>
                        inflictorWithValue(
                          buffs[buff.permanent_buff as keyof typeof buffs],
                          buff.stack_count,
                          "buff",
                        ),
                      )
                  : "-",
            }
          : [],
      );

    if (match.players.some((p) => p.position_est)) {
      cols.splice(1, 0, {
        displayName: strings.th_position_est,
        tooltip: strings.tooltip_position_est,
        field: "position_est",
        sortFn: true,
        textAlign: "center",
        paddingRight: 7,
        width: 35,
        displayFn: (row: MatchPlayer, col: any, field: any) => field || "-",
      });
    }

    return cols;
  };

  const abilityMapping = (index: number, upgradesArr: any[], hero: number) => {
    // Map the actual level position to the position in the data array
    // Some levels now don't correspond to any ability upgrade
    // 21 to 23 are the additional abilities gained at level 30
    const mapping = {
      17: -1,
      19: -1,
      18: 16,
      20: 17,
      25: 18,
      30: -1,
      21: -1,
      22: -1,
      23: -1,
    };
    const ability =
      upgradesArr[
        (hero !== 74 && mapping[index as keyof typeof mapping]) || index - 1
      ];

    return ability
      ? inflictorWithValue(undefined, undefined, undefined, undefined, ability)
      : null;
  };

  const abilityColumns = () => {
    const cols: any[] = Array.from(new Array(26), (_, index) => ({
      displayName: `${index}`,
      tooltip: "Ability upgraded at this level",
      field: `ability_upgrades_arr_${index}`,
      displayFn: (row: MatchPlayer) => {
        if (!row.ability_upgrades_arr) {
          return null;
        }
        return (
          <StyledAbilityUpgrades data-tip data-for={`au_${row.player_slot}`}>
            <div className="ability">
              {abilityMapping(
                index,
                row.ability_upgrades_arr,
                row.hero_id as unknown as number,
              ) || <div className="placeholder" />}
            </div>
          </StyledAbilityUpgrades>
        );
      },
    }));

    cols[0] = heroTdColumn;

    return cols;
  };

  const abilityDraftColumns = () => {
    const cols: any[] = Array.from(new Array(6), (_, index) => ({
      displayName: `${index}`,
      tooltip: strings.tooltip_abilitydraft,
      field: `abilities${index}`,
      displayFn: (row: MatchPlayer) => (
        <StyledAbilityUpgrades data-tip data-for={`au_${row.player_slot}`}>
          <div className="ability">
            {inflictorWithValue(
              undefined,
              undefined,
              undefined,
              undefined,
              row.abilities?.[index - 1],
            ) || <div className="placeholder" />}
          </div>
        </StyledAbilityUpgrades>
      ),
    }));

    cols[0] = heroTdColumn;

    return cols;
  };

  const benchmarksColumns = (match: Match) => {
    const cols: any[] = [heroTdColumn];
    if (match.players && match.players[0] && match.players[0].benchmarks) {
      Object.keys(match.players[0].benchmarks).forEach((key, i) => {
        if (match.version || !parsedBenchmarkCols.includes(key)) {
          cols.push({
            displayName:
              strings[`th_${key}` as keyof Strings] ||
              strings[`heading_${key}` as keyof Strings] ||
              strings[`tooltip_${key}` as keyof Strings],
            tooltip: strings[`tooltip_${key}` as keyof Strings],
            field: "benchmarks",
            index: i,
            displayFn: (row: MatchPlayer, column: any, field: any) => {
              if (field) {
                const bm = field[key];
                const bucket = percentile(bm.pct);
                const percent = Number(bm.pct * 100).toFixed(2);
                const value = Number((bm.raw || 0).toFixed(2));
                return (
                  <div
                    data-tip
                    data-for={`benchmarks_${row.player_slot}_${key}`}
                  >
                    <span
                      style={
                        {
                          color:
                            constants[bucket.color as keyof typeof constants],
                        } as React.CSSProperties
                      }
                    >
                      {`${percent}%`}
                    </span>
                    <small style={{ margin: "3px" }}>{value}</small>
                    <ReactTooltip
                      id={`benchmarks_${row.player_slot}_${key}`}
                      place="top"
                      effect="solid"
                    >
                      {formatTemplateToString(
                        strings.benchmarks_description,
                        value,
                        strings[`th_${key}` as keyof Strings],
                        percent,
                      )}
                      {bm.pct_bracket !== undefined && (
                        <>
                          <br />
                          {formatTemplateToString(
                            strings.benchmarks_description_bracket,
                            Number(bm.pct_bracket * 100).toFixed(2),
                          )}
                        </>
                      )}
                    </ReactTooltip>
                  </div>
                );
              }
              return null;
            },
          });
        }
      });
    }
    return cols;
  };

  // The stun counter read from the replay can go below zero (#2870). The API
  // keeps that value as it is in the replay, and the match page shows it as 0.
  const shownStuns = (stuns?: number) => Math.max(0, stuns || 0);

  const displayFantasyComponent =
    (transform: Function) => (row: MatchPlayer, col: any, field: any) => {
      const score = Number(transform(field).toFixed(2));
      const raw = Number((field || 0).toFixed(2));
      return (
        <Tooltip
          title={formatTemplateToString(
            strings.fantasy_description,
            raw,
            score,
          )}
        >
          <div>
            <span>{score}</span>
            <small style={{ margin: "3px", color: "rgb(179, 179, 179)" }}>
              {raw}
            </small>
          </div>
        </Tooltip>
      );
    };

  const fantasyComponents = [
    {
      displayName: strings.th_kills,
      field: "kills",
      tooltip: strings.tooltip_kills,
      fantasyFn: (v: number) => 0.3 * v,
      get displayFn() {
        return displayFantasyComponent(this.fantasyFn);
      },
    },
    {
      displayName: strings.th_deaths,
      field: "deaths",
      tooltip: strings.tooltip_deaths,
      fantasyFn: (v: number) => 3 - 0.3 * v,
      get displayFn() {
        return displayFantasyComponent(this.fantasyFn);
      },
    },
    {
      displayName: strings.th_last_hits,
      field: "last_hits",
      tooltip: strings.tooltip_last_hits,
      fantasyFn: (v: number) => 0.003 * v,
      get displayFn() {
        return displayFantasyComponent(this.fantasyFn);
      },
    },
    {
      displayName: strings.th_denies,
      field: "denies",
      tooltip: strings.tooltip_denies,
      fantasyFn: (v: number) => 0.003 * v,
      get displayFn() {
        return displayFantasyComponent(this.fantasyFn);
      },
    },
    {
      displayName: strings.th_gold_per_min,
      field: "gold_per_min",
      tooltip: strings.tooltip_gold_per_min,
      fantasyFn: (v: number) => 0.002 * v,
      get displayFn() {
        return displayFantasyComponent(this.fantasyFn);
      },
    },
    {
      displayName: strings.th_towers,
      field: "towers_killed",
      tooltip: strings.tooltip_tower_kills,
      fantasyFn: (v: number) => 1 * v,
      get displayFn() {
        return displayFantasyComponent(this.fantasyFn);
      },
    },
    {
      displayName: strings.th_roshan,
      field: "roshans_killed",
      tooltip: strings.farm_roshan,
      fantasyFn: (v: number) => 1 * v,
      get displayFn() {
        return displayFantasyComponent(this.fantasyFn);
      },
    },
    {
      displayName: strings.th_teamfight_participation,
      field: "teamfight_participation",
      tooltip: strings.tooltip_teamfight_participation,
      fantasyFn: (v: number) => 3 * v,
      get displayFn() {
        return displayFantasyComponent(this.fantasyFn);
      },
    },
    {
      displayName: strings.th_observers_placed,
      field: "obs_placed",
      tooltip: strings.tooltip_used_ward_observer,
      fantasyFn: (v: number) => 0.5 * v,
      get displayFn() {
        return displayFantasyComponent(this.fantasyFn);
      },
    },
    {
      displayName: strings.th_camps_stacked,
      field: "camps_stacked",
      tooltip: strings.tooltip_camps_stacked,
      fantasyFn: (v: number) => 0.5 * v,
      get displayFn() {
        return displayFantasyComponent(this.fantasyFn);
      },
    },
    {
      displayName: strings.heading_runes,
      field: "rune_pickups",
      tooltip: strings.analysis_rune_control,
      fantasyFn: (v: number) => 0.25 * v,
      get displayFn() {
        return displayFantasyComponent(this.fantasyFn);
      },
    },
    {
      displayName: strings.th_firstblood_claimed,
      field: "firstblood_claimed",
      tooltip: strings.th_firstblood_claimed,
      fantasyFn: (v: number) => 4 * v,
      get displayFn() {
        return displayFantasyComponent(this.fantasyFn);
      },
    },
    {
      displayName: strings.th_stuns,
      field: "stuns",
      tooltip: strings.tooltip_stuns,
      fantasyFn: (v: number) => 0.05 * shownStuns(v),
      get displayFn() {
        const display = displayFantasyComponent(this.fantasyFn);
        return (row: MatchPlayer, col: any, field: any) =>
          display(row, col, shownStuns(field));
      },
    },
  ];

  const fantasyColumns = (
    [
      heroTdColumn,
      {
        displayName: strings.th_fantasy_points,
        displayFn: (row: MatchPlayer) =>
          fantasyComponents
            .map((comp) => comp.fantasyFn(row[comp.field as keyof MatchPlayer]))
            .reduce((a, b) => a + b)
            .toFixed(2),
      },
    ] as any[]
  ).concat(fantasyComponents);

  const purchaseTimesColumns = (match: Match, showConsumables: boolean) => {
    const cols: any[] = [heroTdColumn];
    const bucket = 300;
    for (let i = 0; i < match.duration + bucket; i += bucket) {
      const curTime = i;
      cols.push({
        displayName: `${curTime / 60}'`,
        field: "purchase_log",
        displayFn: (row: MatchPlayer, column: any, field: any) => (
          <div>
            {field
              ? field
                  .filter(
                    (purchase: any) =>
                      purchase.time >= curTime - bucket &&
                      purchase.time < curTime,
                  )
                  .sort((p1: any, p2: any) => {
                    const item1 = items[p1.key as keyof Items];
                    const item2 = items[p2.key as keyof Items];
                    if (item1 && item2 && p1.time === p2.time) {
                      // We're only concerned with sorting by value
                      // if items are bought at the same time, time is presorted
                      return (item1.cost ?? 0) - (item2.cost ?? 0);
                    }
                    return 0;
                  })
                  .map((purchase: any) => {
                    if (
                      items[purchase.key as keyof Items] &&
                      (showConsumables ||
                        //@ts-expect-error
                        items[purchase.key as keyof Items].qual !==
                          "consumable")
                    ) {
                      return inflictorWithValue(
                        purchase.key,
                        formatSeconds(purchase.time),
                        undefined,
                        undefined,
                        undefined,
                        purchase.charges,
                      );
                    }
                    return null;
                  })
              : ""}
          </div>
        ),
      });
    }
    return cols;
  };

  const lastHitsTimesColumns = (match: Match) => {
    const cols: any[] = [heroTdColumn];
    const bucket = 300;
    for (let i = bucket; i <= match.duration; i += bucket) {
      const curTime = i;
      const minutes = curTime / 60;
      cols.push({
        displayName: `${minutes}'`,
        field: i,
        sortFn: (row: MatchPlayer) => row.lh_t && row.lh_t[minutes],
        displayFn: (row: MatchPlayer) =>
          `${row.lh_t[minutes]} (+${
            row.lh_t[minutes] - row.lh_t[minutes - bucket / 60]
          })`,
        relativeBars: true,
        sumFn: (acc: number, row: MatchPlayer) =>
          acc + (row.lh_t && row.lh_t[minutes] ? row.lh_t[minutes] : 0),
      });
    }
    return cols;
  };

  const performanceColumns = [
    heroTdColumn,
    {
      displayName: strings.th_multikill,
      tooltip: strings.tooltip_multikill,
      field: "multi_kills_max",
      sortFn: true,
      displayFn: (row: MatchPlayer, column: any, field: any) => field || "-",
      relativeBars: true,
      sumFn: true,
    },
    {
      displayName: strings.th_killstreak,
      tooltip: strings.tooltip_killstreak,
      field: "kill_streaks_max",
      sortFn: true,
      displayFn: (row: MatchPlayer, column: any, field: any) => field || "-",
      relativeBars: true,
      sumFn: true,
    },
    {
      displayName: strings.th_stuns,
      tooltip: strings.tooltip_stuns,
      field: "stuns",
      // also what the bars are scaled by, so one negative doesn't shift the rest
      sortFn: (row: MatchPlayer) => shownStuns(row.stuns),
      displayFn: (row: MatchPlayer, column: any, field: any) =>
        shownStuns(field) ? shownStuns(field).toFixed(2) : "-",
      relativeBars: true,
      sumFn: (acc: number, row: MatchPlayer) =>
        (acc || 0) + shownStuns(row.stuns),
    },
    {
      displayName: strings.th_stacked,
      tooltip: strings.tooltip_camps_stacked,
      field: "camps_stacked",
      sortFn: true,
      displayFn: (row: MatchPlayer, column: any, field: any) => field || "-",
      relativeBars: true,
      sumFn: true,
    },
    {
      displayName: strings.th_dead,
      tooltip: strings.tooltip_dead,
      field: "life_state_dead",
      sortFn: true,
      displayFn: (row: MatchPlayer, column: any, field: any) =>
        formatSeconds(field) || "-",
      relativeBars: true,
      invertBarColor: true,
      sumFn: true,
      displaySumFn: (total: number) => formatSeconds(total) || "-",
    },
    {
      displayName: strings.th_buybacks,
      tooltip: strings.tooltip_buybacks,
      field: "buybacks",
      sortFn: true,
      displayFn: (row: MatchPlayer, column: any, field: any) => field || "-",
      relativeBars: true,
      sumFn: true,
    },
    {
      displayName: strings.th_pings,
      tooltip: strings.tooltip_pings,
      field: "pings",
      sortFn: true,
      displayFn: (row: MatchPlayer, column: any, field: any) => field || "-",
      relativeBars: true,
      sumFn: true,
    },
    {
      displayName: strings.th_biggest_hit,
      tooltip: strings.tooltip_biggest_hit,
      field: "max_hero_hit",
      sortFn: true,
      displayFn: (row: MatchPlayer, col: any, field: any) => {
        if (field) {
          const hero = heroNames[field.key] || {};
          return (
            <div>
              {inflictorWithValue(
                field.inflictor,
                abbreviateNumber(field.value),
              )}
              <HeroImage id={hero.id} style={{ height: "30px" }} />
            </div>
          );
        }
        return <div />;
      },
    },
    {
      displayName: strings.th_other,
      field: "performance_others",
      sortFn: true,
      displayFn: (row: MatchPlayer, column: any, field: any) => {
        const comp = [];
        if (field) {
          if (field.tracked_deaths) {
            const tooltip = [
              `${field.tracked_deaths} ${strings.tooltip_others_tracked_deaths}`,
              `${field.track_gold} ${strings.tooltip_others_track_gold}`,
            ];
            comp.push(
              inflictorWithValue(
                "bounty_hunter_track",
                abbreviateNumber(field.tracked_deaths),
                "",
                tooltip.join("\n"),
              ),
            );
          }
          if (field.greevils_greed_gold) {
            const tooltip = `${field.greevils_greed_gold} ${strings.tooltip_others_greevils_gold}`;
            comp.push(
              inflictorWithValue(
                "alchemist_goblins_greed",
                abbreviateNumber(field.greevils_greed_gold),
                "",
                tooltip,
              ),
            );
          }
          return comp;
        }
        return "-";
      },
    },
  ];

  const roleLabels = getRoleLabels(strings);
  const laningColumns = (
    currentState: any,
    setSelectedPlayer: Function,
    rolesBySlot: ReadonlyMap<number, LaneRole>,
  ) => [
    {
      displayFn: (row: MatchPlayer) => (
        <RadioButton
          checked={currentState.selectedPlayer === row.player_slot}
          onClick={() => setSelectedPlayer(row.player_slot)}
        />
      ),
    },

    {
      key: "playerColor",
      width: 20,
      displayFn: (row: MatchPlayer) => (
        <StyledPlayerColor
          aria-hidden="true"
          color={
            playerColors[
              row.player_slot as unknown as keyof typeof playerColors
            ]
          }
        />
      ),
    },
    {
      displayName: strings.heading_is_radiant,
      tooltip: strings.heading_is_radiant,
      field: "isRadiant",
      sortFn: true,
      displayFn: (row: MatchPlayer, column: any, field: any) => (
        <span>
          {field && <IconRadiant width="24" height="24" />}
          {!field && <IconDire width="24" height="24" />}
        </span>
      ),
    },
    heroTdColumn,
    {
      displayName: strings.laning_role,
      tooltip: strings.laning_role_hint,
      field: "laning_role",
      description: "Shows Carry | Midlane | Offlane | Soft Support | Hard Support for Role value",
      sortFn: (row: MatchPlayer) => {
        // @example rolesBySlot.get(2) // "midlane"
        const role = rolesBySlot.get(row.player_slot);
        return role ? rolePositions[role] : null;
      },
      displayFn: (row: MatchPlayer) => {
        // @example rolesBySlot.get(2) // "midlane"
        const role = rolesBySlot.get(row.player_slot);
        if (!role) return strings.laning_unknown_role;
        // Shows the role icon and label for the player's laning role
        return (
          <span className={styles.laningRole}>
            <span
              aria-hidden="true"
              className={styles.laningRoleIcon}
              style={{ backgroundPosition: `${(rolePositions[role] - 1) * 25}% center` }}
            />
            {roleLabels[role]}
          </span>
        );
      },
    },
    {
      displayName: strings.th_lane,
      tooltip: strings.tooltip_lane,
      field: "lane_role",
      sortFn: true,
      displayFn: (row: StatPlayer, column: any, field: any) => (
        <div>
          {row.line_win && (
            <small className={styles.laningLaneWon} title={strings.tooltip_win_lane}>
              {strings.laning_won}
            </small>
          )}
          <span>{strings[`lane_role_${field}` as keyof Strings]}</span>
          {row.is_roaming && (
            <span style={subTextStyle}>{strings.roaming}</span>
          )}
        </div>
      ),
    },
    {
      displayName: strings.th_level_ten,
      tooltip: strings.tooltip_level_ten,
      field: "level_ten",
      sortFn: true,
      displayFn: (row: MatchPlayer, column: any, field: number | null | undefined) =>
        field ?? "-",
      relativeBars: true,
    },
    {
      displayName: strings.th_net_worth_ten,
      tooltip: strings.tooltip_net_worth_ten,
      field: "net_worth_ten",
      sortFn: true,
      displayFn: (row: MatchPlayer, column: any, field: number | null | undefined) =>
        field ?? "-",
      relativeBars: true,
      sumFn: true,
    },
    {
      displayName: strings.th_kda_ten,
      tooltip: strings.tooltip_kda_ten,
      field: "kills_ten",
      sortFn: true,
      displayFn: (row: MatchPlayer) =>
        [row.kills_ten, row.deaths_ten, row.assists_ten]
          .map((value) => value ?? "-")
          .join("/"),
    },
    {
      displayName: strings.th_lane_efficiency,
      tooltip: strings.tooltip_lane_efficiency,
      field: "lane_efficiency",
      sortFn: true,
      displayFn: (row: MatchPlayer, column: any, field: any) =>
        field ? `${(field * 100).toFixed(2)}%` : "-",
      relativeBars: true,
      sumFn: true,
    },
    {
      displayName: strings.th_lhten,
      tooltip: strings.tooltip_lhten,
      field: "lh_ten",
      sortFn: true,
      displayFn: (row: MatchPlayer, column: any, field: any) => field || "-",
      relativeBars: true,
      sumFn: true,
    },
    {
      displayName: strings.th_dnten,
      tooltip: strings.tooltip_dnten,
      field: "dn_ten",
      sortFn: true,
      displayFn: (row: MatchPlayer, column: any, field: any) => field || "-",
      relativeBars: true,
      sumFn: true,
    },
    {
      displayName: strings.cs_over_time,
      tooltip: strings.tooltip_cs_over_time,
      field: "cs_t",
      sparkline: true,
      strings,
      width: 200,
    },
  ];

  const unitKillsColumns = [
    heroTdColumn,
    {
      displayName: strings.th_heroes,
      tooltip: strings.farm_heroes,
      field: "hero_kills",
      sortFn: true,
      displayFn: (row: MatchPlayer, column: any, field: any) => field || "-",
      relativeBars: true,
      sumFn: true,
    },
    {
      displayName: strings.th_creeps,
      tooltip: strings.farm_creeps,
      field: "lane_kills",
      sortFn: true,
      displayFn: (row: MatchPlayer, column: any, field: any) => field || "-",
      relativeBars: true,
      sumFn: true,
    },
    {
      displayName: strings.th_neutrals,
      tooltip: strings.farm_neutrals,
      field: "neutral_kills",
      sortFn: true,
      displayFn: (row: MatchPlayer, column: any, field: any) => field || "-",
      relativeBars: true,
      sumFn: true,
    },
    {
      displayName: strings.th_ancients,
      tooltip: strings.farm_ancients,
      field: "ancient_kills",
      sortFn: true,
      displayFn: (row: MatchPlayer, column: any, field: any) => field || "-",
      relativeBars: true,
      sumFn: true,
    },
    {
      displayName: strings.th_towers,
      tooltip: strings.farm_towers,
      field: "tower_kills",
      sortFn: true,
      displayFn: (row: MatchPlayer, column: any, field: any) => field || "-",
      relativeBars: true,
      sumFn: true,
    },
    {
      displayName: strings.th_couriers,
      tooltip: strings.farm_couriers,
      field: "courier_kills",
      sortFn: true,
      displayFn: (row: MatchPlayer, column: any, field: any) => field || "-",
      relativeBars: true,
      sumFn: true,
    },
    {
      displayName: strings.th_roshan,
      tooltip: strings.farm_roshan,
      field: "roshan_kills",
      sortFn: true,
      displayFn: (row: MatchPlayer, column: any, field: any) => field || "-",
      relativeBars: true,
      sumFn: true,
    },
    {
      displayName: strings.th_observers_placed,
      tooltip: strings.farm_observers,
      field: "observer_kills",
      sortFn: true,
      displayFn: (row: MatchPlayer, column: any, field: any) => field || "-",
      relativeBars: true,
      sumFn: true,
    },
    {
      displayName: strings.th_necronomicon,
      tooltip: strings.farm_necronomicon,
      field: "necronomicon_kills",
      sortFn: true,
      displayFn: (row: MatchPlayer, column: any, field: any) => field || "-",
      relativeBars: true,
      sumFn: true,
    },
    {
      displayName: strings.th_other,
      field: "specific",
      // TODO make this work for non-english (current names are hardcoded in dotaconstants)
      displayFn: (row: MatchPlayer, column: any, field: any) => (
        <div>
          {Object.keys(field || {}).map((unit) => (
            <div key={unit}>{`${field[unit]} ${unit}`}</div>
          ))}
        </div>
      ),
      sumFn: (acc: any, row: MatchPlayer) => {
        const result = acc != null ? acc : {};

        Object.keys(row.specific || {}).forEach((unit) => {
          result[unit] = (result[unit] ? result[unit] : 0) + row.specific[unit];
        });

        return result;
      },
      displaySumFn: (totals: any) => (
        <div>
          {Object.keys(totals || {}).map((unit) => (
            <div key={unit}>{`${totals[unit]} ${unit}`}</div>
          ))}
        </div>
      ),
    },
  ];

  const actionsColumns = (
    [
      heroTdColumn,
      {
        displayName: strings.th_actions_per_min,
        tooltip: strings.tooltip_actions_per_min,
        field: "actions_per_min",
        sortFn: true,
        relativeBars: true,
      },
    ] as any[]
  ).concat(
    Object.keys(orderTypes)
      .filter(
        (orderType) =>
          `th_${orderTypes[orderType as keyof typeof orderTypes]}` in strings,
      )
      .map((orderType) => ({
        displayName:
          strings[
            `th_${orderTypes[orderType as keyof typeof orderTypes]}` as keyof Strings
          ],
        tooltip:
          strings[
            `tooltip_${orderTypes[orderType as keyof typeof orderTypes]}` as keyof Strings
          ],
        field: orderType,
        sortFn: (row: MatchPlayer) =>
          row.actions ? row.actions[orderType] : 0,
        displayFn: (row: MatchPlayer, column: any, value: any) => value || "-",
        relativeBars: true,
      })),
  );

  const runesColumns = ([heroTdColumn] as any[]).concat(
    Object.keys(strings)
      .filter((str) => str.indexOf("rune_") === 0)
      .map((str) => str.split("_")[1])
      .map((runeType) => ({
        displayName: (
          <StyledRunes data-tip data-for={`rune_${runeType}`}>
            <Tooltip title={strings[`rune_${runeType}` as keyof Strings]}>
              <img
                src={`/assets/images/dota2/runes/${runeType}.png`}
                alt={strings[`rune_${runeType}` as keyof Strings]}
              />
            </Tooltip>
          </StyledRunes>
        ),
        field: `rune_${runeType}`,
        displayFn: (row: MatchPlayer, col: any, value: any) => value || "-",
        sortFn: (row: MatchPlayer) => row.runes && row.runes[runeType],
        relativeBars: true,
      })),
  );

  const cosmeticsRarity: Record<string, string> = {
    common: "#B0C3D9",
    uncommon: "#5E98D9",
    rare: "#4B69FF",
    mythical: "#8847FF",
    legendary: "#D32CE6",
    immortal: "#E4AE33",
    arcana: "#ADE55C",
    ancient: "#EB4B4B",
  };
  const cosmeticsColumns = [
    heroTdColumn,
    {
      displayName: strings.th_cosmetics,
      field: "cosmetics",
      displayFn: (row: MatchPlayer, column: any, field: any[]) =>
        field.map((cosmetic) => (
          <StyledCosmetic
            key={cosmetic.item_id}
            data-tip
            data-for={`cosmetic_${cosmetic.item_id}`}
          >
            <a
              href={`http://steamcommunity.com/market/listings/570/${cosmetic.name}`}
              target="_blank"
              rel="noopener noreferrer"
            >
              <img
                src={`${config.VITE_IMAGE_CDN}/apps/570/${cosmetic.image_path}`}
                alt={cosmetic.name}
                style={{
                  borderBottom: `2px solid ${
                    cosmetic.item_rarity
                      ? cosmeticsRarity[cosmetic.item_rarity]
                      : constants.colorMuted
                  }`,
                }}
              />
              <OpenInNewIcon />
            </a>
            <ReactTooltip id={`cosmetic_${cosmetic.item_id}`} effect="solid">
              <span
                style={{
                  color:
                    cosmetic.item_rarity &&
                    cosmeticsRarity[cosmetic.item_rarity],
                }}
              >
                {cosmetic.name}
                <span>{cosmetic.item_rarity}</span>
              </span>
            </ReactTooltip>
          </StyledCosmetic>
        )),
    },
  ];

  const goldReasonsColumns = ([heroTdColumn] as any[]).concat(
    Object.keys(strings)
      .filter((str) => str.indexOf("gold_reasons_") === 0)
      .map((gr) => ({
        displayName: strings[gr as keyof Strings],
        field: gr,
        sortFn: (row: MatchPlayer) =>
          row.gold_reasons
            ? row.gold_reasons[gr.substring("gold_reasons_".length)]
            : 0,
        displayFn: (row: MatchPlayer, column: any, value: any) => value || "-",
        relativeBars: true,
        sumFn: (acc: number, row: MatchPlayer) =>
          acc +
          (row.gold_reasons
            ? row.gold_reasons[gr.substring("gold_reasons_".length)] || 0
            : 0),
      })),
  );

  const xpReasonsColumns = ([heroTdColumn] as any[]).concat(
    Object.keys(strings)
      .filter((str) => str.indexOf("xp_reasons_") === 0)
      .map((xpr) => ({
        displayName: strings[xpr as keyof Strings],
        field: xpr,
        sortFn: (row: MatchPlayer) =>
          row.xp_reasons
            ? row.xp_reasons[xpr.substring("xp_reasons_".length)]
            : 0,
        displayFn: (row: MatchPlayer, column: any, value: any) => value || "-",
        relativeBars: true,
        sumFn: (acc: number, row: MatchPlayer) =>
          acc +
          (row.xp_reasons
            ? row.xp_reasons[xpr.substring("xp_reasons_".length)] || 0
            : 0),
      })),
  );

  const objectiveDamageColumns = ([heroTdColumn] as any[]).concat(
    Object.keys(strings)
      .filter((str) => str.indexOf("objective_") === 0)
      .map((obj) => ({
        displayName: strings[obj as keyof Strings],
        field: obj,
        tooltip: strings[`tooltip_${obj}` as keyof Strings],
        sortFn: (row: MatchPlayer) =>
          row.objective_damage &&
          row.objective_damage[obj.substring("objective_".length)],
        displayFn: (row: MatchPlayer, col: any, value: any) => value || "-",
        relativeBars: true,
      })),
  );

  const deathIcon = (key: string) => {
    const killer = heroNames[key];
    if (killer) {
      return <HeroImage id={killer.id} isIcon />;
    }
    if (
      key &&
      (key.includes("tower") || key.includes("rax") || key.includes("fort"))
    ) {
      return <img src={lightning} alt="" />;
    }
    return <img src={sword} alt="" />;
  };

  const deathsColumns = [
    heroTdColumn,
    {
      displayName: strings.th_deaths,
      field: "deaths_log",
      sortFn: (row: MatchPlayer) => (row.deaths_log || []).length,
      displayFn: (row: MatchPlayer, col: any, value: any) => value || "-",
      relativeBars: true,
      invertBarColor: true,
      sumFn: (acc: number, row: MatchPlayer) =>
        (acc || 0) + (row.deaths_log || []).length,
    },
    {
      displayName: strings.th_gold_lost,
      field: "deaths_log",
      sortFn: (row: MatchPlayer) =>
        (row.deaths_log || []).reduce((s, d) => s + (d.gold_lost || 0), 0),
      displayFn: (row: MatchPlayer, col: any, value: any) =>
        value ? abbreviateNumber(value) : "-",
      relativeBars: true,
      invertBarColor: true,
      sumFn: (acc: number, row: MatchPlayer) =>
        (acc || 0) +
        (row.deaths_log || []).reduce((s, d) => s + (d.gold_lost || 0), 0),
    },
    {
      displayName: strings.th_gold_fed,
      field: "deaths_log",
      sortFn: (row: MatchPlayer) =>
        (row.deaths_log || []).reduce((s, d) => s + (d.gold_fed || 0), 0),
      displayFn: (row: MatchPlayer, col: any, value: any) =>
        value ? abbreviateNumber(value) : "-",
      relativeBars: true,
      invertBarColor: true,
      sumFn: (acc: number, row: MatchPlayer) =>
        (acc || 0) +
        (row.deaths_log || []).reduce((s, d) => s + (d.gold_fed || 0), 0),
    },
    {
      displayName: strings.th_time_dead,
      field: "deaths_log",
      sortFn: (row: MatchPlayer) =>
        (row.deaths_log || []).reduce((s, d) => s + (d.time_dead || 0), 0),
      displayFn: (row: MatchPlayer, col: any, value: any) =>
        value ? formatSeconds(value) : "-",
      relativeBars: true,
      invertBarColor: true,
      sumFn: (acc: number, row: MatchPlayer) =>
        (acc || 0) +
        (row.deaths_log || []).reduce((s, d) => s + (d.time_dead || 0), 0),
      displaySumFn: (total: number) => formatSeconds(total || 0),
    },
    {
      displayName: strings.th_killed_by,
      field: "deaths_log",
      displayFn: (row: MatchPlayer, col: any, field: any) => {
        if (!field || !field.length) {
          return "-";
        }
        return (
          <StyledDeathsSummary>
            {field.map((death: any, i: number) => {
              const killer = heroNames[death.key];
              const killerName = killer
                ? killer.localized_name
                : (death.key || "")
                    .replace(/^npc_dota_(goodguys_|badguys_)?/, "")
                    .replace(/_/g, " ");
              const tooltip = [
                formatTemplateToString(strings.tooltip_death_killed_by, {
                  killer: killerName,
                  time: formatSeconds(death.time),
                }),
                death.gold_lost
                  ? formatTemplateToString(strings.tooltip_death_gold_lost, {
                      gold: death.gold_lost,
                    })
                  : null,
                // A shared entry can be 0 because the other death in that
                // second took the whole payout, so it is shown either way.
                death.gold_fed_shared
                  ? formatTemplateToString(
                      strings.tooltip_death_gold_fed_shared,
                      {
                        gold: death.gold_fed || 0,
                      },
                    )
                  : death.gold_fed
                    ? formatTemplateToString(strings.tooltip_death_gold_fed, {
                        gold: death.gold_fed,
                      })
                    : null,
                death.time_dead != null
                  ? formatTemplateToString(strings.tooltip_death_time_dead, {
                      time: formatSeconds(death.time_dead),
                    })
                  : null,
              ]
                .filter(Boolean)
                .join(" · ");
              return (
                <Tooltip title={tooltip} key={i}>
                  <div className="death">
                    {deathIcon(death.key)}
                    <span>{formatSeconds(death.time)}</span>
                  </div>
                </Tooltip>
              );
            })}
          </StyledDeathsSummary>
        );
      },
    },
  ];

  const inflictorsColumns = [
    heroTdColumn,
    {
      displayName: strings.th_damage_dealt,
      field: "damage_targets",
      width: "1px",
      displayFn: (row: MatchPlayer, column: any, field: any) => {
        if (field) {
          return <TargetsBreakdown field={field} />;
        }
        if (row.damage_inflictor) {
          // backwards compatibility 2018-03-17
          return Object.keys(row.damage_inflictor)
            .sort((a, b) => row.damage_inflictor[b] - row.damage_inflictor[a])
            .map((inflictor) =>
              inflictorWithValue(
                inflictor,
                abbreviateNumber(row.damage_inflictor[inflictor]),
              ),
            );
        }
        return null;
      },
    },
    {
      displayName: strings.th_damage_received,
      field: "damage_inflictor_received",
      displayFn: (row: MatchPlayer, column: any, field: any) => (
        <div style={{ display: "flex", flexWrap: "wrap" }}>
          {field
            ? Object.keys(field)
                .sort((a, b) => field[b] - field[a])
                .map((inflictor) =>
                  inflictorWithValue(
                    inflictor,
                    abbreviateNumber(field[inflictor]),
                  ),
                )
            : ""}
        </div>
      ),
    },
  ];

  const castsColumns = [
    heroTdColumn,
    {
      displayName: strings.th_abilities,
      tooltip: strings.tooltip_casts,
      field: "ability_targets",
      displayFn: (row: MatchPlayer, column: any, field: any) => {
        if (field) {
          return (
            <TargetsBreakdown field={field} abilityUses={row.ability_uses} />
          );
        }
        // backwards compatibility 2018-03-17
        return Object.keys(row.ability_uses)
          .sort((a, b) => row.ability_uses[b] - row.ability_uses[a])
          .map((inflictor) =>
            inflictorWithValue(
              inflictor,
              abbreviateNumber(row.ability_uses[inflictor]),
            ),
          );
      },
    },
    {
      displayName: strings.th_items,
      tooltip: strings.tooltip_casts,
      field: "item_uses",
      displayFn: (row: MatchPlayer, column: any, field: any) => (
        <div style={{ display: "flex", flexWrap: "wrap" }}>
          {field
            ? Object.keys(field)
                .sort((a, b) => field[b] - field[a])
                .map((inflictor) =>
                  inflictorWithValue(
                    inflictor,
                    abbreviateNumber(field[inflictor]),
                  ),
                )
            : ""}
        </div>
      ),
    },
    {
      displayName: strings.th_hits,
      tooltip: strings.tooltip_hits,
      field: "hero_hits",
      displayFn: (row: MatchPlayer, column: any, field: any) => (
        <div style={{ display: "flex", flexWrap: "wrap" }}>
          {field
            ? Object.keys(field)
                .sort((a, b) => field[b] - field[a])
                .map((inflictor) =>
                  inflictorWithValue(
                    inflictor,
                    abbreviateNumber(field[inflictor]),
                  ),
                )
            : ""}
        </div>
      ),
    },
  ];

  const analysisColumns = [
    heroTdColumn,
    {
      displayName: strings.th_analysis,
      field: "analysis",
      displayFn: (row: MatchPlayer, column: any, field: any) =>
        Object.keys(field || {}).map((key) => {
          const val = field[key];
          val.display = `${val.name}: ${Number(
            val.value ? val.value.toFixed(2) : "",
          )} / ${Number(val.top.toFixed(2))}`;
          val.pct = val.score(val.value) / val.score(val.top);
          if (val.valid) {
            const percent = field[key].pct;
            const bucket = percentile(percent);
            return (
              <div>
                <span
                  style={
                    {
                      color: constants[bucket.color as keyof typeof constants],
                      margin: "10px",
                      fontSize: "18px",
                    } as React.CSSProperties
                  }
                >
                  {bucket.grade}
                </span>
                <span>{field[key].display}</span>
                <StyledUnusedItem>
                  {key === "unused_item" &&
                    field[key].metadata.map((item: any) =>
                      inflictorWithValue(item),
                    )}
                </StyledUnusedItem>
              </div>
            );
          }
          return null;
        }),
    },
  ];

  const playerDeaths = (row: MatchPlayer, column: any, field: any) => {
    const deaths = [];
    for (let i = 0; i < field; i += 1) {
      deaths.push(
        <img
          src="/assets/images/player_death.png"
          alt="Player death icon, a skull with a glowing red outline"
        />,
      );
    }
    return field > 0 && <StyledPlayersDeath>{deaths}</StyledPlayersDeath>;
  };

  const inflictorRow = (row: MatchPlayer, column: any, field: any) =>
    field ? (
      <div style={{ maxWidth: "100px" }}>
        {Object.keys(field).map((inflictor) =>
          inflictorWithValue(inflictor, field[inflictor]),
        )}
      </div>
    ) : (
      ""
    );

  const teamfightColumns = [
    heroTdColumn,
    {
      displayName: strings.th_death,
      field: "deaths",
      sortFn: true,
      displayFn: playerDeaths,
    },
    {
      displayName: strings.th_damage,
      field: "damage",
      sortFn: true,
      relativeBars: true,
    },
    {
      displayName: strings.th_healing,
      field: "healing",
      sortFn: true,
      relativeBars: true,
    },
    {
      displayName: strings.th_gold,
      field: "gold_delta",
      sortFn: true,
      relativeBars: true,
    },
    {
      displayName: strings.th_xp,
      field: "xp_delta",
      sortFn: true,
      relativeBars: true,
    },
    {
      displayName: strings.th_abilities,
      field: "ability_uses",
      displayFn: inflictorRow,
    },
    {
      displayName: strings.th_items,
      field: "item_uses",
      displayFn: inflictorRow,
    },
  ];

  const computeAverage = (row: MatchPlayer, type: "obs" | "sen") => {
    // const wardType = type === 'obs' ? 'ward_observer' : 'ward_sentry';
    // const maxDuration = items[wardType].attrib.find(x => x.key === 'lifetime').value;
    // 7.31 broke attrib values, so hardcode them here
    const maxDuration = type === "obs" ? 360 : 420;
    const totalDuration: number[] = [];
    row[`${type}_log` as keyof MatchPlayer].forEach((ward: any) => {
      const findTime =
        row[`${type}_left_log` as keyof MatchPlayer] &&
        row[`${type}_left_log` as keyof MatchPlayer].find(
          (x: any) => x.ehandle === ward.ehandle,
        );
      const leftTime = (findTime && findTime.time) || false;
      if (leftTime !== false) {
        // exclude wards that did not expire before game ended from average time
        const duration = Math.min(
          Math.max(leftTime - ward.time, 0),
          maxDuration,
        );
        totalDuration.push(duration);
      }
    });

    const total = totalDuration.reduce((a, b) => a + b, 0);
    const avg = total / totalDuration.length;

    return avg;
  };

  const obsAvgColumn = {
    center: true,
    displayName: (
      <div style={{ display: "inline-flex", verticalAlign: "middle" }}>
        <img
          height="15"
          src={`${config.VITE_IMAGE_CDN}/apps/dota2/images/dota_react/items/ward_observer.png`}
          alt="Observer ward"
        />
        &nbsp;{strings.th_duration_shorthand}
      </div>
    ),
    field: "obs_avg_life",
    tooltip: strings.tooltip_duration_observer,
    sortFn: (row: MatchPlayer) => computeAverage(row, "obs"),
    displayFn: (row: MatchPlayer) =>
      formatSeconds(computeAverage(row, "obs")) || "-",
    relativeBars: true,
  };

  const senAvgColumn = {
    center: true,
    displayName: (
      <div style={{ display: "inline-flex", verticalAlign: "middle" }}>
        <img
          height="15"
          src={`${config.VITE_IMAGE_CDN}/apps/dota2/images/dota_react/items/ward_sentry.png`}
          alt="Sentry ward"
        />
        &nbsp;{strings.th_duration_shorthand}
      </div>
    ),
    field: "sen_avg_life",
    tooltip: strings.tooltip_duration_sentry,
    sortFn: (row: MatchPlayer) => computeAverage(row, "sen"),
    displayFn: (row: MatchPlayer) =>
      formatSeconds(computeAverage(row, "sen")) || "-",
    relativeBars: true,
  };

  const purchaseObserverColumn = {
    center: true,
    displayName: (
      <div style={{ display: "inline-flex", verticalAlign: "middle" }}>
        <img
          height="15"
          src={`${config.VITE_IMAGE_CDN}/apps/dota2/images/dota_react/items/ward_observer.png`}
          alt="Observer ward"
        />
        &nbsp;{strings.th_purchase_shorthand}
      </div>
    ),
    tooltip: strings.tooltip_purchase_ward_observer,
    field: "purchase_ward_observer",
    sortFn: true,
    displayFn: (row: MatchPlayer, column: any, field: any) => field || "-",
    relativeBars: true,
  };

  const purchaseSentryColumn = {
    center: true,
    displayName: (
      <div style={{ display: "inline-flex", verticalAlign: "middle" }}>
        <img
          height="15"
          src={`${config.VITE_IMAGE_CDN}/apps/dota2/images/dota_react/items/ward_sentry.png`}
          alt="Sentry ward"
        />
        &nbsp;{strings.th_purchase_shorthand}
      </div>
    ),
    tooltip: strings.tooltip_purchase_ward_sentry,
    field: "purchase_ward_sentry",
    sortFn: true,
    displayFn: (row: MatchPlayer, column: any, field: any) => field || "-",
    relativeBars: true,
  };

  const purchaseDustColumn = {
    center: true,
    displayName: (
      <div style={{ display: "inline-flex", verticalAlign: "middle" }}>
        <img
          height="15"
          src={`${config.VITE_IMAGE_CDN}/apps/dota2/images/dota_react/items/dust.png`}
          alt="Dust of Appearance"
        />
        &nbsp;{strings.th_purchase_shorthand}
      </div>
    ),
    tooltip: strings.tooltip_purchase_dust,
    field: "purchase_dust",
    sortFn: true,
    displayFn: (row: MatchPlayer, column: any, field: any) => field || "-",
    relativeBars: true,
  };

  const purchaseSmokeColumn = {
    center: true,
    displayName: (
      <div style={{ display: "inline-flex", verticalAlign: "middle" }}>
        <img
          height="15"
          src={`${config.VITE_IMAGE_CDN}/apps/dota2/images/dota_react/items/smoke_of_deceit.png`}
          alt="Smoke of Deceit"
        />
        &nbsp;{strings.th_purchase_shorthand}
      </div>
    ),
    tooltip: strings.tooltip_purchase_smoke_of_deceit,
    field: "purchase_smoke_of_deceit",
    sortFn: true,
    displayFn: (row: MatchPlayer, column: any, field: any) => field || "-",
    relativeBars: true,
  };

  const purchaseGemColumn = {
    center: true,
    displayName: (
      <div style={{ display: "inline-flex", verticalAlign: "middle" }}>
        <img
          height="15"
          src={`${config.VITE_IMAGE_CDN}/apps/dota2/images/dota_react/items/gem.png`}
          alt="Gem of Truesight"
        />
        &nbsp;{strings.th_purchase_shorthand}
      </div>
    ),
    tooltip: strings.tooltip_purchase_gem,
    field: "purchase_gem",
    sortFn: true,
    displayFn: (row: MatchPlayer, column: any, field: any) => field || "-",
    relativeBars: true,
  };

  const visionColumns = (visionStrings: Strings) => [
    heroTdColumn,
    purchaseObserverColumn,
    {
      center: true,
      displayName: (
        <div style={{ display: "inline-flex", verticalAlign: "middle" }}>
          <img
            height="15"
            src={`${config.VITE_IMAGE_CDN}/apps/dota2/images/dota_react/items/ward_observer.png`}
            alt="Observer ward"
          />
          &nbsp;{visionStrings.th_use_shorthand}
        </div>
      ),
      tooltip: visionStrings.tooltip_used_ward_observer,
      field: "uses_ward_observer",
      sortFn: (row: MatchPlayer) => row.obs_log && row.obs_log.length,
      displayFn: (row: MatchPlayer, column: any, value: any) => value || "-",
      relativeBars: true,
    },
    obsAvgColumn,
    purchaseSentryColumn,
    {
      center: true,
      displayName: (
        <div style={{ display: "inline-flex", verticalAlign: "middle" }}>
          <img
            height="15"
            src={`${config.VITE_IMAGE_CDN}/apps/dota2/images/dota_react/items/ward_sentry.png`}
            alt="Sentry ward"
          />
          &nbsp;{visionStrings.th_use_shorthand}
        </div>
      ),
      tooltip: visionStrings.tooltip_used_ward_sentry,
      field: "uses_ward_sentry",
      sortFn: (row: MatchPlayer) => row.sen_log && row.sen_log.length,
      displayFn: (row: MatchPlayer, column: any, value: any) => value || "-",
      relativeBars: true,
    },
    senAvgColumn,
    purchaseDustColumn,
    {
      center: true,
      displayName: (
        <div style={{ display: "inline-flex", verticalAlign: "middle" }}>
          <img
            height="15"
            src={`${config.VITE_IMAGE_CDN}/apps/dota2/images/dota_react/items/dust.png`}
            alt="Dust of Appearance"
          />
          &nbsp;{visionStrings.th_use_shorthand}
        </div>
      ),
      tooltip: visionStrings.tooltip_used_dust,
      field: "uses_dust",
      sortFn: (row: MatchPlayer) => row.item_uses && row.item_uses.dust,
      displayFn: (row: MatchPlayer, column: any, value: any) => value || "-",
      relativeBars: true,
    },
    purchaseSmokeColumn,
    {
      center: true,
      displayName: (
        <div style={{ display: "inline-flex", verticalAlign: "middle" }}>
          <img
            height="15"
            src={`${config.VITE_IMAGE_CDN}/apps/dota2/images/dota_react/items/smoke_of_deceit.png`}
            alt="Smoke of Deceit"
          />
          &nbsp;{visionStrings.th_use_shorthand}
        </div>
      ),
      tooltip: visionStrings.tooltip_used_smoke_of_deceit,
      field: "uses_smoke",
      sortFn: (row: MatchPlayer) =>
        row.item_uses && row.item_uses.smoke_of_deceit,
      displayFn: (row: MatchPlayer, column: any, value: any) => value || "-",
      relativeBars: true,
    },
    purchaseGemColumn,
  ];

  return {
    abilityColumns,
    abilityDraftColumns,
    actionsColumns,
    analysisColumns,
    benchmarksColumns,
    castsColumns,
    cosmeticsColumns,
    deathsColumns,
    fantasyColumns,
    goldReasonsColumns,
    heroTd,
    heroTdColumn,
    itemsTd,
    inflictorsColumns,
    laningColumns,
    lastHitsTimesColumns,
    objectiveDamageColumns,
    overviewColumns,
    performanceColumns,
    purchaseTimesColumns,
    runesColumns,
    teamfightColumns,
    unitKillsColumns,
    visionColumns,
    xpReasonsColumns,
  };
};
