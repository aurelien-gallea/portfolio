import React, { useEffect } from 'react';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/inter';
import Header from './components/Header';
import Hero from './components/Hero';
import Projects from './components/Projects';
import Contact from './components/Contact';
import Footer from './components/Footer';

function App() {
  // Barre de défilement aux couleurs du portfolio, uniquement sur cette page
  useEffect(() => {
    document.documentElement.classList.add('portfolio');
    return () => document.documentElement.classList.remove('portfolio');
  }, []);

  return (
    <div className="app-container">
      <Header />
      <main>
        <Hero />
        <Projects />
        <Contact />
      </main>
      <Footer />
    </div>
  );
}

export default App;
