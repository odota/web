import React from "react";
import Helmet from "react-helmet";
import Table from "../Table/Table";
import Heading from "../Heading/Heading";
import Warning from "../Alerts/Warning";

const predictionArray = [
  {
    title: "Hero most picked",
    prediction: "Tiny",
  },
  {
    title: "Hero most banned",
    prediction: "Faceless Void",
  },
  {
    title: "Hero with the highest winrate",
    prediction: "Sniper",
  },
  {
    title: "Hero with the highest kill avg",
    prediction: "Sniper",
  },
  {
    title: "Hero with the highest assist avg",
    prediction: "Venomancer",
  },
  {
    title: "Hero with the lowest death avg",
    prediction: "Lycan",
  },
  {
    title: "Hero with the highest last hits avg",
    prediction: "Terrorblade",
  },
  {
    title: "Hero with the highest XPM avg",
    prediction: "Phantom Assassin",
  },
  {
    title: "Hero with the most kills",
    prediction: "Phantom Assassin",
  },
  {
    title: "Hero with the most last hits",
    prediction: "Naga Siren",
  },
  {
    title: "Team that wins",
    link: "/teams",
    prediction: "PSG.LGD",
    notes: "Based on team Elo rankings",
  },
  {
    title: "Team with the most kills in a game",
    prediction: "Soniqs",
  },
  {
    title: "Team with the highest kill avg",
    prediction: "Soniqs",
  },
  {
    title: "Team with the fewest deaths in a game",
    prediction: "Soniqs",
  },
  {
    title: "Team with the most assists in a game",
    prediction: "Royal Never Give Up",
  },
  {
    title: "Team winning the longest game",
    prediction: "Team Spirit",
  },
  {
    title: "Team winning the shortest game",
    prediction: "Thunder Awaken",
  },
  {
    title: "Team with highest game length avg",
    prediction: "Team Spirit",
  },
  {
    title: "Team with most distinct heroes",
    prediction: "Hokori",
  },
  {
    title: "Team with fewest distinct heroes",
    prediction: "Soniqs",
  },
  {
    title: "Player with the highest kill avg",
    prediction: "Somnus",
  },
  {
    title: "Player with the most kills in a game",
    prediction: "Pakazs",
  },
  {
    title: "Player with the lowest death avg",
    prediction: "Somnus",
  },
  {
    title: "Player with the highest assist avg",
    prediction: "skem",
  },
  {
    title: "Player with the most assists in a game",
    prediction: "皮球",
  },
  {
    title: "Player with the highest last hits avg",
    prediction: "YATOROGOD",
  },
  {
    title: "Player with the most last hits in a game",
    prediction: "萧瑟",
  },
  {
    title: "Player with the most GPM in a game",
    prediction: "Raven",
  },
  {
    title: "Player with the highest GPM avg",
    prediction: "Raven",
  },
  {
    title: "Player with the most distinct heroes",
    prediction: "Lumière",
  },
  {
    title: "Tournament number of games in Main Event",
    prediction: "51",
    notes: "4 Bo1, 17 Bo3, 1 Bo5. (4) + (2.5 * 17) + (4) = 50.5 Main Event",
  },
  {
    title: "Tournament heroes picked",
    prediction: "111",
  },
  {
    title: "Tournament heroes banned",
    prediction: "106",
  },
  {
    title: "Tournament most kills in a game",
    prediction: "76",
  },
  {
    title: "Tournament longest game",
    prediction: "69:29",
  },
  {
    title: "Tournament shortest game",
    prediction: "18:17",
  },
  {
    title: "Tournament most kills by a hero in a game",
    prediction: "28",
  },
  {
    title: "Tournament most deaths by a hero in a game",
    prediction: "19",
  },
  {
    title: "Tournament most assists by a hero in a game",
    prediction: "34",
  },
  {
    title: "Tournament highest GPM by a hero in a game",
    prediction: "1076",
  },
];

const predColumns = [
  { displayName: "Title", field: "title" },
  { displayName: "Prediction", field: "prediction" },
  {
    displayName: "Link",
    field: "link",
    displayFn: (row: any, col: any, field: any) =>
      field ? <a href={field}>View</a> : null,
  },
  {
    displayName: "Notes",
    field: "notes",
    displayFn: (row: any, col: any, field: any) => <pre>{field}</pre>,
  },
];

const Predictions = () => (
  <div>
    <Helmet title="TI Predictions" />
    <Heading
      title="TI Predictions"
      subtitle="Based on the last 60 days of games of the participating teams"
    />
    <Warning className="">
      These predictions assume future play will be similar to past play, which
      is not guaranteed!
    </Warning>
    <br />
    <Table data={predictionArray} columns={predColumns} />
  </div>
);

export default Predictions;
