import { useState } from "react";

import {
  libraryActions,
  useLibrary,
  useOverlayBoard,
} from "../../store/library";
import BoardComponent from "./BoardComponent";
import Modal from "../Modal/Modal";

import PlusIcon from "../../icons/PlusIcon";
import TrashIcon from "../../icons/TrashIcon";
import SoundboardIcon from "../../icons/SoundboardIcon";
import { layoutInfo } from "./layoutInfo";

import styles from "./_styles/Board.module.css";

// The Boards tab: a list of boards on the left, the selected one's editor on
// the right. In a narrow panel the list becomes a dropdown above the editor.
export default function BoardManager() {
  const boards = useLibrary((s) => s.boards);
  const overlayBoard = useOverlayBoard();

  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  // The selected board if it still exists, else the overlay's, else the first.
  const curBoard =
    boards.find((b) => b.id === selectedId) ?? overlayBoard ?? boards[0];

  const addBoard = async (fields: Partial<Board> = {}) => {
    const board = await libraryActions.addBoard({
      name: "New Board",
      layout: "BOARD",
      ...fields,
    });
    if (board) setSelectedId(board.id);
  };

  return (
    <div
      className={styles.manager}
      data-tour="boards-section"
      tour-cond={boards.length}
    >
      <Modal
        isOpen={deleteId !== null}
        onClose={() => setDeleteId(null)}
        header={
          <div className="flex-gap">
            <TrashIcon className="icon stroke" />
            Delete board
          </div>
        }
      >
        <div>
          Delete “{boards.find((b) => b.id === deleteId)?.name}”? This can't be
          undone.
        </div>
        <button
          className="danger"
          onClick={async () => {
            await libraryActions.deleteBoard(deleteId!);
            setDeleteId(null);
          }}
        >
          Delete
        </button>
      </Modal>

      {boards.length > 0 && (
        <div className={styles.compactPicker}>
          <select
            aria-label="Board"
            value={curBoard?.id}
            onChange={(e) => setSelectedId(Number(e.target.value))}
          >
            {boards.map((board) => (
              <option key={board.id} value={board.id}>
                {board.name}
                {board.id === overlayBoard?.id ? " (on overlay)" : ""}
              </option>
            ))}
          </select>
          <button
            className="primary"
            onClick={() => addBoard()}
            data-tooltip="New board"
            data-tour="add-board"
            aria-label="New board"
          >
            <PlusIcon className="icon fill sml" />
          </button>
        </div>
      )}

      <nav className={styles.list} aria-label="Boards">
        <div className={styles.listItems}>
          {boards.map((board) => (
            <button
              key={board.id}
              className={`${styles.listItem} ${board.id === curBoard?.id ? "selected" : "ghost"}`}
              aria-current={board.id === curBoard?.id}
              onClick={() => setSelectedId(board.id)}
            >
              {layoutInfo[board.layout].icon}
              <span
                className="truncate"
                data-tooltip={board.name}
                data-tooltip-overflow
              >
                {board.name}
              </span>
              {board.id === overlayBoard?.id && (
                <span
                  className={styles.badge}
                  data-tooltip="Shown on the overlay"
                >
                  On
                </span>
              )}
            </button>
          ))}
        </div>
        <button
          className={`primary ${styles.newBoard}`}
          data-tour="add-board"
          onClick={() => addBoard()}
        >
          <PlusIcon className="icon fill sml" />
          New board
        </button>
      </nav>

      {curBoard ? (
        <BoardComponent
          key={curBoard.id}
          board={curBoard}
          isOnOverlay={curBoard.id === overlayBoard?.id}
          onToggleOverlay={() =>
            libraryActions.setOverlayBoard(
              curBoard.id === overlayBoard?.id ? null : curBoard.id,
            )
          }
          onDuplicate={() =>
            addBoard({
              name: `${curBoard.name} copy`,
              layout: curBoard.layout,
              sounds: [...curBoard.sounds],
            })
          }
          onDelete={() => setDeleteId(curBoard.id)}
        />
      ) : (
        <div className={styles.noBoards}>
          <SoundboardIcon className="icon stroke lg" />
          <div>No boards yet</div>
          <div className="muted">
            A board is a set of sounds you can show on the overlay.
          </div>
          <button className="primary" onClick={() => addBoard()}>
            <PlusIcon className="icon fill sml" />
            Create a board
          </button>
        </div>
      )}
    </div>
  );
}
