/**
 * Carte blanche à bords arrondis (14 px), utilisée partout :
 * besoins, tableau des stocks, formulaire « Publier une demande »…
 * as : la balise HTML à utiliser ("div" par défaut, "section", "article"…)
 */
export default function Card({ as: Tag = "div", className = "", children, ...props }) {
  return (
    <Tag
      className={`rounded-card border border-line bg-white p-6 shadow-sm ${className}`}
      {...props}
    >
      {children}
    </Tag>
  );
}