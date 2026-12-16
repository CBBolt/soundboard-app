import { useNotifications } from "../../store/notifications";
import DropdownNotification from "./DropdownNotification";

import styles from "./_styles/Notification.module.css";

export default function NotificationManager() {
  const notifications = useNotifications((s) => s.notifications);

  return (
    <div
      className={styles["notifications-wrapper"]}
      style={{ pointerEvents: notifications.length > 0 ? "auto" : "none" }}
    >
      {notifications.map((n) => (
        <DropdownNotification key={n.id} notification={n} />
      ))}
    </div>
  );
}
