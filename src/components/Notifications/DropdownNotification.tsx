import { useEffect, useState } from "react";

import {
  useNotifications,
  type AppNotification,
} from "../../store/notifications";
import styles from "./_styles/Notification.module.css";

const VISIBLE_MS = 3000;
const SLIDE_OUT_MS = 250;

export default function DropdownNotification({
  notification,
}: {
  notification: AppNotification;
}) {
  const dismiss = useNotifications((s) => s.dismiss);
  const [visible, setVisible] = useState(false);
  const { id, message, status, persistent } = notification;

  useEffect(() => {
    // Show on the next frame so the slide-in transition runs.
    const frame = requestAnimationFrame(() => setVisible(true));
    if (persistent) return () => cancelAnimationFrame(frame);

    const hide = setTimeout(() => setVisible(false), VISIBLE_MS);
    const remove = setTimeout(() => dismiss(id), VISIBLE_MS + SLIDE_OUT_MS);

    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(hide);
      clearTimeout(remove);
    };
  }, [dismiss, id, persistent]);

  return (
    <div
      className={`${styles.notification} ${visible ? styles.show : ""} ${styles[status]}`}
    >
      <div className={styles["notification-body"]}>
        <span className={styles.message}>{message}</span>
        <button
          className={styles["close-button"]}
          onClick={(e) => {
            e.stopPropagation();
            dismiss(id);
          }}
        >
          X
        </button>
      </div>
    </div>
  );
}
