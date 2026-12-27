import styles from './Brand.module.css'

/** Die Sonne geht hinter der Tischkante auf. */
export function Brand() {
  return (
    <p className={styles.brand}>
      <svg viewBox="0 0 32 32" aria-hidden>
        <path d="M6.5 20.5a9.5 9.5 0 0 1 19 0z" fill="var(--focus)" />
        <path d="M3.5 25.5h25" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" />
      </svg>
      FocusDesk
    </p>
  )
}
