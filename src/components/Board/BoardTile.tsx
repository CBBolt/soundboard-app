import { useState } from "react";
import { Icon } from "@iconify/react";

import SoundPicker from "./SoundPicker";
import { useNowPlaying, useProgressTiming } from "../../store/playback";

import MusicNoteIcon from "../../icons/MusicNoteIcon";
import PencilIcon from "../../icons/PencilIcon";
import PlusIcon from "../../icons/PlusIcon";
import TrashIcon from "../../icons/TrashIcon";

import styles from "./_styles/BoardTile.module.css";

type TileProps = {
  /** The slot's sound; null for an empty slot. */
  sound: Sound | null;
  drag: {
    dragged: boolean;
    dropOver: boolean;
    onDragStart: () => void;
    onDragOver: (e: React.DragEvent<HTMLElement>) => void;
    onDragEnd: () => void;
    onDrop: () => void;
  };
  playSound: (sound: Sound) => void;
  /** Puts a sound in this slot (0 empties it). */
  setSound: (soundId: number) => void;
  /** Removes the slot itself. */
  removeSlot: () => void;
};

// One slot of a board. A filled slot plays its sound when clicked; an empty
// slot opens the sound picker. Dragging one slot onto another swaps them.
export default function BoardTile({
  sound,
  drag,
  playSound,
  setSound,
  removeSlot,
}: TileProps) {
  const [picking, setPicking] = useState(false);
  const nowPlaying = useNowPlaying(sound?.id ?? -1);
  const progressStyle = useProgressTiming(nowPlaying);

  const activate = () => (sound ? playSound(sound) : setPicking(true));

  return (
    <>
      <SoundPicker
        isOpen={picking}
        title={sound ? "Change sound" : "Add sound"}
        onClose={() => setPicking(false)}
        onPick={setSound}
      />

      <div
        role="button"
        tabIndex={0}
        draggable
        className={[
          styles.tile,
          sound ? styles.filled : styles.empty,
          nowPlaying ? styles.playing : "",
          drag.dragged ? styles.dragged : "",
          drag.dropOver && !drag.dragged ? styles.dropOver : "",
        ].join(" ")}
        data-tooltip={sound ? undefined : "Empty slot: click to add a sound"}
        onClick={activate}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            activate();
          }
        }}
        onDragStart={drag.onDragStart}
        onDragOver={drag.onDragOver}
        onDragEnd={drag.onDragEnd}
        onDrop={drag.onDrop}
      >
        <div className={styles.actions} onClick={(e) => e.stopPropagation()}>
          {sound && (
            <button
              className="ghost"
              data-tooltip="Change sound"
              aria-label="Change sound"
              onClick={() => setPicking(true)}
            >
              <PencilIcon className="icon fill sml" />
            </button>
          )}
          <button
            className="ghost danger"
            data-tooltip={sound ? "Clear tile (keeps the gap)" : "Remove slot"}
            aria-label={sound ? "Clear tile" : "Remove slot"}
            onClick={() => (sound ? setSound(0) : removeSlot())}
          >
            <TrashIcon className="icon stroke sml" />
          </button>
        </div>

        {sound ? (
          <>
            <div className={styles.icon}>
              {sound.icon ? (
                <Icon
                  icon={sound.icon}
                  className="icon fill"
                  style={{ color: sound.color }}
                />
              ) : (
                <MusicNoteIcon
                  className="icon fill"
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
          </>
        ) : (
          <>
            <PlusIcon className={`icon fill sml ${styles.slotPlus}`} />
            <span className={styles.emptyLabel}>Empty</span>
          </>
        )}

        {nowPlaying && (
          <div
            key={nowPlaying.key}
            className={`${styles.progress} ${nowPlaying.duration === null ? styles.unknown : ""}`}
            style={progressStyle}
          />
        )}
      </div>
    </>
  );
}
