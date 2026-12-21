import React, { Suspense, lazy } from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'

// Admin panel alohida chunk: oddiy tashrif buyuruvchiga yuklanmaydi.
const Admin = lazy(() => import('./Admin'))
import './App.css'

// PWA: HTTPS hostingda service worker ro‘yxatdan o‘tkaziladi.
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((error) => {
      console.error('PWA service worker registration failed:', error)
    })
  })
}

const path = window.location.pathname

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    {path === '/admin' ? (
      <Suspense fallback={<div className="site-loading-indicator" role="status">Admin panel yuklanmoqda...</div>}>
        <Admin />
      </Suspense>
    ) : <App />}
  </React.StrictMode>,
)
