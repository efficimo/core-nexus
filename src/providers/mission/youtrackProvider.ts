import type { Epic } from "@core-nexus/types/mission";
import type { MissionProvider } from "./types";

// Stub — will be connected via YouTrack OAuth
export const youtrackProvider: MissionProvider = {
  id: "youtrack",
  label: "YouTrack",
  async fetchEpics(): Promise<Epic[]> {
    throw new Error(
      "YouTrack provider: OAuth not configured. Plug in the OAuth connector to enable this provider.",
    );
  },
};
