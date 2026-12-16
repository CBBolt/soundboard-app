import { useState } from "react";

import Modal from "../Modal/Modal";
import ColorSwatches from "../ColorSwatches";
import PlusIcon from "../../icons/PlusIcon";
import PencilIcon from "../../icons/PencilIcon";

import styles from "./_styles/TagManager.module.css";

// A tag being added (no id yet) or edited.
export type TagDraft = { id?: number; name: string; color: string };

type Props = {
  draft: TagDraft;
  onSave: (draft: TagDraft) => void;
  onClose: () => void;
};

export default function TagEditor({ draft, onSave, onClose }: Props) {
  const [name, setName] = useState(draft.name);
  const [color, setColor] = useState(draft.color);

  const isNew = draft.id === undefined;
  const trimmed = name.trim();
  const save = () => {
    if (trimmed) onSave({ ...draft, name: trimmed, color });
  };

  return (
    <Modal
      isOpen
      onClose={onClose}
      header={
        <>
          {isNew ? (
            <PlusIcon className="icon fill" />
          ) : (
            <PencilIcon className="icon fill" />
          )}
          <h2>{isNew ? "New tag" : "Edit tag"}</h2>
        </>
      }
      footer={
        <>
          <button className="ghost" onClick={onClose}>
            Cancel
          </button>
          <button className="primary" onClick={save} disabled={!trimmed}>
            {isNew ? "Create" : "Save"}
          </button>
        </>
      }
    >
      <div className={styles.editor}>
        <label className={styles.field}>
          <span className={styles.label}>Name</span>
          <input
            autoFocus
            value={name}
            placeholder="Tag name"
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") save();
            }}
          />
        </label>

        <div className={styles.field}>
          <span className={styles.label}>Color</span>
          <ColorSwatches value={color} onChange={setColor} />
        </div>

        <div className={styles.field}>
          <span className={styles.label}>Preview</span>
          <span className={styles.previewChip}>
            <span className={styles.dot} style={{ background: color }} />
            <span className="truncate">{trimmed || "Tag name"}</span>
          </span>
        </div>
      </div>
    </Modal>
  );
}
