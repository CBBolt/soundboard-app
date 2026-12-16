import { useState } from "react";
import SoundLibraryItem from "./SoundLibraryItem";
import HoverDropdown from "../../HoverDropdown";

import TriangeIcon from "../../../icons/TriangleIcon";
import PlusIcon from "../../../icons/PlusIcon";
import FolderIcon from "../../../icons/FolderIcon";
import CircleIcon from "../../../icons/CircleIcon";
import MagnifyGlassIcon from "../../../icons/MagnifyGlassIcon";
import MusicNoteIcon from "../../../icons/MusicNoteIcon";

import styles from "./_styles/SoundLibrary.module.css";

type LibraryProps = {
  sounds: Sound[];
  allTags: Tag[];
  /** Full library (add, play, edit, delete). Otherwise a picker that calls onClick. */
  full?: boolean;
  playSound?: (sound: Sound) => void;
  stopSound?: (id: number) => void;
  onEdit?: (sound: Sound) => void;
  onDelete?: (id: number) => void;
  onClick?: (sound: Sound) => void;
  addSound?: () => void;
  addYoutube?: () => void;
  startRecord?: () => void;
};

export default function SoundLibrary({
  sounds,
  allTags,
  full = true,
  playSound,
  stopSound,
  onEdit,
  onDelete,
  onClick,
  addSound,
  addYoutube,
  startRecord,
}: LibraryProps) {
  const [filter, setFilter] = useState("");
  const [selectedTagIds, setSelectedTagIds] = useState<number[]>([]);

  // Tags that were deleted while selected simply stop counting.
  const activeTagIds = selectedTagIds.filter((id) =>
    allTags.some((t) => t.id === id),
  );

  const filteredSounds = sounds.filter((sound) => {
    const matchesName = sound.name.toLowerCase().includes(filter.toLowerCase());
    const matchesTags =
      activeTagIds.length === 0 ||
      activeTagIds.some((id) => sound.tagIds?.includes(id));
    return matchesName && matchesTags;
  });

  const toggleTag = (id: number) =>
    setSelectedTagIds((prev) =>
      prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id],
    );

  return (
    <>
      <div className={styles.toolbar}>
        {full && (
          <HoverDropdown
            data-tour="add-sound-modal"
            triggerTour="add-sound"
            label={<PlusIcon className="icon fill" />}
            items={[
              {
                label: (
                  <div className="flex-gap">
                    <FolderIcon className="icon sml stroke" />
                    <span>From File</span>
                  </div>
                ),
                button: true,
                onClick: addSound,
              },
              {
                label: (
                  <div className="flex-gap">
                    <CircleIcon className="icon sml fill" />
                    <span>Record New</span>
                  </div>
                ),
                button: true,
                onClick: startRecord,
              },
              {
                label: (
                  <div className="flex-gap">
                    <TriangeIcon className="icon sml fill" />
                    <span>From YouTube</span>
                  </div>
                ),
                button: true,
                onClick: addYoutube,
              },
            ]}
          />
        )}

        <div className={styles.search}>
          <MagnifyGlassIcon className={`icon stroke ${styles.searchIcon}`} />
          <input
            type="search"
            placeholder="Search sounds…"
            // Inline so it beats the base input padding; leaves room for the icon.
            style={{ paddingLeft: 36 }}
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </div>

        {allTags.length > 0 && (
          <div className={styles.chips}>
            {allTags.map((tag) => (
              <button
                key={tag.id}
                className={`${styles.chip} ${activeTagIds.includes(tag.id) ? styles.on : ""}`}
                onClick={() => toggleTag(tag.id)}
                aria-pressed={activeTagIds.includes(tag.id)}
              >
                <span
                  className={styles.dot}
                  style={{ background: tag.color }}
                />
                {tag.name}
              </button>
            ))}
            {activeTagIds.length > 0 && (
              <button
                className={styles.clear}
                onClick={() => setSelectedTagIds([])}
              >
                Clear
              </button>
            )}
          </div>
        )}
      </div>

      {sounds.length === 0 ? (
        <div className={styles.empty}>
          <MusicNoteIcon className="icon fill" />
          <span>No sounds yet{full ? " — add one with the + button" : ""}</span>
        </div>
      ) : filteredSounds.length === 0 ? (
        <div className={styles.empty}>
          <MagnifyGlassIcon className="icon stroke" />
          <span>No sounds match your search</span>
        </div>
      ) : (
        <div className={styles.list}>
          {filteredSounds.map((s) => (
            <SoundLibraryItem
              key={s.id}
              sound={s}
              tags={allTags.filter((t) => s.tagIds?.includes(t.id))}
              playSound={playSound}
              stopSound={stopSound}
              onEdit={onEdit}
              onDelete={onDelete}
              onClick={onClick}
              full={full}
            />
          ))}
        </div>
      )}
    </>
  );
}
