import { create } from "zustand";

import { fetchSoundBlob } from "../lib/sound";
import { errorMessage, notify } from "./notifications";

export type Tab = "SOUND" | "BOARD" | "TAG";
export type ModalName = "help" | "settings" | "record" | "youtube" | "audio";

type UIState = {
  tab: Tab;
  modal: ModalName | null;
  // The sound open in the editor, with its audio loaded for the waveform.
  editing: { soundId: number; blob: Blob } | null;
  deletingSoundId: number | null;
  youtubeProgress: number | null; // Percent while a download runs
  controllerVisible: boolean;
};

export const useUI = create<UIState>()(() => ({
  tab: "SOUND",
  modal: null,
  editing: null,
  deletingSoundId: null,
  youtubeProgress: null,
  controllerVisible: false,
}));

export const uiActions = {
  setTab: (tab: Tab) => useUI.setState({ tab }),
  openModal: (modal: ModalName) => useUI.setState({ modal }),
  closeModal: () => useUI.setState({ modal: null }),
  openSoundEditor: async (soundId: number) => {
    try {
      useUI.setState({
        editing: { soundId, blob: await fetchSoundBlob(soundId) },
      });
    } catch (err) {
      notify("ERROR", errorMessage(err));
    }
  },
  closeSoundEditor: () => useUI.setState({ editing: null }),
  confirmDeleteSound: (id: number | null) =>
    useUI.setState({ deletingSoundId: id }),
  setYoutubeProgress: (percent: number | null) =>
    useUI.setState({ youtubeProgress: percent }),
  setControllerVisible: (visible: boolean) =>
    useUI.setState({ controllerVisible: visible }),
};
