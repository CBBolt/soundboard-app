import { useEffect, useRef } from "react";

import WarningIcon from "../../icons/WarningIcon";
import styles from "../../styles/Modal.module.css";
import { useTutorial } from "../../tutorial/tutorialStore";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  children: React.ReactNode;
  header?: React.ReactNode;
  /** Buttons along the bottom (e.g. Cancel / Save), right-aligned. */
  footer?: React.ReactNode;
  locked?: { lockedCondition: boolean; lockedMessage: string };
};

// Open modals, innermost last: Escape closes only the top one.
const openModals: object[] = [];

export default function Modal({
  isOpen,
  onClose,
  locked,
  header,
  footer,
  children,
}: Props) {
  const state = useTutorial();

  const flow = state.flows[state.currentFlowId];
  let canClose = false;

  if (flow) {
    const currentStep = flow.steps[state.stepIndex];
    const previousStep = flow.steps[state.stepIndex - 1];

    canClose = Boolean(currentStep?.closeModal || previousStep?.closeModal);
  }

  const isTutorialLocked = state.active && !canClose;
  const blocked = !!locked?.lockedCondition || isTutorialLocked;

  const tryClose = () => {
    if (!blocked) onClose();
  };

  // The latest close handler, for the Escape listener.
  const closeRef = useRef(tryClose);
  useEffect(() => {
    closeRef.current = tryClose;
  });

  useEffect(() => {
    if (!isOpen) return;
    const token = {};
    openModals.push(token);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || openModals.at(-1) !== token) return;
      e.preventDefault();
      closeRef.current();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      openModals.splice(openModals.indexOf(token), 1);
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className={styles["modal-overlay"]} onClick={tryClose}>
      <div
        className={styles["modal-content"]}
        role="dialog"
        aria-modal
        onClick={(e) => e.stopPropagation()}
      >
        {!locked?.lockedCondition && (
          <button
            data-tour="modal-close-btn"
            className={styles["modal-close"]}
            aria-label="Close"
            onClick={tryClose}
          >
            ×
          </button>
        )}

        {header && (
          <>
            <div
              className="flex-gap"
              style={{ position: "absolute", top: 10, left: 10 }}
            >
              {header}
            </div>
            <div className="seperator" />
          </>
        )}

        {locked && locked.lockedCondition && (
          <div className="flex-gap" style={{ justifyContent: "center" }}>
            <WarningIcon className="icon fill stroke" />
            <span>{locked.lockedMessage}</span>
          </div>
        )}

        <div className={styles.body}>{children}</div>

        {footer && <div className={styles.footer}>{footer}</div>}
      </div>
    </div>
  );
}
