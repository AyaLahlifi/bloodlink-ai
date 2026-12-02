
import { motion, useReducedMotion } from "motion/react";
import { MapPin } from "lucide-react";
import BloodGroupPill from "./BloodGroupPill";
import Button from "./Button";
import Card from "./Card";
import UrgencyBadge from "./UrgencyBadge";

/**
 * Carte d'un besoin en sang.
 * need : un besoin tel que renvoyé par GET /needs
 * onReserve : fonction appelée avec le besoin quand on clique sur « Réserver ».
 */
export default function NeedCard({ need, onReserve, className = "" }) {
  const reduceMotion = useReducedMotion();
  const pockets = need.quantity > 1 ? "poches recherchées" : "poche recherchée";

  return (
    <Card
      as={motion.article}
      whileHover={reduceMotion ? undefined : { y: -2 }}
      transition={{ duration: 0.15 }}
      className={`flex flex-col gap-4 transition-shadow hover:shadow-md ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <BloodGroupPill group={need.blood_group} size="lg" />
        <UrgencyBadge urgency={need.urgency} />
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="text-xl font-bold text-ink-900">
            {need.quantity} {pockets}
          </h3>
          <p className="mt-1 flex items-center gap-1 text-sm text-ink-500">
            <MapPin size={16} aria-hidden="true" />
            {need.city}
          </p>
        </div>

        {onReserve && (
          <Button
            size="sm"
            onClick={() => onReserve(need)}
            aria-label={`Réserver un créneau pour le besoin ${need.blood_group} à ${need.city}`}
          >
            Réserver
          </Button>
        )}
      </div>
    </Card>
  );
}
