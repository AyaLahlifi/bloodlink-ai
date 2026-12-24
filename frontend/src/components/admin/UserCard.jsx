import { Eye, Trash2, UserCog } from "lucide-react";
import { formatDay } from "../../lib/format";
import BloodGroupPill from "../ui/BloodGroupPill";
import Button from "../ui/Button";
import Card from "../ui/Card";
import RoleBadge from "./RoleBadge";
import UserAvatar from "./UserAvatar";

/**
 * Carte d'un compte (page Admin, mobile). Mêmes données et mêmes règles que UserTable.
 * - user : un compte de GET /users, affiché tel quel (UserResource)
 * - currentUserId : id de l'admin connecté → sa carte n'a que « Voir » (Laravel refuse le reste)
 * - onView(user), onEditRole(user), onDelete(user)
 * La cascade d'apparition est faite par la page avec Stagger / StaggerItem (étape 5).
 */
export default function UserCard({ user, currentUserId, onView, onEditRole, onDelete }) {
  const isMe = user.id === currentUserId;
  const bloodGroup = user.donor_profile?.blood_group;

  return (
    <Card as="article" aria-label={`Compte de ${user.name}`}>
      {/* Identité */}
      <div className="flex items-center gap-3">
        <UserAvatar name={user.name} />
        <div className="min-w-0">
          <p className="flex items-center gap-2 font-semibold text-ink-900">
            <span className="truncate">{user.name}</span>
            {isMe && (
              <span className="shrink-0 rounded-full bg-page px-2 py-0.5 text-xs font-medium text-ink-500">
                Vous
              </span>
            )}
          </p>
          <p className="truncate text-sm text-ink-500">{user.email}</p>
        </div>
      </div>

      {/* Rôle, groupe sanguin (donneur) et centre */}
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <RoleBadge role={user.role} />
        {bloodGroup && <BloodGroupPill group={bloodGroup} />}
        {user.center?.name && <span className="text-sm text-ink-900">{user.center.name}</span>}
      </div>

      <dl className="mt-3 space-y-1 text-sm">
        <div className="flex gap-2">
          <dt className="text-ink-500">Ville :</dt>
          <dd className="text-ink-900">{user.city || "—"}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="text-ink-500">Inscrit le :</dt>
          <dd className="text-ink-900">{formatDay(user.created_at)}</dd>
        </div>
      </dl>

      {/* Actions : boutons avec texte, plus faciles à toucher que des icônes seules */}
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <Button variant="secondary" size="sm" onClick={() => onView(user)}>
          <span className="inline-flex items-center gap-1.5">
            <Eye aria-hidden="true" className="size-4" />
            Voir
          </span>
        </Button>
        {!isMe && (
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onEditRole(user)}
              aria-label={`Modifier le rôle de ${user.name}`}
            >
              <span className="inline-flex items-center gap-1.5">
                <UserCog aria-hidden="true" className="size-4" />
                Rôle
              </span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => onDelete(user)}
              aria-label={`Supprimer le compte de ${user.name}`}
            >
              <span className="inline-flex items-center gap-1.5">
                <Trash2 aria-hidden="true" className="size-4" />
                Supprimer
              </span>
            </Button>
          </>
        )}
      </div>
    </Card>
  );
}