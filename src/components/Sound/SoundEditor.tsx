import { useState } from "react";
import { Icon } from "@iconify/react";

import SoundClipEditor from "./SoundClipEditor";
import IconPicker from "../Icon/IconPicker";
import Modal from "../Modal/Modal";
import ColorSwatches from "../ColorSwatches";
import HotkeyField from "../Hotkey/HotkeyField";

import MusicNoteIcon from "../../icons/MusicNoteIcon";
import PencilIcon from "../../icons/PencilIcon";

import styles from "../../styles/SoundEditor.module.css";

type Props = {
  sound: Sound;
  allTags: Tag[];
  blob: Blob;
  playSound: (sound: Sound) => void;
  stopSound: () => void;
  onSave: (data: Sound) => void;
  onClose: () => void;
};

const DEFAULT_COLOR = "#ffffff";

// Edits a copy of a sound; nothing is stored until Save. Mounted per sound,
// so the copy never needs re-syncing from props.
export default function SoundEditor({
  sound,
  allTags,
  blob,
  playSound,
  stopSound,
  onSave,
  onClose,
}: Props) {
  const [draft, setDraft] = useState<Sound>({
    ...sound,
    tagIds: sound.tagIds ?? [],
  });
  const [pickingIcon, setPickingIcon] = useState(false);

  const update = (patch: Partial<Sound>) =>
    setDraft((prev) => ({ ...prev, ...patch }));

  const save = () =>
    onSave({ ...draft, name: draft.name.trim() || sound.name });

  const toggleTag = (id: number) =>
    update({
      tagIds: draft.tagIds?.includes(id)
        ? draft.tagIds.filter((t) => t !== id)
        : [...(draft.tagIds ?? []), id],
    });

  const color = draft.color ?? DEFAULT_COLOR;

  return (
    <>
      <Modal
        isOpen
        onClose={onClose}
        header={
          <>
            <MusicNoteIcon className="icon fill" />
            <h2>Edit sound</h2>
          </>
        }
        footer={
          <>
            <button className="ghost" onClick={onClose}>
              Cancel
            </button>
            <button className="primary" onClick={save}>
              Save
            </button>
          </>
        }
      >
        <div className={styles.editor}>
          <div className={styles.identity}>
            <button
              className={styles.iconPreview}
              data-tooltip="Change icon"
              aria-label="Change icon"
              onClick={() => setPickingIcon(true)}
            >
              {draft.icon ? (
                <Icon icon={draft.icon} className="icon" style={{ color }} />
              ) : (
                <MusicNoteIcon className="icon fill" style={{ fill: color }} />
              )}
              <span className={styles.iconBadge} aria-hidden>
                <PencilIcon className="icon fill" />
              </span>
            </button>
            <div className={styles.identityFields}>
              <input
                className={styles.nameInput}
                aria-label="Name"
                value={draft.name}
                onChange={(e) => update({ name: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === "Enter") save();
                }}
              />
              <div className={styles.iconActions}>
                <button className="ghost" onClick={() => setPickingIcon(true)}>
                  {draft.icon ? "Change icon" : "Choose icon"}
                </button>
                {draft.icon && (
                  <button
                    className="ghost"
                    onClick={() => update({ icon: undefined })}
                  >
                    Use default icon
                  </button>
                )}
              </div>
            </div>
          </div>

          <div className={styles.row}>
            <span className={styles.label}>Color</span>
            <ColorSwatches
              value={color}
              onChange={(c) => update({ color: c })}
            />
          </div>

          <div className={styles.row}>
            <span className={styles.label}>Hotkey</span>
            <HotkeyField
              ownerId={`sound:${sound.id}`}
              value={draft.hotkey}
              onChange={(hotkey) => update({ hotkey })}
            />
          </div>

          <div className={styles.row}>
            <span className={styles.label}>Tags</span>
            {allTags.length > 0 ? (
              <div className={styles.tags}>
                {allTags.map((t) => {
                  const on = !!draft.tagIds?.includes(t.id);
                  return (
                    <button
                      key={t.id}
                      className={`${styles.tag} ${on ? styles.tagOn : ""}`}
                      aria-pressed={on}
                      onClick={() => toggleTag(t.id)}
                    >
                      <span
                        className={styles.dot}
                        style={{ background: t.color }}
                      />
                      {t.name}
                    </button>
                  );
                })}
              </div>
            ) : (
              <span className={`muted ${styles.none}`}>
                No tags yet. Create some in the Tags tab.
              </span>
            )}
          </div>

          <section className={styles.section}>
            <h3>Trim & volume</h3>
            <SoundClipEditor
              blob={blob}
              sound={sound}
              playSound={(s) => playSound({ ...draft, ...s, id: sound.id })}
              stopSound={stopSound}
              onChange={(data) => update(data)}
            />
          </section>
        </div>
      </Modal>

      {pickingIcon && (
        <IconPicker
          value={draft.icon}
          color={color}
          onSelect={(name) => {
            update({ icon: name });
            setPickingIcon(false);
          }}
          onClose={() => setPickingIcon(false)}
        />
      )}
    </>
  );
}
