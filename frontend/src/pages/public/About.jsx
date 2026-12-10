import { useEffect } from "react";
import {
  BellRing,
  CalendarCheck,
  CalendarDays,
  ChevronDown,
  ClipboardList,
  Droplets,
  Heart,
  HeartHandshake,
  LayoutDashboard,
  MapPin,
  MessageSquareWarning,
  Send,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  UserCheck,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import HeroIllustration from "../../components/home/HeroIllustration";
import FadeIn from "../../components/motion/FadeIn";
import Stagger, { StaggerItem } from "../../components/motion/Stagger";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";

// Lien « Voir les besoins » : section des besoins de l'accueil (même cible que la navbar)
const NEEDS_LINK = { pathname: "/", hash: "#besoins" };

// Contour visible au clavier (FRONTEND.md : focus-visible visible)
const FOCUS =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blood-600";

// Le problème (cahier des charges, § 2)
const PROBLEMS = [
  {
    icon: MessageSquareWarning,
    title: "Des besoins urgents difficiles à diffuser",
    text: "Quand les informations sont dispersées entre plusieurs outils, un besoin urgent peut tarder à atteindre les bonnes personnes.",
  },
  {
    icon: MapPin,
    title: "Peu de visibilité pour les donneurs",
    text: "Les donneurs ne savent pas toujours quels groupes sanguins sont recherchés, ni où et quand se présenter.",
  },
  {
    icon: ClipboardList,
    title: "Un suivi compliqué pour les centres",
    text: "Suivre les stocks, les demandes publiées et les réponses des donneurs demande du temps lorsque tout n'est pas réuni au même endroit.",
  },
];

// Comment fonctionne BloodLink (parcours réel : stock → besoin → alerte → rendez-vous)
const STEPS = [
  {
    icon: Send,
    title: "Publier un besoin",
    text: "Le responsable du centre met à jour ses stocks par groupe sanguin et publie une demande urgente : groupe, quantité, délai et lieu.",
  },
  {
    icon: BellRing,
    title: "Informer les donneurs concernés",
    text: "La plateforme alerte automatiquement les donneurs éligibles : même groupe sanguin, même ville et délai depuis le dernier don respecté.",
  },
  {
    icon: CalendarCheck,
    title: "Réserver un rendez-vous",
    text: "Le donneur choisit un créneau proposé par le centre. Le centre confirme le rendez-vous et le donneur en est informé.",
  },
];

// Avantages : uniquement des fonctionnalités présentes dans l'application
const DONOR_BENEFITS = [
  { icon: MapPin, text: "Les besoins en sang de votre ville, pour votre groupe sanguin." },
  { icon: BellRing, text: "Des alertes dans l'application quand un besoin correspond à votre profil." },
  { icon: CalendarCheck, text: "La réservation d'un créneau en quelques clics, et l'annulation tant que le rendez-vous est à venir." },
  { icon: UserCheck, text: "Votre éligibilité au don affichée dans votre espace." },
];

const CENTER_BENEFITS = [
  { icon: Droplets, text: "Les stocks suivis par groupe sanguin, avec des seuils d'alerte." },
  { icon: Send, text: "La publication d'une demande urgente, avec le nombre de donneurs éligibles alertés." },
  { icon: CalendarDays, text: "Les rendez-vous du centre à confirmer ou à annuler, pour le responsable et le personnel médical." },
  { icon: LayoutDashboard, text: "Un tableau de bord qui réunit stocks, demandes, rendez-vous et alertes." },
  { icon: TrendingUp, text: "Des prévisions de la demande sur 3 jours et le signalement des risques de pénurie." },
];

// FAQ : réponses fondées sur le fonctionnement réel de l'application
const FAQ = [
  {
    question: "Qui peut créer un compte ?",
    answer:
      "Toute personne peut créer un compte depuis la page d'inscription : ce compte est toujours un compte donneur. L'administrateur attribue ensuite les autres rôles (responsable de centre, personnel médical) et rattache ces comptes à leur centre.",
  },
  {
    question: "Qui reçoit une alerte quand un besoin est publié ?",
    answer:
      "Un donneur est alerté s'il a activé les alertes, s'il a déjà donné au moins une fois, si son groupe sanguin correspond à celui demandé, s'il habite la ville de la demande, s'il a l'âge requis, si le délai depuis son dernier don est respecté à la date limite de la demande, et s'il n'a pas déjà été alerté pour cette demande.",
  },
  {
    question: "Comment réserver un rendez-vous ?",
    answer:
      "Depuis votre espace donneur, cliquez sur « Réserver » sous un besoin, puis choisissez un créneau libre proposé par le centre. Vous devez être éligible à la date du créneau, et un seul rendez-vous à venir est possible à la fois. Votre rendez-vous reste « en attente » jusqu'à sa confirmation par le centre.",
  },
  {
    question: "Puis-je annuler un rendez-vous ?",
    answer:
      "Oui, tant que le rendez-vous est à venir, depuis la page « Mes rendez-vous ». Le centre peut aussi confirmer ou annuler un rendez-vous : vous en êtes informé par une notification.",
  },
  {
    question: "Comment suis-je prévenu ?",
    answer:
      "Par les notifications de l'application : alertes de besoin, confirmation ou annulation de rendez-vous. Dans ce prototype, il n'y a pas d'envoi par SMS ni par e-mail.",
  },
  {
    question: "Les données affichées sont-elles réelles ?",
    answer:
      "Non. BloodLink AI est un prototype de démonstration : les comptes, les stocks, les demandes et les créneaux sont fictifs. Les règles d'éligibilité utilisent des valeurs de démonstration, à faire valider par des professionnels avant tout usage réel.",
  },
];

/** Titre de section : sur-titre rouge + titre (même style que l'accueil). */
function SectionHeading({ id, eyebrow, title, text }) {
  return (
    <div className="max-w-2xl">
      <p className="text-[11px] font-bold text-blood-600 uppercase">{eyebrow}</p>
      <h2 id={id} className="mt-2 text-[26px] leading-tight font-bold text-ink-900">
        {title}
      </h2>
      {text && <p className="mt-3 text-ink-500">{text}</p>}
    </div>
  );
}

/** Pastille d'icône rouge (même style que HowItWorks). */
function IconBadge({ icon: Icon }) {
  return (
    <span
      aria-hidden="true"
      className="flex size-10.5 shrink-0 items-center justify-center rounded-xl bg-blood-50 text-blood-600"
    >
      <Icon size={20} />
    </span>
  );
}

/** Carte d'avantages (donneurs ou centres). */
function BenefitCard({ id, icon: Icon, title, items }) {
  return (
    <Card
      as="section"
      aria-labelledby={id}
      className="h-full space-y-5 transition-shadow duration-200 hover:shadow-md motion-reduce:transition-none"
    >
      <div className="flex items-center gap-3">
        <IconBadge icon={Icon} />
        <h3 id={id} className="text-lg font-semibold text-ink-900">
          {title}
        </h3>
      </div>
      <ul className="space-y-3">
        {items.map(({ icon: ItemIcon, text }) => (
          <li key={text} className="flex items-start gap-3 text-sm text-ink-900">
            <ItemIcon aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-blood-600" />
            {text}
          </li>
        ))}
      </ul>
    </Card>
  );
}

/**
 * Page « À propos » (publique) : /a-propos.
 * Contenu tiré du cahier des charges et du fonctionnement réel de l'application :
 * aucune statistique, coordonnée ou fonctionnalité inventée. Aucun appel à l'API.
 * Section IA : uniquement ce qui est disponible (prévisions et risques de pénurie, US11).
 */
export default function About() {
  const navigate = useNavigate();

  // Arrivée depuis le pied de page : on commence en haut de la page
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  return (
    <main>
      {/* 1. Hero */}
      <section aria-labelledby="about-title" className="px-5 pt-7 pb-13 lg:px-18 lg:pt-10">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <FadeIn className="max-w-xl">
            <p className="flex items-center gap-2 text-[11px] font-bold text-blood-600 uppercase">
              <HeartHandshake size={16} aria-hidden="true" className="hidden lg:block" />
              À propos de BloodLink AI
            </p>

            <h1
              id="about-title"
              className="mt-5 text-[32px] leading-[1.125] font-bold text-ink-900 lg:text-5xl"
            >
              BloodLink AI : coordonner les dons de sang, au bon moment.
            </h1>

            <p className="mt-6 text-base text-ink-500">
              BloodLink AI réunit dans une même plateforme les donneurs et les centres de transfusion
              sanguine : suivi des stocks, publication des besoins urgents, alertes ciblées et prise de
              rendez-vous, avec une aide de l'intelligence artificielle pour anticiper la demande.
            </p>

            <div className="mt-4 flex flex-col gap-3 lg:flex-row">
              <Button icon={Heart} onClick={() => navigate("/register")}>
                Devenir donneur
              </Button>
              <Button variant="secondary" onClick={() => navigate(NEEDS_LINK)}>
                Voir les besoins
              </Button>
            </div>
          </FadeIn>

          <HeroIllustration className="mx-auto lg:mx-0 lg:mr-11" />
        </div>
      </section>

      {/* 2. Le problème */}
      <section aria-labelledby="problem-title" className="bg-white px-5 py-14 lg:px-18">
        <SectionHeading
          id="problem-title"
          eyebrow="Le problème"
          title="Coordonner un don de sang, c'est réunir les bonnes informations au bon moment."
          text="Le sang est nécessaire lors d'interventions chirurgicales, d'urgences ou de traitements réguliers. Pour organiser les collectes, les centres doivent connaître leurs stocks, signaler leurs besoins et contacter les donneurs susceptibles de se présenter."
        />

        <Stagger className="mt-8 grid gap-5 lg:grid-cols-3">
          {PROBLEMS.map(({ icon, title, text }) => (
            <StaggerItem key={title} className="h-full">
              <Card className="h-full space-y-3">
                <IconBadge icon={icon} />
                <h3 className="text-[15px] font-semibold text-ink-900">{title}</h3>
                <p className="text-sm text-ink-500">{text}</p>
              </Card>
            </StaggerItem>
          ))}
        </Stagger>
      </section>

      {/* 3. Comment fonctionne BloodLink ? */}
      <section aria-labelledby="steps-title" className="px-5 py-14 lg:px-18">
        <SectionHeading
          id="steps-title"
          eyebrow="Le fonctionnement"
          title="Comment fonctionne BloodLink ?"
          text="Un parcours simple, du stock du centre jusqu'au rendez-vous du donneur."
        />

        <ol className="mt-8 grid gap-5 lg:grid-cols-3">
          {STEPS.map(({ icon, title, text }, index) => (
            <li key={title}>
              <Card className="relative h-full space-y-3 overflow-hidden">
                <span
                  aria-hidden="true"
                  className="absolute top-4 right-5 text-4xl font-extrabold text-blood-50"
                >
                  {index + 1}
                </span>
                <IconBadge icon={icon} />
                <h3 className="text-[15px] font-semibold text-ink-900">
                  <span className="sr-only">Étape {index + 1} : </span>
                  {title}
                </h3>
                <p className="text-sm text-ink-500">{text}</p>
              </Card>
            </li>
          ))}
        </ol>
      </section>

      {/* 4. Les avantages */}
      <section aria-labelledby="benefits-title" className="bg-white px-5 py-14 lg:px-18">
        <SectionHeading
          id="benefits-title"
          eyebrow="Les avantages"
          title="Une plateforme utile aux donneurs comme aux centres."
        />

        <div className="mt-8 grid gap-5 lg:grid-cols-2">
          <BenefitCard id="benefits-donors" icon={Heart} title="Pour les donneurs" items={DONOR_BENEFITS} />
          <BenefitCard
            id="benefits-centers"
            icon={Droplets}
            title="Pour les centres de transfusion"
            items={CENTER_BENEFITS}
          />
        </div>
      </section>

      {/* 5. L'intelligence artificielle (fonctionnalités disponibles : US11) */}
      <section aria-labelledby="ai-title" className="bg-sky-50 px-5 py-14 lg:px-18">
        <SectionHeading
          id="ai-title"
          eyebrow="L'intelligence artificielle"
          title="Une IA au service d'une tâche concrète : anticiper."
          text="L'IA aide les responsables de centre à anticiper la demande et à repérer les risques de pénurie. Elle signale, le responsable décide."
        />

        <div className="mt-8 grid gap-5 lg:grid-cols-2">
          <Card className="space-y-3">
            <IconBadge icon={TrendingUp} />
            <h3 className="text-[15px] font-semibold text-ink-900">Prévoir la demande</h3>
            <p className="text-sm text-ink-500">
              À partir de l'historique des demandes de chaque groupe sanguin, un modèle de prévision
              (TimesFM) estime la demande des 3 prochains jours. Si le service de prévision est
              indisponible, une prévision simplifiée, basée sur la moyenne des 7 derniers jours, prend
              le relais.
            </p>
          </Card>

          <Card className="space-y-3">
            <IconBadge icon={Sparkles} />
            <h3 className="text-[15px] font-semibold text-ink-900">Repérer les risques de pénurie</h3>
            <p className="text-sm text-ink-500">
              Quand la demande prévue risque de dépasser le stock disponible d'un groupe, la plateforme
              le signale au responsable sous forme de suggestion. Le responsable la valide ou la
              rejette.
            </p>
          </Card>
        </div>

        <div className="mt-5 flex items-start gap-3 rounded-card border border-line bg-white p-5">
          <ShieldCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-blood-600" />
          <div className="space-y-1 text-sm">
            <p className="font-semibold text-ink-900">Les décisions restent humaines.</p>
            <p className="text-ink-500">
              L'IA ne décide jamais si une personne est apte à donner son sang et ne détermine pas la
              compatibilité transfusionnelle : ces règles restent fixées dans l'application. Le
              responsable du centre garde la décision finale, et aucune donnée personnelle (nom,
              téléphone, e-mail) n'est transmise au service de prévision.
            </p>
          </div>
        </div>
      </section>

      {/* 6. FAQ */}
      <section aria-labelledby="faq-title" className="bg-white px-5 py-14 lg:px-18">
        <SectionHeading id="faq-title" eyebrow="Questions fréquentes" title="Vous avez une question ?" />

        <div className="mt-8 max-w-3xl space-y-3">
          {FAQ.map(({ question, answer }) => (
            <details
              key={question}
              className="group rounded-card border border-line bg-white px-5 py-4 shadow-sm open:shadow-md"
            >
              <summary
                className={`flex cursor-pointer list-none items-center justify-between gap-4 rounded-lg font-semibold text-ink-900 [&::-webkit-details-marker]:hidden ${FOCUS}`}
              >
                {question}
                <ChevronDown
                  aria-hidden="true"
                  className="size-5 shrink-0 text-blood-600 transition-transform group-open:rotate-180 motion-reduce:transition-none"
                />
              </summary>
              <p className="mt-3 text-sm text-ink-500">{answer}</p>
            </details>
          ))}
        </div>
      </section>

      {/* 7. Section finale */}
      <section aria-labelledby="cta-title" className="bg-blood-800 px-5 py-14 lg:px-18">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-xl">
            <h2 id="cta-title" className="text-[26px] leading-tight font-bold text-white">
              Le lien qui sauve des vies.
            </h2>
            <p className="mt-3 text-blood-50">
              Rejoignez BloodLink AI pour être alerté des besoins de votre ville, ou consultez dès
              maintenant les besoins publiés par les centres.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              to="/register"
              className={`inline-flex items-center justify-center gap-2 rounded-lg bg-white px-4 py-3 text-sm font-semibold text-blood-600 transition-colors hover:bg-blood-50 motion-reduce:transition-none ${FOCUS}`}
            >
              <Heart aria-hidden="true" className="size-4" />
              Devenir donneur
            </Link>
            <Link
              to={NEEDS_LINK}
              className={`inline-flex items-center justify-center rounded-lg border border-white px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10 motion-reduce:transition-none ${FOCUS}`}
            >
              Voir les besoins
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}