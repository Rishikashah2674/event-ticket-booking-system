import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

export default function MainLayout({ children }) {
  const { pathname } = useLocation();

  // Start each page at the top
  useEffect(() => {
    // jsdom (tests) does not implement scrolling
    if (/jsdom/i.test(window.navigator.userAgent)) return;
    window.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    <div className="flex min-h-screen flex-col bg-night text-snow">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  );
}
