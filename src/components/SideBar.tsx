import { useState } from "react";

import { useOverlayBoard } from "../store/library";
import { uiActions, useUI, type Tab } from "../store/ui";
import { useWindowWidth } from "../hooks/useWindowWidth";
import { layoutInfo } from "./Board/layoutInfo";

import OverlayIcon from "../icons/OverlayIcon";
import MusicNoteIcon from "../icons/MusicNoteIcon";
import SoundboardIcon from "../icons/SoundboardIcon";
import TagIcon from "../icons/TagIcon";

import styles from "./_styles/SideBar.module.css";

const items: { id: Tab; label: string; icon: React.ReactNode }[] = [
  {
    id: "SOUND",
    label: "Sounds",
    icon: <MusicNoteIcon className="icon fill sml" />,
  },
  {
    id: "BOARD",
    label: "Boards",
    icon: <SoundboardIcon className="icon stroke sml" />,
  },
  { id: "TAG", label: "Tags", icon: <TagIcon className="icon stroke sml" /> },
];

// Below this window width the sidebar starts collapsed to an icon rail.
const NARROW = 760;
const OPEN_KEY = "soundboard.sidebarOpen";

const Chevron = ({ open }: { open: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden className={styles.chevron}>
    <polyline points={open ? "15 5 8 12 15 19" : "9 5 16 12 9 19"} />
  </svg>
);

export default function SideBar() {
  const tab = useUI((s) => s.tab);
  const overlayVisible = useUI((s) => s.controllerVisible);
  const board = useOverlayBoard();

  // Wide windows remember the choice; narrow ones start collapsed each time.
  const narrow = useWindowWidth() < NARROW;
  const [wideOpen, setWideOpen] = useState(
    () => localStorage.getItem(OPEN_KEY) !== "false",
  );
  const [narrowOpen, setNarrowOpen] = useState(false);
  const open = narrow ? narrowOpen : wideOpen;

  const toggle = () => {
    if (narrow) return setNarrowOpen(!open);
    localStorage.setItem(OPEN_KEY, String(!open));
    setWideOpen(!open);
  };

  const toggleOverlay = () =>
    window.electronAPI.setControllerVisible(!overlayVisible);

  const soundCount = board ? board.sounds.filter((id) => id !== 0).length : 0;
  const layout = board ? layoutInfo[board.layout] : null;

  return (
    <aside
      className={`${styles.sidebar} ${open ? styles.open : ""}`}
      data-tour="sidebar-menu"
      tour-cond={tab}
    >
      <nav className={styles.nav}>
        {items.map((item) => (
          <button
            key={item.id}
            className={`${styles.navItem} ${tab === item.id ? styles.active : ""}`}
            data-tour={`${item.id}-button`}
            data-tooltip={open ? undefined : item.label}
            aria-label={item.label}
            aria-current={tab === item.id ? "page" : undefined}
            onClick={() => uiActions.setTab(item.id)}
          >
            {item.icon}
            {open && <span className="truncate">{item.label}</span>}
          </button>
        ))}
      </nav>

      <div className={styles.spacer} />

      {open ? (
        <section
          className={styles.card}
          aria-label="Overlay"
          data-tour="overlay-card"
        >
          <div className={styles.cardHead}>
            <span>Overlay</span>
            <span
              className={`${styles.status} ${overlayVisible ? styles.showing : ""}`}
            >
              {overlayVisible ? "Showing" : "Hidden"}
            </span>
          </div>

          {board && layout ? (
            <>
              <div className={styles.board}>
                <span className={styles.layoutIcon}>{layout.icon}</span>
                <div className={styles.boardText}>
                  <span
                    className={`truncate ${styles.boardName}`}
                    data-tooltip={board.name}
                    data-tooltip-overflow
                  >
                    {board.name}
                  </span>
                  <span className={`muted ${styles.boardMeta}`}>
                    {layout.label} · {soundCount}{" "}
                    {soundCount === 1 ? "sound" : "sounds"}
                  </span>
                </div>
              </div>
              <div className={styles.cardActions}>
                <button
                  className={overlayVisible ? "" : "primary"}
                  onClick={toggleOverlay}
                >
                  {overlayVisible ? "Hide" : "Show"}
                </button>
                <button
                  className="ghost"
                  onClick={() => uiActions.setTab("BOARD")}
                >
                  Change
                </button>
              </div>
            </>
          ) : (
            <>
              <span className={`muted ${styles.boardMeta}`}>
                No board on the overlay yet.
              </span>
              <button onClick={() => uiActions.setTab("BOARD")}>
                Pick a board
              </button>
            </>
          )}
        </section>
      ) : (
        <button
          className={`${styles.navItem} ${overlayVisible ? styles.active : ""}`}
          onClick={toggleOverlay}
          data-tooltip={
            board
              ? `${overlayVisible ? "Hide" : "Show"} the overlay (${board.name})`
              : `${overlayVisible ? "Hide" : "Show"} the overlay`
          }
          aria-label={overlayVisible ? "Hide the overlay" : "Show the overlay"}
        >
          <OverlayIcon className="icon fill sml" />
        </button>
      )}

      <button
        className={`${styles.navItem} ${styles.toggle}`}
        onClick={toggle}
        data-tour="sidebar-button"
        tour-cond={open ? "open" : "closed"}
        data-tooltip={open ? undefined : "Expand sidebar"}
        aria-label={open ? "Collapse sidebar" : "Expand sidebar"}
        aria-expanded={open}
      >
        <Chevron open={open} />
        {open && <span className="muted">Collapse</span>}
      </button>
    </aside>
  );
}
