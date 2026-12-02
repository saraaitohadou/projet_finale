import { useEffect, useId, useRef } from "react";

export default function ConfirmDialog({ title, children, confirmLabel = "Confirmer", tone = "danger", busy, onConfirm, onCancel }) {
  const ref = useRef(null);
  const titleId = useId();

  useEffect(() => {
    const el = ref.current;
    el.showModal();
    return () => el.open && el.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className="dialog"
      aria-labelledby={titleId}
      onCancel={onCancel}
      onClick={(e) => e.target === ref.current && onCancel()}
    >
      <h2 id={titleId}>{title}</h2>
      <div className="dialog-body">{children}</div>
      <div className="dialog-actions">
        <button type="button" className="btn" onClick={onCancel} disabled={busy}>Annuler</button>
        <button
          type="button"
          className={`btn ${tone === "primary" ? "btn-primary" : "btn-danger"}`}
          onClick={onConfirm}
          disabled={busy}
        >
          {busy ? "Un instant..." : confirmLabel}
        </button>
      </div>
    </dialog>
  );
}
