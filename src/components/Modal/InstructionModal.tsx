import type { ReactNode } from "react";

import Modal from "./Modal";
import QuestionIcon from "../../icons/QuestionIcon";
import MusicNoteIcon from "../../icons/MusicNoteIcon";
import SoundboardIcon from "../../icons/SoundboardIcon";
import TagIcon from "../../icons/TagIcon";
import OverlayIcon from "../../icons/OverlayIcon";
import { useTutorial } from "../../tutorial/tutorialStore";
import {
  boards,
  overlay,
  tags,
  sounds,
} from "../../tutorial/tutorials/tutorialSteps";

import styles from "./_styles/InstructionModal.module.css";

type Props = {
  show: boolean;
  onClose: () => void;
};

const tutorials: {
  id: string;
  label: string;
  description: string;
  icon: ReactNode;
  flow: typeof sounds;
}[] = [
  {
    id: "sounds",
    label: "Sounds",
    description: "Add, play and edit the sounds in your library.",
    icon: <MusicNoteIcon className="icon fill" />,
    flow: sounds,
  },
  {
    id: "boards",
    label: "Boards",
    description: "Arrange sounds into boards for the overlay.",
    icon: <SoundboardIcon className="icon stroke" />,
    flow: boards,
  },
  {
    id: "tags",
    label: "Tags",
    description: "Group sounds with tags so they're quick to find.",
    icon: <TagIcon className="icon stroke" />,
    flow: tags,
  },
  {
    id: "overlay",
    label: "Overlay",
    description: "Play sounds from a small window on top of other apps.",
    icon: <OverlayIcon className="icon fill" />,
    flow: overlay,
  },
];

export default function InstructionModal({ show, onClose }: Props) {
  const startFlow = useTutorial((s) => s.startFlow);

  return (
    <Modal
      isOpen={show}
      onClose={onClose}
      header={
        <>
          <QuestionIcon className="icon fill" />
          <h2>Help</h2>
        </>
      }
      footer={
        <>
          <span className={`muted ${styles.version}`}>
            Soundboard v{__APP_VERSION__}
          </span>
          <button className="ghost" onClick={onClose}>
            Close
          </button>
        </>
      }
    >
      <div className={styles.body}>
        <p className="muted">
          Pick a tutorial and it will walk you through that part of the app.
        </p>
        <div className={styles.grid}>
          {tutorials.map((t) => (
            <div key={t.id} className={styles.card}>
              <div className={styles.icon}>{t.icon}</div>
              <div className={styles.text}>
                <h3>{t.label}</h3>
                <p className="muted">{t.description}</p>
              </div>
              <button
                className={styles.start}
                onClick={() => {
                  onClose();
                  startFlow(t.flow, t.id);
                }}
              >
                Start
              </button>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
}
