import Modal from "./Modal";
import SpeakerIcon from "../../icons/SpeakerIcon";

import styles from "./_styles/AudioRoutingModal.module.css";

type Props = {
  show: boolean;
  onClose: () => void;
};

// Where the soundboard's audio goes, and how to change it with Windows'
// per-app routing.
export default function AudioRoutingModal({ show, onClose }: Props) {
  return (
    <Modal
      isOpen={show}
      onClose={onClose}
      header={
        <>
          <SpeakerIcon className="icon stroke" />
          <h2>Audio routing</h2>
        </>
      }
      footer={
        <>
          <button className="ghost" onClick={onClose}>
            Close
          </button>
          <button
            className="primary"
            onClick={() => window.electronAPI.openVolumeMixer()}
          >
            Open Volume mixer
          </button>
        </>
      }
    >
      <div className={styles.body}>
        <p>
          Soundboard plays through your default Windows output and records from
          your default microphone.
        </p>
        <ol className={styles.steps}>
          <li>
            Open the Windows <strong>Volume mixer</strong>.
          </li>
          <li>
            Find <strong>Soundboard</strong> in the list of apps.
          </li>
          <li>Pick the output and input devices it should use.</li>
        </ol>
        <p className="muted">
          Windows remembers the choice, so you only need to do this once.
        </p>
      </div>
    </Modal>
  );
}
