import { useEffect, useRef, useState } from "react";

import { audioEngine } from "../../audio/AudioEngine";
import { libraryActions, useLibrary } from "../../store/library";
import HoverDropdown from "../HoverDropdown";
import BoardTile from "./BoardTile";
import SoundPicker from "./SoundPicker";

import { layoutInfo } from "./layoutInfo";

import OverlayIcon from "../../icons/OverlayIcon";
import PlusIcon from "../../icons/PlusIcon";

import { boardLayoutTypes } from "./_types/board";

import styles from "./_styles/Board.module.css";
import tileStyles from "./_styles/BoardTile.module.css";

const NAME_SAVE_DELAY = 500; // ms after the last keystroke
const FALLBACK_NAME = "Untitled board";

type BoardComponentProps = {
  board: Board;
  isOnOverlay: boolean;
  onToggleOverlay: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
};

// Edits one board. Every change saves right away; the parent remounts this
// component (via key) when a different board is selected.
export default function BoardComponent({
  board,
  isOnOverlay,
  onToggleOverlay,
  onDuplicate,
  onDelete,
}: BoardComponentProps) {
  const sounds = useLibrary((s) => s.sounds);
  const slots = board.sounds ?? [];

  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const [addingSlot, setAddingSlot] = useState(false);

  // The name saves shortly after typing stops, and on blur or unmount.
  const [name, setName] = useState(board.name);
  const pendingName = useRef<string | null>(null);
  const nameTimer = useRef<number | undefined>(undefined);

  const boardId = board.id;
  useEffect(() => {
    const pending = pendingName;
    const timer = nameTimer;
    return () => flushName(boardId, pending, timer);
  }, [boardId]);

  const saveSlots = (next: number[]) =>
    libraryActions.saveBoard({ id: board.id, sounds: next });

  const swap = (from: number, to: number) => {
    const next = [...slots];
    [next[from], next[to]] = [next[to], next[from]];
    saveSlots(next);
  };

  return (
    <div className={styles.editor}>
      <div className={styles.header} data-tour="board-edit-bar">
        <div className={styles.titleRow}>
          <input
            className={styles.nameInput}
            value={name}
            aria-label="Board name"
            placeholder={FALLBACK_NAME}
            onChange={(e) => {
              setName(e.target.value);
              pendingName.current = e.target.value;
              window.clearTimeout(nameTimer.current);
              nameTimer.current = window.setTimeout(
                () => flushName(boardId, pendingName, nameTimer),
                NAME_SAVE_DELAY,
              );
            }}
            onBlur={() => {
              if (!name.trim()) setName(FALLBACK_NAME);
              flushName(boardId, pendingName, nameTimer);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
            }}
          />

          <div className={styles.headerEnd}>
            <button
              className={isOnOverlay ? "selected" : ""}
              aria-pressed={isOnOverlay}
              data-tooltip={
                isOnOverlay
                  ? "This board is on the overlay. Click to clear the overlay."
                  : "Show this board on the overlay (one board at a time). Works best with apps in windowed mode."
              }
              onClick={onToggleOverlay}
            >
              <OverlayIcon className="icon fill sml" />
              {isOnOverlay ? "On overlay" : "Show on overlay"}
            </button>

            <HoverDropdown
              label={<span className={styles.more}>⋯</span>}
              triggerClassName="ghost"
              triggerTooltip="More"
              align="right"
              items={[
                {
                  label: "Duplicate board",
                  button: true,
                  onClick: onDuplicate,
                },
                {
                  label: <span className={styles.danger}>Delete board…</span>,
                  button: true,
                  onClick: onDelete,
                },
              ]}
            />
          </div>
        </div>

        <div className={styles.styleRow}>
          <span className="muted">Style</span>
          <div className={styles.layouts} role="radiogroup" aria-label="Style">
            {boardLayoutTypes.map((layout) => (
              <button
                key={layout}
                role="radio"
                aria-checked={board.layout === layout}
                className={board.layout === layout ? "selected" : "ghost"}
                data-tooltip={layoutInfo[layout].label}
                aria-label={layoutInfo[layout].label}
                onClick={() =>
                  libraryActions.saveBoard({ id: board.id, layout })
                }
              >
                {layoutInfo[layout].icon}
                <span className={styles.layoutLabel}>
                  {layoutInfo[layout].label}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <p className={`muted ${styles.hint}`}>
        Click a tile to play it, drag tiles to swap them. Empty slots become
        gaps on the overlay.
      </p>

      <div className={styles.tiles}>
        {slots.map((soundId, i) => (
          <BoardTile
            key={i}
            sound={sounds.find((s) => s.id === soundId) ?? null}
            playSound={audioEngine.play}
            setSound={(id) => {
              const next = [...slots];
              next[i] = id;
              saveSlots(next);
            }}
            removeSlot={() => saveSlots(slots.filter((_, idx) => idx !== i))}
            drag={{
              dragged: draggedIndex === i,
              dropOver: dropIndex === i,
              onDragStart: () => setDraggedIndex(i),
              onDragOver: (e) => {
                e.preventDefault();
                if (dropIndex !== i) setDropIndex(i);
              },
              onDragEnd: () => {
                setDraggedIndex(null);
                setDropIndex(null);
              },
              onDrop: () => {
                if (draggedIndex !== null && draggedIndex !== i) {
                  swap(draggedIndex, i);
                }
                setDraggedIndex(null);
                setDropIndex(null);
              },
            }}
          />
        ))}

        <div
          role="button"
          tabIndex={0}
          className={`${tileStyles.tile} ${tileStyles.add}`}
          data-tooltip="Add a tile"
          data-tour="board-add-sound"
          onClick={() => setAddingSlot(true)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setAddingSlot(true);
            }
          }}
        >
          <PlusIcon className={`icon fill ${tileStyles.plus}`} />
        </div>
      </div>

      <SoundPicker
        isOpen={addingSlot}
        title="Add a tile"
        onClose={() => setAddingSlot(false)}
        onPick={(id) => saveSlots([...slots, id])}
      />
    </div>
  );
}

function flushName(
  boardId: number,
  pending: React.RefObject<string | null>,
  timer: React.RefObject<number | undefined>,
) {
  window.clearTimeout(timer.current);
  if (pending.current === null) return;
  const name = pending.current.trim() || FALLBACK_NAME;
  pending.current = null;
  libraryActions.saveBoard({ id: boardId, name });
}
