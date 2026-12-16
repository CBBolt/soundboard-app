import { create } from "zustand";

export type NotificationStatus = "INFO" | "SUCCESS" | "WARNING" | "ERROR";

export type AppNotification = {
  id: number;
  message: string;
  status: NotificationStatus;
  persistent: boolean; // Errors stay until dismissed
};

type NotificationState = {
  notifications: AppNotification[];
  dismiss: (id: number) => void;
};

let nextId = 1;

export const useNotifications = create<NotificationState>()((set) => ({
  notifications: [],
  dismiss: (id) =>
    set((s) => ({ notifications: s.notifications.filter((n) => n.id !== id) })),
}));

// Callable from anywhere, including store actions and non-React code.
export function notify(status: NotificationStatus, message: string) {
  const notification: AppNotification = {
    id: nextId++,
    message,
    status,
    persistent: status === "ERROR",
  };
  useNotifications.setState((s) => ({
    notifications: [notification, ...s.notifications],
  }));
}

// Turns an Error from the main process into a short, readable message.
export function errorMessage(err: unknown) {
  const text = err instanceof Error ? err.message : String(err);
  // ipcRenderer.invoke prefixes "Error invoking remote method 'x': Error: "
  return text.replace(/^Error invoking remote method '[^']+': (Error: )?/, "");
}
