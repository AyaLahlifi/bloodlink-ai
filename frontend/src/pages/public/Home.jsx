import { useEffect } from "react";
import { useReducedMotion } from "motion/react";
import { Heart, HeartHandshake } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import HeroIllustration from "../../components/home/HeroIllustration";
import HowItWorks from "../../components/home/HowItWorks";
import UrgentNeeds from "../../components/home/UrgentNeeds";
import Button from "../../components/ui/Button";

/**
 * Page d'accueil (maquettes 1 et 2).
 * 1. Hero : mention, titre, sous-titre, boutons, illustration.
 * 2. Besoins urgents (API, rôles) : UrgentNeeds.
 * 3. « Un geste simple » : HowItWorks.
 * La navbar et le pied de page sont fournis par le PublicLayout.
 */
export default function Home() {
  const navigate = useNavigate();
  const { hash, key } = useLocation();
  const reduceMotion = useReducedMotion();

  // Lien « Besoins » de la navbar (/#besoins) et bouton « Voir les besoins urgents » :
  // on fait défiler jusqu'à la section des besoins (React Router ne le fait pas tout seul).
  useEffect(() => {
    if (hash !== "#besoins") return;
    document
      .getElementById("besoins")
      ?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  }, [hash, key, reduceMotion]);

  return (
    <main>
      {/* 1. Hero */}
      <section className="px-5 pt-7 pb-13 lg:px-18 lg:pt-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <p className="flex items-center gap-2 text-[11px] font-bold text-blood-600 uppercase">
              <HeartHandshake size={16} aria-hidden="true" className="hidden lg:block" />
              Solidarité locale, impact vital
            </p>

            <h1 className="mt-5 text-[32px] leading-[1.125] font-bold text-ink-900 lg:text-5xl">
              Un don, une vie.
              <br />
              Coordonnons-nous.
            </h1>

            <p className="mt-6 text-base text-ink-500">
              Consultez les besoins en sang de votre ville et réservez un créneau en quelques
              clics.
            </p>

            <div className="mt-4 flex flex-col gap-3 lg:flex-row">
              <Button icon={Heart} onClick={() => navigate("/register")}>
                Devenir donneur
              </Button>
              <Button variant="secondary" onClick={() => navigate({ hash: "#besoins" })}>
                Voir les besoins urgents
              </Button>
            </div>
          </div>

          <HeroIllustration className="mx-auto lg:mx-0 lg:mr-11" />
        </div>
      </section>

      {/* 2. Besoins urgents */}
      <UrgentNeeds />

      {/* 3. Un geste simple */}
      <HowItWorks />
    </main>
  );
}