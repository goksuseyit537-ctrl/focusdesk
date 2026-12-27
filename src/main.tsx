import '@fontsource-variable/hanken-grotesk/wght.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import { StoreContext } from './state/context'
import { browserStorage, createStore } from './state/store'
import './styles/tokens.css'
import './styles/base.css'

const store = createStore(browserStorage())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StoreContext value={store}>
      <App />
    </StoreContext>
  </StrictMode>,
)
