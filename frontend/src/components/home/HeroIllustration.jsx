import heroGoutte from "../../assets/hero-goutte.svg";

/**
 * Illustration de l'en-tête de l'accueil (maquettes 1 et 2), exportée telle quelle de Figma.
 * Le SVG contient déjà la goutte, les cercles et les deux étiquettes « Chaque don compte »
 * et « Un lien près de vous ».
 * Taille : 440 px de large maximum (sa taille réelle, celle de la maquette desktop),
 * et toute la largeur disponible sur un écran plus étroit, sans jamais se déformer.
 * Un seul fichier pour desktop et mobile (décision D19).
 */
export default function HeroIllustration({ className = "" }) {
  return (
    <img
      src={heroGoutte}
      alt="Goutte de sang avec une croix médicale, et les messages « Chaque don compte » et « Un lien près de vous »"
      width={440}
      height={300}
      className={`h-auto w-full max-w-110 ${className}`}
    />
  );
}