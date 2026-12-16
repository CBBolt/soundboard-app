import { useRef, useState, type CSSProperties } from "react";
import { Icon } from "@iconify/react";

import Modal from "../Modal/Modal";
import { useContainerWidth } from "../../lib/helpers";
import {
  addRecentIcon,
  getCatalog,
  getRecentIcons,
  iconLabel,
  searchIcons,
} from "../../lib/icons/catalog";

import MagnifyGlassIcon from "../../icons/MagnifyGlassIcon";
import PencilIcon from "../../icons/PencilIcon";

import styles from "./_styles/IconPicker.module.css";

type IconPickerProps = {
  /** The sound's current icon, if it has one. */
  value?: string;
  /** The sound's color, so icons preview as they'll look. */
  color: string;
  onSelect: (icon: string) => void;
  onClose: () => void;
};

const ALL = "__all";
const RECENT = "__recent";

// Grid cell size in pixels; the grid only draws the rows in view.
const CELL = 52;
// Everything in the modal except the grid (header, search, footer, padding).
const CHROME_HEIGHT = 290;

// Grid height that keeps the whole modal inside the window.
const gridHeightFor = (windowHeight: number) =>
  Math.max(200, Math.min(420, windowHeight * 0.92 - CHROME_HEIGHT));
const OVERSCAN = 3;

function NavItem({
  label,
  count,
  active,
  onClick,
}: {
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      className={`${styles.navItem} ${active ? styles.navOn : ""}`}
      onClick={onClick}
      aria-pressed={active}
    >
      <span className="truncate">{label}</span>
      <span className={styles.count}>{count}</span>
    </button>
  );
}

export default function IconPicker({
  value,
  color,
  onSelect,
  onClose,
}: IconPickerProps) {
  const { entries, categories } = getCatalog();
  const [recent] = useState(getRecentIcons);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(recent.length > 0 ? RECENT : ALL);
  const [scrollTop, setScrollTop] = useState(0);
  const [gridHeight] = useState(() => gridHeightFor(window.innerHeight));

  const gridRef = useRef<HTMLDivElement>(null!);
  const width = useContainerWidth(gridRef);

  // Plain calculation: the React Compiler memoizes it.
  const results = (() => {
    let list = entries;
    if (category === RECENT) {
      const byId = new Map(entries.map((e) => [e.id, e]));
      list = recent.flatMap((id) => byId.get(id) ?? []);
    } else if (category !== ALL) {
      list = entries.filter((e) => e.categories.includes(category));
    }
    return searchIcons(list, query);
  })();

  const choose = (id: string) => {
    addRecentIcon(id);
    onSelect(id);
  };

  const pickCategory = (next: string) => {
    setCategory(next);
    setScrollTop(0);
    gridRef.current?.scrollTo({ top: 0 });
  };

  // Only the rows in view (plus a few either side) are drawn.
  const columns = Math.max(1, Math.floor(width / CELL));
  // Columns share out the spare width, so the grid fills its box.
  const cellWidth = width > 0 ? width / columns : CELL;
  const rowCount = Math.ceil(results.length / columns);
  const firstRow = Math.max(0, Math.floor(scrollTop / CELL) - OVERSCAN);
  const lastRow = Math.min(
    rowCount,
    Math.ceil((scrollTop + gridHeight) / CELL) + OVERSCAN,
  );
  const visible = results.slice(firstRow * columns, lastRow * columns);

  const categoryLabel =
    category === ALL ? "All icons" : category === RECENT ? "Recent" : category;

  return (
    <Modal
      isOpen
      onClose={onClose}
      header={
        <>
          <PencilIcon className="icon fill" />
          <h2>Choose an icon</h2>
        </>
      }
      footer={
        <>
          <span className={styles.current}>
            {value ? (
              <>
                <Icon
                  icon={value}
                  className={styles.currentIcon}
                  style={{ color }}
                />
                <span className="muted">Current: {iconLabel(value)}</span>
              </>
            ) : (
              <span className="muted">No icon chosen yet</span>
            )}
          </span>
          <button className="ghost" onClick={onClose}>
            Cancel
          </button>
        </>
      }
    >
      <div className={styles.picker}>
        <div className={styles.search}>
          <MagnifyGlassIcon className={`icon stroke ${styles.searchIcon}`} />
          <input
            type="search"
            autoFocus
            placeholder="Search icons, e.g. laugh, cat, horn…"
            // Inline so it beats the base input padding; leaves room for the icon.
            style={{ paddingLeft: 36 }}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              // A search looks through everything unless a category is chosen.
              if (category === RECENT) pickCategory(ALL);
              else gridRef.current?.scrollTo({ top: 0 });
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && results[0]) choose(results[0].id);
            }}
          />
        </div>

        <div
          className={styles.body}
          style={{ "--grid-height": `${gridHeight}px` } as CSSProperties}
        >
          <nav className={styles.nav} aria-label="Icon categories">
            {recent.length > 0 && (
              <NavItem
                label="Recent"
                count={recent.length}
                active={category === RECENT}
                onClick={() => pickCategory(RECENT)}
              />
            )}
            <NavItem
              label="All icons"
              count={entries.length}
              active={category === ALL}
              onClick={() => pickCategory(ALL)}
            />
            <div className={styles.navDivider} />
            {categories.map((c) => (
              <NavItem
                key={c.name}
                label={c.name}
                count={c.count}
                active={category === c.name}
                onClick={() => pickCategory(c.name)}
              />
            ))}
          </nav>

          <div className={styles.results}>
            <div className={`muted ${styles.summary}`}>
              {results.length} {results.length === 1 ? "icon" : "icons"}
              {query.trim() ? ` matching “${query.trim()}”` : ""} in{" "}
              {categoryLabel}
            </div>

            <div
              ref={gridRef}
              className={styles.grid}
              style={{ height: gridHeight }}
              onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
            >
              {results.length === 0 ? (
                <div className={`muted ${styles.empty}`}>
                  No icons found. Try a shorter word, or look in All icons.
                </div>
              ) : (
                <div
                  className={styles.sizer}
                  style={{ height: rowCount * CELL }}
                >
                  {visible.map((entry, i) => {
                    const index = firstRow * columns + i;
                    return (
                      <button
                        key={entry.id}
                        className={`${styles.cell} ${entry.id === value ? styles.selected : ""}`}
                        style={{
                          top: Math.floor(index / columns) * CELL,
                          left:
                            (index % columns) * cellWidth +
                            (cellWidth - CELL) / 2,
                        }}
                        onClick={() => choose(entry.id)}
                        data-tooltip={entry.label}
                        aria-label={entry.label}
                      >
                        <Icon icon={entry.id} style={{ color }} />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
}
