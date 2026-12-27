/** Benachrichtigung des Betriebssystems. Am Handy geht das nur über den Service Worker. */
export function notify(title: string, body: string): void {
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return
  const icon = `${import.meta.env.BASE_URL}icon-192.png`
  const direct = () => {
    try {
      new Notification(title, { body, icon })
    } catch {
      // Chrome auf Android ohne Service Worker. Der Hinweis in der Seite reicht dann.
    }
  }
  if (!('serviceWorker' in navigator)) return direct()
  navigator.serviceWorker
    .getRegistration()
    .then((worker) => (worker ? worker.showNotification(title, { body, icon, tag: 'focusdesk-timer' }) : direct()))
    .catch(direct)
}
