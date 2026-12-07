
import { useEffect, useId, useRef } from "react";
import { motion, useReducedMotion } from "motion/react";
import { X } from "lucide-react";

/**
 * Fenêtre par-dessus la page (ex. « Modifier le stock »).
 * open : true pour l'ouvrir, false pour la fermer.
 * onClose : appelée quand l'utilisateur ferme la fenêtre.
 * title : titre affiché en haut.
 * footer : les boutons du bas (ex. Annuler / Enregistrer), facultatif.
 * closeDisabled : empêche la fermeture pendant une opération.
 *
 * La balise HTML <dialog> gère le focus clavier et son retour
 * au bouton d'origine.
 */
export default function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  closeDisabled = false,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const reduceMotion = useReducedMotion();

  // Synchronise la balise <dialog> avec la prop open
  useEffect(() => {
    const dialog = dialogRef.current;

    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  // Ferme la fenêtre uniquement si la fermeture est autorisée
  const close = () => {
    if (closeDisabled) return;
    dialogRef.current?.close();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={onClose}
      onCancel={(event) => {
        if (closeDisabled) event.preventDefault();
      }}
      onClick={(event) => {
        // Fermer uniquement si on clique sur le fond gris
        if (event.target === dialogRef.current) close();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md bg-transparent p-0 backdrop:bg-ink-900/40"
    >
      {open && (
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 8, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-card bg-white p-6 shadow-xl"
        >
          <div className="flex items-start justify-between gap-4">
            <h2 id={titleId} className="text-xl font-bold text-ink-900">
              {title}
            </h2>

            <button
              type="button"
              onClick={close}
              disabled={closeDisabled}
              aria-label="Fermer"
              className="rounded-lg p-1 text-ink-500 hover:bg-page hover:text-ink-900 focus-visible:outline-2 focus-visible:outline-blood-600 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <X size={20} aria-hidden="true" />
            </button>
          </div>

          <div className="mt-4 text-ink-900">{children}</div>

          {footer && (
            <div className="mt-6 flex flex-wrap justify-end gap-3">
              {footer}
            </div>
          )}
        </motion.div>
      )}
    </dialog>
  );
}
