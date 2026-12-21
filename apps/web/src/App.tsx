import { useEffect, useState, createContext, useContext } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import Home from './pages/Home';
import Inventory from './pages/Inventory';
import VehicleDetail from './pages/VehicleDetail';
import About from './pages/About';
import Contact from './pages/Contact';
import { api, type Settings } from './lib/api';

const SettingsContext = createContext<Settings | null>(null);
export const useSettings = () => useContext(SettingsContext);

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior }); }, [pathname]);
  return null;
}

export default function App() {
  const [settings, setSettings] = useState<Settings | null>(null);
  useEffect(() => {
    api.settings().then((r) => setSettings(r.settings)).catch(() => setSettings(null));
  }, []);

  return (
    <SettingsContext.Provider value={settings}>
      <div className="flex min-h-screen flex-col">
        <ScrollToTop />
        <Header settings={settings} />
        <main className="flex-1">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/cars" element={<Inventory />} />
            <Route path="/featured" element={<Inventory featured />} />
            <Route path="/cars/:slug" element={<VehicleDetail />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
        <Footer settings={settings} />
      </div>
    </SettingsContext.Provider>
  );
}

function NotFound() {
  return (
    <div className="container-x py-24 text-center">
      <p className="font-display text-6xl text-accent">404</p>
      <h1 className="mt-3 font-display text-3xl">الصفحة غير موجودة</h1>
      <p className="mt-2 text-muted">الرابط اللي بتدور عليه مش موجود أو اتغير.</p>
      <a href="/" className="btn-accent mt-6">الرجوع للرئيسية</a>
    </div>
  );
}
