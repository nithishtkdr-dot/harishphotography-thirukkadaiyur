import { useCallback, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { MotionConfig } from 'framer-motion';
import { Preloader } from './components/Preloader';
import { CustomCursor } from './components/CustomCursor';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { AboutSection } from './components/AboutSection';
import { ServicesSection } from './components/ServicesSection';
import { PortfolioSection } from './components/PortfolioSection';
import { GalleryPage } from './components/GalleryPage';
import { ContactSection } from './components/ContactSection';
import { Footer } from './components/Footer';
import { FloatingCallButton } from './components/FloatingCallButton';
import { PackagesSection } from './components/PackagesSection';
import { GalleryCategory } from './data/media';
import { useReducedMotionPref } from './hooks/useReducedMotionPref';
import { AdminPanel } from './components/AdminPanel';

gsap.registerPlugin(ScrollTrigger);

export function App() {
  const [preloaderDone, setPreloaderDone] = useState(false);
  const [showGallery, setShowGallery] = useState(
    () =>
      window.location.pathname.replace(/\/+$/, '').endsWith('/gallery') ||
      window.location.hash === '#gallery'
  );
  const [showAdmin, setShowAdmin] = useState(
    () =>
      window.location.pathname.replace(/\/+$/, '').endsWith('/admin') ||
      window.location.hash === '#admin'
  );
  const [activeGalleryCategory, setActiveGalleryCategory] = useState<GalleryCategory>('All');
  const [selectedEventType, setSelectedEventType] = useState<string>('Wedding Photography');
  const lenisRef = useRef<Lenis | null>(null);
  const reducedMotion = useReducedMotionPref();

  useEffect(() => {
    const handleLocationChange = () => {
      setShowGallery(
        window.location.pathname.replace(/\/+$/, '').endsWith('/gallery') ||
          window.location.hash === '#gallery'
      );
      setShowAdmin(
        window.location.pathname.replace(/\/+$/, '').endsWith('/admin') ||
          window.location.hash === '#admin'
      );
    };

    window.addEventListener('hashchange', handleLocationChange);
    window.addEventListener('popstate', handleLocationChange);
    return () => {
      window.removeEventListener('hashchange', handleLocationChange);
      window.removeEventListener('popstate', handleLocationChange);
    };
  }, []);

  useEffect(() => {
    if (reducedMotion) return;

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);

    const updateTicker = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(updateTicker);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(updateTicker);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [reducedMotion]);

  const scrollToSection = useCallback(
    (targetId: string) => {
      const el = document.getElementById(targetId);
      if (!el) return;

      if (lenisRef.current && !reducedMotion) {
        lenisRef.current.scrollTo(el, { offset: -72, duration: 1.15 });
      } else {
        el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
      }
    },
    [reducedMotion]
  );

  const handleBackToTop = useCallback(() => {
    if (lenisRef.current && !reducedMotion) {
      lenisRef.current.scrollTo(0, { duration: 1.2 });
    } else {
      window.scrollTo({ top: 0, behavior: reducedMotion ? 'auto' : 'smooth' });
    }
  }, [reducedMotion]);

  const openGallery = () => {
    setShowGallery(true);
    if (window.location.hash !== '#gallery') {
      window.location.hash = 'gallery';
    }
  };

  const closeAdmin = () => {
    setShowAdmin(false);
    if (window.location.hash === '#admin') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  };

  if (showAdmin) {
    return <AdminPanel onBack={closeAdmin} />;
  }

  if (showGallery) {
    return (
      <>
        <GalleryPage />
        <FloatingCallButton />
      </>
    );
  }
  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-[#F3E8D9] text-[#171310] relative">
        <CustomCursor />
        {!preloaderDone && <Preloader onComplete={() => setPreloaderDone(true)} />}

        <Navbar onNavigate={scrollToSection} />

        <main>
          <Hero
            ready={preloaderDone}
            onExplore={openGallery}
            onBook={() => scrollToSection('contact')}
          />

          <AboutSection onBook={() => scrollToSection('contact')} />

          <PackagesSection />

          <ServicesSection />

          <PortfolioSection
            activeCategory={activeGalleryCategory}
            onSelectCategory={setActiveGalleryCategory}
            onOpenGallery={openGallery}
          />

          <ContactSection
            selectedEventType={selectedEventType}
            onEventTypeChange={setSelectedEventType}
          />
        </main>

        <Footer onNavigate={scrollToSection} onBackToTop={handleBackToTop} />
        <FloatingCallButton />
      </div>
    </MotionConfig>
  );
}

export default App;
