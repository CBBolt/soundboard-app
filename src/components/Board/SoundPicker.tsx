import Modal from "../Modal/Modal";
import SoundLibrary from "../Sound/Library/SoundLibrary";
import { useLibrary } from "../../store/library";

import PlusIcon from "../../icons/PlusIcon";

import styles from "./_styles/Board.module.css";

type SoundPickerProps = {
  isOpen: boolean;
  title: string;
  onClose: () => void;
  /** Called with the chosen sound's id, or 0 for an empty slot. */
  onPick: (soundId: number) => void;
};

// Picks the sound for a board tile. "Empty slot" leaves a gap, which the
// overlay layouts keep as spacing.
export default function SoundPicker({
  isOpen,
  title,
  onClose,
  onPick,
}: SoundPickerProps) {
  const sounds = useLibrary((s) => s.sounds);
  const tags = useLibrary((s) => s.tags);

  const pick = (soundId: number) => {
    onPick(soundId);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      header={
        <div className="flex-gap">
          <PlusIcon className="icon fill" />
          {title}
        </div>
      }
    >
      <SoundLibrary
        sounds={sounds}
        allTags={tags}
        full={false}
        onClick={(sound) => pick(sound.id)}
      />
      <button className={`ghost ${styles.emptySlot}`} onClick={() => pick(0)}>
        <span className={styles.slotSwatch} aria-hidden />
        <span>
          Empty slot <span className="muted">— leaves a gap for spacing</span>
        </span>
      </button>
    </Modal>
  );
}
