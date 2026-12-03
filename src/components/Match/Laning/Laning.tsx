import React from "react";
import LaningExperimental from "./LaningExperimental";
import LaningOriginal from "./LaningOriginal";
import { LaningPage } from "./StyledLaning";

const Laning = ({ match }: { match: Match }) => {
  return (
    <LaningPage>
      <LaningOriginal match={match} />
      <LaningExperimental match={match} />
    </LaningPage>
  );
};

export default Laning;
