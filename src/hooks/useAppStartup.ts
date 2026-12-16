import { useEffect, useRef } from "react";

import { audioEngine } from "../audio/AudioEngine";
import { libraryActions, loadLibrary, useLibrary } from "../store/library";
import { notify } from "../store/notifications";
import { syncPlaybackToOverlay } from "../store/playback";
import { uiActions } from "../store/ui";
import { useTutorial } from "../tutorial/tutorialStore";
import { baseTutorial } from "../tutorial/tutorials/tutorialSteps";

const api = window.electronAPI;

// Everything the main window does once at startup: load data, follow events
// from the main process, apply the theme and start the first-run tutorial.
export function useAppStartup() {
  // Data, and events pushed by the main process (hotkeys, controller, downloads)
  useEffect(() => {
    const unsubscribes = [
      loadLibrary(),

      // Read sounds at event time, so this listener never goes stale.
      api.onPlaySound((id) => {
        const sound = useLibrary.getState().sounds.find((s) => s.id === id);
        if (sound) audioEngine.play(sound);
      }),

      // Lets the overlay show what's playing
      syncPlaybackToOverlay(),

      api.onStopAll(() => {
        audioEngine.stopAll();
        notify("INFO", "All sounds stopped");
      }),

      api.onControllerVisibility(uiActions.setControllerVisible),
      api.onYoutubeProgress(uiActions.setYoutubeProgress),
    ];

    return () => unsubscribes.forEach((unsubscribe) => unsubscribe());
  }, []);

  // Theme color: everything in index.css derives from --base-color.
  const baseColor = useLibrary((s) => s.settings?.baseColor);
  useEffect(() => {
    if (!baseColor) return;
    const root = document.documentElement.style;
    root.setProperty("--base-color", baseColor);
  }, [baseColor]);

  // First run: walk the user through the basics, once.
  const needsTutorial = useLibrary((s) => s.settings?.baseTutorial === false);
  const tutorialStarted = useRef(false);
  useEffect(() => {
    if (!needsTutorial || tutorialStarted.current) return;
    tutorialStarted.current = true;

    useTutorial.getState().startFlow(baseTutorial, "baseTutorial");
    libraryActions.updateSettings({ baseTutorial: true }, "");
  }, [needsTutorial]);
}
