import { useEffect } from 'react';
import { BrowserRouter, HashRouter, Route, Routes, useLocation } from 'react-router-dom';
import { isTauriDesktop, openExternalUrl } from './lib/tauri';
import { FreshStartModal } from './components/ui/FreshStartModal';
import { Footer } from './components/layout/Footer';
import { Header } from './components/layout/Header';
import { AddSiteModal } from './components/sites/AddSiteModal';
import { ToastContainer } from './components/ui/ToastContainer';
import { BookTabProvider } from './context/BookTabContext';
import { About } from './routes/About';
import { CategoryPage } from './routes/CategoryPage';
import { Home } from './routes/Home';
import { MyPage } from './routes/MyPage';
import { NotFound } from './routes/NotFound';
import { SiteDetail } from './routes/SiteDetail';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

const isFileProtocol =
  typeof window !== 'undefined' && window.location.protocol === 'file:';

function ExternalLinkInterceptor() {
  useEffect(() => {
    if (!isTauriDesktop()) return;
    const onClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest('a[href]') as HTMLAnchorElement | null;
      if (!anchor) return;
      const href = anchor.getAttribute('href') ?? '';
      if (
        (anchor.target === '_blank' || href.startsWith('http://') || href.startsWith('https://')) &&
        (href.startsWith('http://') || href.startsWith('https://'))
      ) {
        e.preventDefault();
        void openExternalUrl(href);
      }
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, []);
  return null;
}

export function App() {
  const Router = isFileProtocol ? HashRouter : BrowserRouter;

  return (
    <BookTabProvider>
      <Router>
        <ScrollToTop />
        <ExternalLinkInterceptor />
        <div className="min-h-screen flex flex-col bg-[var(--bt-bg)] text-[var(--bt-text)]">
          <a href="#main-content" className="skip-link">
            Skip to content
          </a>
          <Header />
          <main id="main-content" className="flex-1">
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/about" element={<About />} />
              <Route path="/category/:id" element={<CategoryPage />} />
              <Route path="/site/:slug" element={<SiteDetail />} />
              <Route path="/my" element={<MyPage />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </main>
          <Footer />
          <AddSiteModal />
          <FreshStartModal />
          <ToastContainer />
        </div>
      </Router>
    </BookTabProvider>
  );
}

export default App;
