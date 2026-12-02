import React, { useState } from "react";
import { ToggleButton } from "@mui/material";
import { localStorageKeys } from "../../../utility";
import LaningExperimental from "./LaningExperimental";
import LaningOriginal from "./LaningOriginal";
import { ComparisonToggles } from "./RoleComparison";
import { LaningPage } from "./StyledLaning";
import styles from "./StyledLaning.module.css";

type LaningMode = "laning" | "experimental";

const localStorageKey = "opendota.laning.mode";

const Laning = ({ match }: { match: Match }) => {
  const [mode, setMode] = useState<LaningMode>(() => {
    // Reading local storage can throw if the browser blocks access.
    try {
      const savedMode = window.localStorage.getItem(localStorageKey);
      return savedMode === "experimental" ? savedMode : "laning";
    } catch {
      return "laning";
    }
  });

  /**
   * Updates the selected Laning mode and saves it to local storage when available.
   * @param _event The mouse event passed by the toggle group.
   * @param nextMode The selected mode, or null when clicking the active button. Null leaves the selection unchanged.
   */
  const handleModeChange = (
    _event: React.MouseEvent<HTMLElement>,
    nextMode: LaningMode | null,
  ) => {
    if (nextMode === null) return;
    setMode(nextMode);
    try {
      window.localStorage.setItem(localStorageKey, nextMode);
    } catch {
      // Keep the toggle usable when browser storage is unavailable.
    }
  };

  return (
    <LaningPage>
      <ComparisonToggles
        className={styles.versionToggle}
        aria-label="Laning version"
        exclusive
        value={mode}
        onChange={handleModeChange}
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
