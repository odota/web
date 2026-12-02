import React, { useState } from "react";
import { ToggleButton } from "@mui/material";
import LaningExperimental from "./LaningExperimental";
import LaningOriginal from "./LaningOriginal";
import { ComparisonToggles } from "./RoleComparison";
import { LaningPage } from "./StyledLaning";
import styles from "./StyledLaning.module.css";

type LaningMode = "laning" | "experimental";

const Laning = ({ match }: { match: Match }) => {
  const [mode, setMode] = useState<LaningMode>("laning");

  return (
    <LaningPage>
      <ComparisonToggles
        className={styles.versionToggle}
        aria-label="Laning version"
        exclusive
        value={mode}
        onChange={(_event, nextMode: LaningMode | null) => {
          if (nextMode !== null) setMode(nextMode);
        }}
      >
        <ToggleButton value="laning">Laning</ToggleButton>
        <ToggleButton value="experimental">Experimental</ToggleButton>
      </ComparisonToggles>
      {mode === "experimental" ? (
        <LaningExperimental match={match} />
      ) : (
        <LaningOriginal match={match} />
      )}
    </LaningPage>
  );
};

export default Laning;
