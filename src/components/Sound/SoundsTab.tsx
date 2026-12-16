import { audioEngine } from "../../audio/AudioEngine";
import { libraryActions, useLibrary } from "../../store/library";
import { uiActions } from "../../store/ui";
import SoundLibrary from "./Library/SoundLibrary";

// The Sound Library tab: the full library list with add/edit/delete actions.
export default function SoundsTab() {
  const sounds = useLibrary((s) => s.sounds);
  const tags = useLibrary((s) => s.tags);

  return (
    <SoundLibrary
      sounds={sounds}
      allTags={tags}
      playSound={audioEngine.play}
      stopSound={audioEngine.stopSound}
      onEdit={(sound) => uiActions.openSoundEditor(sound.id)}
      onDelete={uiActions.confirmDeleteSound}
      addSound={libraryActions.importSoundFile}
      startRecord={() => uiActions.openModal("record")}
      addYoutube={() => uiActions.openModal("youtube")}
    />
  );
}
