import { useMemo, useState } from "react";

import { libraryActions, useLibrary } from "../../store/library";
import { PRESET_COLORS } from "../../lib/colors";
import Modal from "../Modal/Modal";
import TagEditor, { type TagDraft } from "./TagEditor";

import PlusIcon from "../../icons/PlusIcon";
import PencilIcon from "../../icons/PencilIcon";
import TrashIcon from "../../icons/TrashIcon";
import MagnifyGlassIcon from "../../icons/MagnifyGlassIcon";
import TagIcon from "../../icons/TagIcon";

import styles from "./_styles/TagManager.module.css";

const soundsLabel = (n: number) => `${n} ${n === 1 ? "sound" : "sounds"}`;

export default function TagManager() {
  const tags = useLibrary((s) => s.tags);
  const sounds = useLibrary((s) => s.sounds);

  const [filter, setFilter] = useState("");
  const [draft, setDraft] = useState<TagDraft | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  // How many sounds use each tag.
  const counts = useMemo(() => {
    const map = new Map<number, number>();
    for (const sound of sounds) {
      for (const id of sound.tagIds ?? []) map.set(id, (map.get(id) ?? 0) + 1);
    }
    return map;
  }, [sounds]);

  const newTag = () => {
    // Start with a preset color no tag uses yet, so new tags stand apart.
    const used = new Set(tags.map((t) => t.color.toLowerCase()));
    const color =
      PRESET_COLORS.find((p) => !used.has(p.color))?.color ??
      PRESET_COLORS[0].color;
    setDraft({ name: "", color });
  };

  const saveDraft = async ({ id, ...fields }: TagDraft) => {
    const saved =
      id === undefined
        ? await libraryActions.addTag(fields)
        : await libraryActions.updateTag({ id, ...fields });
    if (saved) setDraft(null);
  };

  const deleting = tags.find((t) => t.id === deleteId);
  const deletingCount = deleting ? (counts.get(deleting.id) ?? 0) : 0;

  const query = filter.trim().toLowerCase();
  const visibleTags = tags.filter((t) => t.name.toLowerCase().includes(query));

  return (
    <>
      {draft && (
        <TagEditor
          draft={draft}
          onSave={saveDraft}
          onClose={() => setDraft(null)}
        />
      )}

      <Modal
        isOpen={deleting !== undefined}
        onClose={() => setDeleteId(null)}
        header={
          <>
            <TrashIcon className="icon stroke" />
            <h2>Delete tag</h2>
          </>
        }
        footer={
          <>
            <button className="ghost" onClick={() => setDeleteId(null)}>
              Cancel
            </button>
            <button
              className={`danger ${styles.deleteBtn}`}
              onClick={async () => {
                if (deleting) await libraryActions.deleteTag(deleting.id);
                setDeleteId(null);
              }}
            >
              Delete
            </button>
          </>
        }
      >
        {deleting && (
          <p className={styles.confirm}>
            Delete <strong>“{deleting.name}”</strong>?{" "}
            {deletingCount > 0
              ? `It will be removed from ${soundsLabel(deletingCount)} (${deletingCount === 1 ? "the sound isn't" : "the sounds aren't"} deleted).`
              : "No sounds use it."}
          </p>
        )}
      </Modal>

      <div className={styles.toolbar}>
        <div className={styles.search}>
          <MagnifyGlassIcon className={`icon stroke ${styles.searchIcon}`} />
          <input
            type="search"
            placeholder="Search tags…"
            // Inline so it beats the base input padding; leaves room for the icon.
            style={{ paddingLeft: 36 }}
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />
        </div>
        <button
          className="primary"
          onClick={newTag}
          data-tour="add-tag"
          aria-label="New tag"
        >
          <PlusIcon className="icon fill sml" />
          <span className={styles.newLabel}>New tag</span>
        </button>
      </div>

      {tags.length === 0 ? (
        <div className={styles.empty}>
          <TagIcon className="icon stroke lg" />
          <strong>No tags yet</strong>
          <span className="muted">
            Tags group your sounds so you can filter the library by them.
          </span>
        </div>
      ) : visibleTags.length === 0 ? (
        <div className={styles.empty}>
          <span className="muted">No tags match “{filter.trim()}”.</span>
        </div>
      ) : (
        <div className={styles.grid}>
          {visibleTags.map((tag) => (
            <div key={tag.id} className={styles.card}>
              <button
                className={styles.main}
                onClick={() => setDraft(tag)}
                aria-label={`Edit tag ${tag.name}`}
              >
                <span
                  className={styles.dot}
                  style={{ background: tag.color }}
                />
                <span
                  className={`truncate ${styles.name}`}
                  data-tooltip={tag.name}
                  data-tooltip-overflow
                >
                  {tag.name}
                </span>
                <span className={styles.count}>
                  {soundsLabel(counts.get(tag.id) ?? 0)}
                </span>
              </button>
              <div className={styles.actions}>
                <button
                  className={`icon-btn ghost ${styles.action}`}
                  onClick={() => setDraft(tag)}
                  data-tooltip="Edit"
                  aria-label={`Edit tag ${tag.name}`}
                >
                  <PencilIcon className="icon fill" />
                </button>
                <button
                  className={`icon-btn danger ${styles.action}`}
                  onClick={() => setDeleteId(tag.id)}
                  data-tooltip="Delete"
                  aria-label={`Delete tag ${tag.name}`}
                >
                  <TrashIcon className="icon stroke" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
