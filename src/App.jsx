import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { applyMeta } from './seo/meta';
import { SmoothScroll } from './lib/scroll';
import { ThresholdProvider } from './ui/Threshold';
import Header from './ui/Header';
import Footer from './ui/Footer';
import MobileDock from './ui/MobileDock';
import Home from './pages/Home';
import Projects from './pages/Projects';
import Project from './pages/Project';
import Services from './pages/Services';
import Service from './pages/Service';
import Consultation from './pages/Consultation';
import NotFound from './pages/NotFound';

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => applyMeta(pathname), [pathname]);

  return (
    <SmoothScroll>
      <ThresholdProvider>
        <a className="skip" href="#main">
          Skip to content
        </a>
        <Header />
        <main id="main" key={pathname}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/projects" element={<Projects />} />
            <Route path="/projects/:category" element={<Projects />} />
            <Route path="/projects/:category/:slug" element={<Project />} />
            <Route path="/services" element={<Services />} />
            <Route path="/services/:slug" element={<Service />} />
            <Route path="/consultation" element={<Consultation />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </main>
        <Footer />
        <MobileDock />
      </ThresholdProvider>
    </SmoothScroll>
  );
}
