import '@fontsource-variable/mona-sans/wdth.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { isProgram, prepareProgram } from './lib/program'
import { StoreContext } from './state/context'
import { browserStorage, createStore } from './state/store'
import './styles/tokens.css'
import './styles/moods.css'
import './styles/base.css'

const store = createStore(browserStorage())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StoreContext value={store}>
      <App />
    </StoreContext>
  </StrictMode>,
)

if (isProgram) prepareProgram()

// Danach läuft FocusDesk auch ohne Netz und lässt sich wie eine App installieren.
if (import.meta.env.PROD && !isProgram && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {
      // Zum Beispiel im privaten Modus. Mit Netz läuft alles wie gewohnt.
    })
  })
}
