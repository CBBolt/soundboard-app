import { Icon } from "@iconify/react";

import { useNowPlaying, useProgressTiming } from "../../../store/playback";
import HotkeyComponent from "../../Hotkey/HotkeyComponent";

import MusicNoteIcon from "../../../icons/MusicNoteIcon";
import PencilIcon from "../../../icons/PencilIcon";
import SquareIcon from "../../../icons/SquareIcon";
import TrashIcon from "../../../icons/TrashIcon";
import TriangeIcon from "../../../icons/TriangleIcon";

import styles from "./_styles/SoundLibraryItem.module.css";

type ItemProps = {
  sound: Sound;
  tags: Tag[]; // The sound's tags, resolved from sound.tagIds
  /** Full library row (play/edit/delete). Otherwise a plain row for picking a sound. */
  full?: boolean;
  playSound?: (sound: Sound) => void;
  stopSound?: (id: number) => void;
  onEdit?: (sound: Sound) => void;
  onDelete?: (id: number) => void;
  onClick?: (sound: Sound) => void;
};

const MAX_TAGS = 2;

export default function SoundLibraryItem({
  sound,
  tags,
  full = true,
  playSound,
  stopSound,
  onEdit,
  onDelete,
  onClick,
}: ItemProps) {
  const nowPlaying = useNowPlaying(sound.id);
  const progressStyle = useProgressTiming(nowPlaying);
  const playing = full && nowPlaying !== undefined;

  // In the library, clicking a row plays it; in a picker it selects it.
  const activate = () => (full ? playSound?.(sound) : onClick?.(sound));

  // Buttons inside the row shouldn't also trigger the row.
  const action = (fn: () => void) => (e: React.MouseEvent) => {
    e.stopPropagation();
    fn();
  };

  return (
    <div
      className={`${styles.row} ${playing ? styles.playing : ""}`}
      role="button"
      tabIndex={0}
      onClick={activate}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          activate();
        }
      }}
    >
      <div className={styles.icon}>
        {sound.icon ? (
          <Icon
            icon={sound.icon}
            className="icon sml"
            style={{ color: sound.color }}
          />
        ) : (
          <MusicNoteIcon
            className="icon sml fill"
            style={{ fill: sound.color }}
          />
        )}
      </div>

      <span
        className={`truncate ${styles.name}`}
        data-tooltip={sound.name}
        data-tooltip-overflow
      >
        {sound.name}
      </span>

      <div className={styles.tags}>
        {tags.slice(0, MAX_TAGS).map((t) => (
          <span
            key={t.id}
            className={styles.tag}
            data-tooltip={t.name}
            data-tooltip-overflow
          >
            <span className={styles.dot} style={{ background: t.color }} />
            <span className="truncate">{t.name}</span>
          </span>
        ))}
        {tags.length > MAX_TAGS && (
          <span
            className={styles.more}
            data-tooltip={tags
              .slice(MAX_TAGS)
              .map((t) => t.name)
              .join(", ")}
          >
            +{tags.length - MAX_TAGS}
          </span>
        )}
      </div>

      <div className={styles.hotkey}>
        {sound.hotkey && <HotkeyComponent hotkey={sound.hotkey} />}
      </div>

      {full ? (
        <div className={styles.actions}>
          <div className={styles.secondary}>
            <button
              className="ghost"
              onClick={action(() => onEdit?.(sound))}
              data-tooltip="Edit"
            >
              <PencilIcon className="icon fill sml" />
            </button>
            <button
              className="ghost danger"
              onClick={action(() => onDelete?.(sound.id))}
              data-tooltip="Delete"
            >
              <TrashIcon className="icon stroke sml" />
            </button>
          </div>
          {playing ? (
            <button
              className="primary"
              onClick={action(() => stopSound?.(sound.id))}
              data-tooltip="Stop"
            >
              <SquareIcon className="icon fill sml" />
            </button>
          ) : (
            <button
              className="primary"
              onClick={action(() => playSound?.(sound))}
              data-tooltip="Play"
            >
              <TriangeIcon className="icon fill sml" />
            </button>
          )}
        </div>
      ) : (
        <div className={styles.actions} />
      )}

      {playing && (
        <div
          // A new key restarts the bar when the sound is played again.
          key={nowPlaying.key}
          className={`${styles.progress} ${nowPlaying.duration === null ? styles.unknown : ""}`}
          style={progressStyle}
        />
      )}
    </div>
  );
}
