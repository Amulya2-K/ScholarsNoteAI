import { useState } from "react";
import { Highlighter, Trash2 } from "lucide-react";
import { addNote, deleteNote } from "../../services/api";

export default function NotesPanel({ notebookId, notes, setNotes }) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const submit = async (e) => {
    e.preventDefault();
    if (!text.trim() || busy) return;
    setBusy(true);
    setError("");
    try {
      const note = await addNote(notebookId, text.trim());
      setNotes((prev) => [note, ...prev]);
      setText("");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const remove = async (id) => {
    try {
      await deleteNote(notebookId, id);
      setNotes((prev) => prev.filter((n) => n._id !== id));
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="notes-workspace">
      <form className="add-note-form" onSubmit={submit}>
        <input
          type="text"
          placeholder="Write a personal study note…"
          value={text}
          maxLength={4000}
          onChange={(e) => setText(e.target.value)}
        />
        <button type="submit" disabled={busy}>
          {busy ? "Saving…" : "Add Note"}
        </button>
      </form>
      {error && <p className="sn-error">{error}</p>}

      <div className="notes-list">
        {notes.length === 0 && <p className="sn-muted">No notes yet. Notes are saved to your account.</p>}
        {notes.map((note) => (
          <div key={note._id} className="personal-note-card">
            <Highlighter size={16} color="#7566bd" />
            <p>{note.text}</p>
            <button className="sn-icon-btn" onClick={() => remove(note._id)} aria-label="Delete note">
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
