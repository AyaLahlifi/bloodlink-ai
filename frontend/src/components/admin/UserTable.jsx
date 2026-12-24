import { Eye, Trash2, UserCog } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { formatDay } from "../../lib/format";
import BloodGroupPill from "../ui/BloodGroupPill";
import Button from "../ui/Button";
import Card from "../ui/Card";
import RoleBadge from "./RoleBadge";
import UserAvatar from "./UserAvatar";

// Cascade des lignes : mêmes valeurs que StockTable et NeedTable
const BODY_VARIANTS = { hidden: {}, visible: { transition: { staggerChildren: 0.05 } } };
const ROW_VARIANTS = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3, ease: [0.22, 1, 0.36, 1] } },
};

const COLUMNS = ["Utilisateur", "Rôle", "Centre", "Ville", "Groupe", "Inscrit le", "Actions"];

/**
 * Tableau des comptes (page Admin, desktop).
 * Affiche les comptes de GET /users tels quels (UserResource).
 * - users : les comptes à afficher (la page affichée, éventuellement filtrée par la recherche)
 * - currentUserId : id de l'admin connecté → sa ligne n'a que « Voir » (Laravel refuse le reste)
 * - meta : { current_page, last_page, total } renvoyé par Laravel
 * - onPageChange(page), onView(user), onEditRole(user), onDelete(user)
 */
export default function UserTable({
  users,
  currentUserId,
  meta,
  onPageChange,
  onView,
  onEditRole,
  onDelete,
  className = "",
}) {
  const reduceMotion = useReducedMotion();
  const page = meta?.current_page ?? 1;
  const lastPage = meta?.last_page ?? 1;
  const total = meta?.total ?? users.length;

  return (
    <Card as="section" aria-label="Liste des comptes" className={` overflow-hidden ${className}`}>
      {/* -mx-5 -mt-5 : le tableau va d'un bord à l'autre de la carte (Card a un padding p-5) */}
      <div className="-mx-5 -mt-5 overflow-x-auto">
        <table className="w-full text-left">
          <thead className="bg-page">
            <tr>
              {COLUMNS.map((column) => (
                <th
                  key={column}
                  scope="col"
                  className="px-5 py-3 text-xs font-medium whitespace-nowrap text-ink-500"
                >
                  {column}
                </th>
              ))}
            </tr>
          </thead>
          <motion.tbody
            variants={BODY_VARIANTS}
            initial={reduceMotion ? false : "hidden"}
            animate="visible"
          >
            {users.map((user) => {
              const isMe = user.id === currentUserId;
              const bloodGroup = user.donor_profile?.blood_group;

              return (
                <motion.tr
                  key={user.id}
                  variants={reduceMotion ? undefined : ROW_VARIANTS}
                  className="border-t border-line"
                >
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <UserAvatar name={user.name} />
                      <div className="min-w-0">
                        <p className="flex items-center gap-2 font-semibold text-ink-900">
                          <span className="truncate">{user.name}</span>
                          {isMe && (
                            <span className="rounded-full bg-page px-2 py-0.5 text-xs font-medium text-ink-500">
                              Vous
                            </span>
                          )}
                        </p>
                        <p className="truncate text-sm text-ink-500">{user.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3">
                    <RoleBadge role={user.role} />
                  </td>
                  <td className="px-5 py-3 text-sm whitespace-nowrap text-ink-900">
                    {user.center?.name ?? "—"}
                  </td>
                  <td className="px-5 py-3 text-sm whitespace-nowrap text-ink-500">
                    {user.city || "—"}
                  </td>
                  <td className="px-5 py-3">
                    {bloodGroup ? (
                      <BloodGroupPill group={bloodGroup} />
                    ) : (
                      <span className="text-sm text-ink-500">—</span>
                    )}
                  </td>
                  <td className="px-5 py-3 text-sm whitespace-nowrap text-ink-500">
                    {formatDay(user.created_at)}
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-1">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => onView(user)}
                        aria-label={`Voir le compte de ${user.name}`}
                        title="Voir"
                      >
                        <Eye aria-hidden="true" className="size-4" />
                      </Button>
                      {!isMe && (
                        <>
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => onEditRole(user)}
                            aria-label={`Modifier le rôle de ${user.name}`}
                            title="Modifier le rôle"
                          >
                            <UserCog aria-hidden="true" className="size-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onDelete(user)}
                            aria-label={`Supprimer le compte de ${user.name}`}
                            title="Supprimer"
                          >
                            <Trash2 aria-hidden="true" className="size-4" />
                          </Button>
                        </>
                      )}
                    </div>
                  </td>
                </motion.tr>
              );
            })}
          </motion.tbody>
        </table>
      </div>

      {/* Pied : total renvoyé par Laravel + pagination */}
      <div className="-mx-5 -mb-5 flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-4 text-sm text-ink-500">
        <span>
          {total} {total > 1 ? "comptes" : "compte"}
        </span>
        <nav aria-label="Pagination" className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
          >
            Précédent
          </Button>
          <span className="px-1 whitespace-nowrap">
            Page {page} / {lastPage}
          </span>
          <Button
            variant="secondary"
            size="sm"
            disabled={page >= lastPage}
            onClick={() => onPageChange(page + 1)}
          >
            Suivant
          </Button>
        </nav>
      </div>
    </Card>
  );
}