import { formatHotkey, formatHotkeyParts } from "../../lib/hotkey";
import styles from "../../styles/HotkeyComponent.module.css";

// A hotkey drawn as keyboard keys. Compact (for the overlay) drops the "+"
// signs and uses shorter labels.
export default function HotkeyComponent({
  hotkey,
  compact = false,
}: {
  hotkey: Hotkey;
  compact?: boolean;
}) {
  const parts = formatHotkeyParts(hotkey, compact);

  return (
    <span
      className={`${styles.wrapper} ${compact ? styles.compact : ""}`}
      aria-label={formatHotkey(hotkey)}
    >
      {parts.map((part, index) => (
        <span key={index} className={styles.wrapper} aria-hidden>
          <kbd className={styles.key}>{part}</kbd>
          {!compact && index < parts.length - 1 && (
            <span className={styles.plus}>+</span>
          )}
        </span>
      ))}
    </span>
  );
}
