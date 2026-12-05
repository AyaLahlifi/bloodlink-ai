/**
 * Pied de page des pages publiques (maquette 1, bas de page).
 * Desktop : nom et mention à gauche, slogan à droite. Mobile (non dessiné) : les trois textes empilés.
 */
export default function Footer() {
  return (
    <footer className="bg-blood-800 px-5 py-5 lg:px-18">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="text-[17px] font-bold text-white">BloodLink AI</p>
          <p className="mt-1 text-[11px] text-blood-50">
            BloodLink AI · Prototype de démonstration · Données fictives
          </p>
        </div>
        <p className="text-xs text-blood-50">Le lien qui sauve des vies.</p>
      </div>
    </footer>
  );
}