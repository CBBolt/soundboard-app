import { audioEngine } from "../audio/AudioEngine";
import { libraryActions, useLibrary } from "../store/library";
import { uiActions, useUI } from "../store/ui";

import Modal from "./Modal/Modal";
import AudioRoutingModal from "./Modal/AudioRoutingModal";
import InstructionModal from "./Modal/InstructionModal";
import SettingsModal from "./Modal/SettingsModal";
import YoutubeLinkModal from "./Modal/YoutubeLinkModal";
import Recorder from "./Sound/Recorder";
import SoundEditor from "./Sound/SoundEditor";

import CircleIcon from "../icons/CircleIcon";
import TrashIcon from "../icons/TrashIcon";

// The app-level modals; which one is open lives in the UI store.
export default function AppModals() {
  const modal = useUI((s) => s.modal);
  const youtubeProgress = useUI((s) => s.youtubeProgress);
  const deletingSoundId = useUI((s) => s.deletingSoundId);
  const editing = useUI((s) => s.editing);

  const settingsLoaded = useLibrary((s) => s.settings !== null);
  const tags = useLibrary((s) => s.tags);
  const editingSound = useLibrary((s) =>
    s.sounds.find((sound) => sound.id === editing?.soundId),
  );

  return (
    <>
      <InstructionModal
        show={modal === "help"}
        onClose={uiActions.closeModal}
      />

      <AudioRoutingModal
        show={modal === "audio"}
        onClose={uiActions.closeModal}
      />

      {modal === "settings" && settingsLoaded && (
        <SettingsModal onClose={uiActions.closeModal} />
      )}

      <YoutubeLinkModal
        show={modal === "youtube"}
        progress={youtubeProgress ?? -1}
        onClose={uiActions.closeModal}
        onSave={async (url) => {
          uiActions.setYoutubeProgress(0);
          const sound = await libraryActions.importYoutube(url);
          uiActions.setYoutubeProgress(null);
          // On failure the modal stays open so the link can be fixed.
          if (sound) uiActions.closeModal();
        }}
      />

      <Modal
        isOpen={modal === "record"}
        onClose={uiActions.closeModal}
        header={
          <>
            <CircleIcon className="icon fill" />
            <h2>Record New Sound</h2>
          </>
        }
      >
        <Recorder
          onSave={async (blob, duration, mimeType) => {
            const sound = await libraryActions.importRecording(
              blob,
              duration,
              mimeType,
            );
            if (sound) uiActions.closeModal();
          }}
        />
      </Modal>

      <Modal
        isOpen={deletingSoundId !== null}
        onClose={() => uiActions.confirmDeleteSound(null)}
        header={
          <>
            <TrashIcon className="icon stroke" />
            <h2>Delete Sound</h2>
          </>
        }
      >
        <div style={{ display: "grid", justifyItems: "center" }}>
          <span>Are you sure you want to delete?</span>
          <button
            className="danger"
            onClick={async () => {
              await libraryActions.deleteSound(deletingSoundId!);
              uiActions.confirmDeleteSound(null);
            }}
          >
            Confirm
          </button>
        </div>
      </Modal>

      {editing && editingSound && (
        <SoundEditor
          key={editingSound.id}
          sound={editingSound}
          allTags={tags}
          blob={editing.blob}
          playSound={audioEngine.play}
          stopSound={() => audioEngine.stopSound(editingSound.id)}
          onSave={async (data) => {
            const saved = await libraryActions.updateSound(data);
            if (saved) uiActions.closeSoundEditor();
          }}
          onClose={uiActions.closeSoundEditor}
        />
      )}
    </>
  );
}
