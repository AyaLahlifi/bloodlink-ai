
import { BellRing, CalendarCheck, Send } from "lucide-react";

const STEPS = [
  { icon: Send, title: "Publier", text: "Le centre publie un besoin." },
  {
    icon: BellRing,
    title: "Être alerté",
    text: "Vous recevez l’alerte qui vous concerne.",
  },
  {
    icon: CalendarCheck,
    title: "Réserver",
    text: "Vous choisissez un créneau.",
  },
];

export default function HowItWorks() {
  return (
    <section
      aria-labelledby="geste-titre"
      className="bg-white px-5 pt-6 pb-16 lg:px-18"
    >
      <h2
        id="geste-titre"
        className="text-[26px] leading-tight font-bold text-ink-900"
      >
        Un geste simple. Un impact vital.
      </h2>

      <ol className="mt-6 grid gap-6 lg:grid-cols-3 lg:gap-10">
        {STEPS.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex items-start gap-4">
            <span
              aria-hidden="true"
              className="flex size-10.5 shrink-0 items-center justify-center rounded-xl bg-blood-50 text-blood-600"
            >
              <Icon size={20} />
            </span>
            <div>
              <h3 className="text-[15px] font-semibold text-ink-900">
                {title}
              </h3>
              <p className="mt-1 text-xs text-ink-500">{text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
