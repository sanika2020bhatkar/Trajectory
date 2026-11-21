import { useEffect, useState } from 'react'

const stations = ['Saved', 'Applied', 'In progress', 'Interview', 'Offer', 'Hired']

function App() {
  const [dark, setDark] = useState(false)

  // Put or remove the "dark" class on <html>, which switches every colour token.
  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark)
  }, [dark])

  return (
      <div className="min-h-screen bg-page text-ink">
        <header className="border-b border-line">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-4">
            <div className="flex items-center gap-2.5">
              <svg width="34" height="34" viewBox="0 0 34 34" fill="none" aria-hidden="true">
                <path
                    d="M4 28 C 10 10, 22 6, 30 8"
                    className="stroke-muted"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeDasharray="2 5"
                />
                <circle cx="30" cy="8" r="4" className="fill-accent" />
              </svg>
              <span className="font-display text-2xl font-extrabold">trajectory</span>
            </div>
            <button
                type="button"
                onClick={() => setDark(!dark)}
                className="h-11 rounded-full border border-line px-4 text-sm font-medium hover:bg-surface"
            >
              {dark ? 'Light mode' : 'Dark mode'}
            </button>
          </div>
        </header>

        <main className="mx-auto flex max-w-6xl flex-col gap-10 px-6 py-12">
          <section className="flex flex-col gap-4">
            <p className="text-muted">Step F1 · the project is running</p>
            <h1 className="font-display text-5xl font-extrabold leading-none tracking-tight sm:text-7xl">
              <span className="text-accent">15</span> applications in flight.
            </h1>
            <div className="flex flex-wrap items-center gap-3">
              <button
                  type="button"
                  className="h-13 rounded-full bg-button px-6 font-semibold text-on-button"
              >
                + Add application
              </button>
              <span className="inline-flex h-8 items-center rounded-full border border-line-strong px-3.5 text-sm">
              Applied
            </span>
              <span className="inline-flex h-8 items-center rounded-full bg-accent-soft px-3.5 text-sm font-semibold text-accent-text">
              Interview
            </span>
            </div>
          </section>

          <section className="rounded-card bg-block p-8 text-on-block">
            <h2 className="font-display text-2xl font-bold">Your route</h2>
            <ol className="mt-6 grid grid-cols-3 gap-4 sm:grid-cols-6">
              {stations.map((name, i) => (
                  <li key={name} className="flex flex-col items-center gap-3 text-center">
                <span
                    className={
                      i >= 3
                          ? 'size-6 rounded-full bg-accent'
                          : 'size-6 rounded-full border-[3px] border-on-block-muted'
                    }
                />
                    <span className="text-sm">{name}</span>
                  </li>
              ))}
            </ol>
          </section>

          <section className="grid gap-4 sm:grid-cols-3">
            {['Cards use bg-surface', 'Details use bg-surface-2', 'Lines use border-line'].map((text) => (
                <div key={text} className="rounded-card bg-surface p-6">
                  <span className="mb-3 block size-10 rounded-xl bg-surface-2" />
                  <p className="font-medium">{text}</p>
                </div>
            ))}
          </section>
        </main>
      </div>
  )
}

export default App