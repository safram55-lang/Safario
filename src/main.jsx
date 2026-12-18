import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import './style.css';

class AppErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { error: null, componentStack: '' };
    this.handleGlobalError = (event) => {
      const error = event.error instanceof Error
        ? event.error
        : new Error(event.message || 'Neznámá chyba JavaScriptu');
      console.error('SAFARIO window error:', error);
      this.setState({ error, componentStack: 'window.error' });
    };
    this.handleUnhandledRejection = (event) => {
      const error = event.reason instanceof Error
        ? event.reason
        : new Error(String(event.reason ?? 'Nezachycené odmítnutí Promise'));
      console.error('SAFARIO unhandled rejection:', error);
      this.setState({ error, componentStack: 'unhandledrejection' });
    };
  }

  componentDidMount() {
    window.addEventListener('error', this.handleGlobalError);
    window.addEventListener('unhandledrejection', this.handleUnhandledRejection);
  }

  componentWillUnmount() {
    window.removeEventListener('error', this.handleGlobalError);
    window.removeEventListener('unhandledrejection', this.handleUnhandledRejection);
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('SAFARIO startup error:', error, info);
    this.setState({ componentStack: info?.componentStack || '' });
  }

  render() {
    if (this.state.error) {
      return (
        <main style={{minHeight:'100vh',display:'grid',placeItems:'center',padding:24,background:'#080e19',color:'#f4f0e8',fontFamily:'system-ui'}}>
          <section style={{width:'min(100%,560px)',padding:28,border:'1px solid #6b4c42',borderRadius:16,background:'#142236'}}>
            <h1 style={{marginTop:0,color:'#f0d99f'}}>SAFARIO se nepodařilo spustit</h1>
            <p>Aplikace zachytila chybu při načítání. Zobrazuji ji místo prázdné obrazovky.</p>
            <pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',padding:12,borderRadius:8,background:'#0b1421',color:'#f2a4a4',fontSize:12}}>{String(this.state.error?.message || this.state.error)}</pre>
            <details style={{margin:'12px 0',textAlign:'left'}}>
              <summary style={{cursor:'pointer',color:'#e4c27e'}}>Technické podrobnosti chyby</summary>
              <pre style={{whiteSpace:'pre-wrap',overflowWrap:'anywhere',maxHeight:280,overflow:'auto',padding:12,borderRadius:8,background:'#0b1421',color:'#cbd5e1',fontSize:11}}>{[this.state.error?.stack || 'Stack trace není dostupný.', this.state.componentStack ? '\\nReact / browser context:\\n' + this.state.componentStack : ''].join('\\n')}</pre>
            </details>
            <button type="button" onClick={() => window.location.reload()} style={{padding:'11px 16px',border:0,borderRadius:8,background:'#c6a567',color:'#101827',fontWeight:700,cursor:'pointer'}}>Zkusit znovu</button>
          </section>
        </main>
      );
    }
    return this.props.children;
  }
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </React.StrictMode>
);

// Check for a new web version whenever SAFARIO is opened or returns to the foreground.
// A newly installed service worker takes control and the page reloads once automatically.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  let refreshing = false;

  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (refreshing) return;
    refreshing = true;
    window.location.reload();
  });

  window.addEventListener('load', async () => {
    try {
      const registration = await navigator.serviceWorker.register(
        `${import.meta.env.BASE_URL}sw.js`,
        { updateViaCache: 'none' }
      );
      await registration.update();
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') registration.update().catch(() => {});
      });
    } catch {
      // SAFARIO remains usable if update checking is temporarily unavailable.
    }
  });
}
