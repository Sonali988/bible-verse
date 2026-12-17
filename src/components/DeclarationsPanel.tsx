import { useState } from "react";
import type { DeclarationTopic } from "../lib/declarations";
import { CollapsiblePanel } from "./CollapsiblePanel";
import { ConfirmModal } from "./ConfirmModal";
import {
  DeclarationTopicModal,
  type DeclarationTopicDraft,
} from "./DeclarationTopicModal";

type Props = {
  topics: DeclarationTopic[];
  exportBusy: boolean;
  onCreateTopic: (draft: DeclarationTopicDraft) => void;
  onUpdateTopic: (topicId: string, draft: DeclarationTopicDraft) => void;
  onDeleteTopic: (topicId: string) => void;
  onAddToQueue: (topic: DeclarationTopic) => void | Promise<unknown>;
};

export function DeclarationsPanel({
  topics,
  exportBusy,
  onCreateTopic,
  onUpdateTopic,
  onDeleteTopic,
  onAddToQueue,
}: Props) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<DeclarationTopic | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeclarationTopic | null>(null);

  const closeModal = () => {
    setModalOpen(false);
    setEditing(null);
  };

  return (
    <>
      <CollapsiblePanel
        title="Declarations"
        subtitle="Topics saved for future services. Language and Service / Crusade mode follow the Edit card panel."
        badge={topics.length > 0 ? topics.length : undefined}
        defaultOpen
        className="saved-sections-panel saved-sections-panel--compact panel--sidebar declarations-panel"
      >
        <div className="saved-sections-panel__toolbar">
          <button
            type="button"
            className="btn btn--ghost btn--sm"
            disabled={exportBusy}
            onClick={() => {
              setEditing(null);
              setModalOpen(true);
            }}
          >
            New topic
          </button>
        </div>

        {topics.length === 0 ? (
          <p className="muted saved-sections-panel__empty">
            No declarations yet. Use <strong>New topic</strong> to paste a set of
            declarations in English, Hindi, or both.
          </p>
        ) : (
          <ul className="saved-sections-panel__list">
            {topics.map((topic) => (
              <li key={topic.id} className="saved-section-block">
                <div className="saved-section-block__inner declaration-topic">
                  <div className="saved-section-block__head saved-section-block__head--stacked">
                    <div className="declaration-topic__title">
                      <span className="saved-section-block__name" title={topic.name}>
                        {topic.name}
                      </span>
                      <span className="badge saved-section-block__count">
                        {topic.sentences.length}
                      </span>
                    </div>
                    <div className="saved-section-block__tools">
                      <button
                        type="button"
                        className="btn btn--sm"
                        disabled={exportBusy}
                        title="Add this topic's cards to the page queue"
                        onClick={() => void onAddToQueue(topic)}
                      >
                        Add to queue
                      </button>
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        disabled={exportBusy}
                        onClick={() => {
                          setEditing(topic);
                          setModalOpen(true);
                        }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn--ghost btn--sm"
                        disabled={exportBusy}
                        onClick={() => setDeleteTarget(topic)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </CollapsiblePanel>

      <DeclarationTopicModal
        open={modalOpen}
        topic={editing}
        onClose={closeModal}
        onSave={(draft) => {
          if (editing) onUpdateTopic(editing.id, draft);
          else onCreateTopic(draft);
          closeModal();
        }}
      />

      <ConfirmModal
        open={deleteTarget !== null}
        title="Delete topic"
        message={
          deleteTarget
            ? `Delete “${deleteTarget.name}” and its ${deleteTarget.sentences.length} declaration(s)? Cards already in the queue stay.`
            : ""
        }
        confirmLabel="Delete"
        cancelLabel="Keep"
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) onDeleteTopic(deleteTarget.id);
          setDeleteTarget(null);
        }}
      />
    </>
  );
}
