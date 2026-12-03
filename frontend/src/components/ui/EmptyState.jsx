
import Button from "./Button";

/**
 * Message affiché quand une liste est vide (au lieu d'une zone blanche).
 * icon : une icône lucide-react (ex. Inbox)
 * title : "Aucune demande pour le moment"
 * description : explication courte (facultative)
 * actionLabel + onAction : bouton facultatif pour proposer la suite (ex. « Publier une demande »)
 */
export default function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  className = "",
}) {
  return (
    <div
      className={`flex flex-col items-center gap-3 rounded-card border border-dashed border-line bg-white px-6 py-10 text-center ${className}`}
    >
      {Icon && (
        <div className="flex size-14 items-center justify-center rounded-full bg-blood-50 text-blood-600">
          <Icon size={26} aria-hidden="true" />
        </div>
      )}

      <h3 className="text-lg font-bold text-ink-900">{title}</h3>

      {description && (
        <p className="max-w-sm text-sm text-ink-500">{description}</p>
      )}

      {actionLabel && onAction && (
        <Button size="sm" onClick={onAction} className="mt-2">
          {actionLabel}
        </Button>
      )}
    </div>
  );
}
