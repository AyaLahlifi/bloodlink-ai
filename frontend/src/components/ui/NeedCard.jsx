import { motion, useReducedMotion } from "motion/react";
import { MapPin, Share2 } from "lucide-react";
import { toast } from "sonner";
import BloodGroupPill from "./BloodGroupPill";
import Button from "./Button";
import Card from "./Card";
import UrgencyBadge from "./UrgencyBadge";

export default function NeedCard({
  need,
  onReserve,
  canBook = true,
  className = "",
}) {
  const reduceMotion = useReducedMotion();

  const pockets =
    need.quantity > 1 ? "poches recherchées" : "poche recherchée";

  const handleShare = async () => {
    const url = `${window.location.origin}/besoins`;

    const message =
      `BloodLink - Besoin urgent de sang\n` +
      `Groupe sanguin : ${need.blood_group}\n` +
      `Ville : ${need.city}\n` +
      `Quantité : ${need.quantity} ${pockets}\n\n` +
      `Consultez les besoins en sang : ${url}`;

    try {
      if (navigator.share) {
        await navigator.share({
          title: "Besoin de sang - BloodLink",
          text: message,
          url,
        });
        return;
      }

      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(message);
        toast.success("Lien et informations copiés.");
        return;
      }

      toast.error("Le partage n'est pas disponible sur ce navigateur.");
    } catch (error) {
      if (error?.name !== "AbortError") {
        toast.error("Impossible de partager ce besoin.");
      }
    }
  };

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

          <p className="mt-1 flex items-center gap-1 text-xs text-ink-500">
            <MapPin size={16} aria-hidden="true" />
            {need.city}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-t border-line pt-3">
        {canBook && onReserve && (
          <Button
            size="sm"
            onClick={() => onReserve(need)}
            aria-label={`Réserver un créneau pour le besoin ${need.blood_group} à ${need.city}`}
          >
            Réserver
          </Button>
        )}

        <Button
          size="sm"
          variant="secondary"
          icon={Share2}
          onClick={handleShare}
          aria-label={`Partager le besoin ${need.blood_group} à ${need.city}`}
        >
          Partager
        </Button>
      </div>
    </Card>
  );
}
