import logo from './assets/logo.png'

// Page de départ : elle confirme que React, Tailwind et les couleurs du design system fonctionnent.
// À remplacer par le routeur (src/routes/AppRouter.jsx) dès la première vraie page.
function App() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 px-6 text-center">
      <img src={logo} alt="BloodLink AI" className="w-32" />
      <h1 className="text-4xl font-extrabold text-ink-900">
        Un don, une vie. <span className="text-blood-600">Coordonnons-nous.</span>
      </h1>
      <p className="max-w-md text-ink-500">
        Le squelette du frontend est prêt. La suite est décrite dans docs/FRONTEND.md.
      </p>
      <span className="rounded-card bg-ok-50 px-4 py-2 text-sm font-semibold text-ok-700">
        React + Vite + Tailwind : OK
      </span>
    </main>
  )
}

export default App
