import React, { useEffect, useState } from 'react';
import { scrollToSection } from './scroll';
import './Header.css';

const Header = () => {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className={`header${scrolled ? ' header--scrolled' : ''}`}>
      <div className="container header-content">
        <a href="#" className="logo" onClick={(e) => scrollToSection(e)}>
          Aurélien Gallea<span className="logo-dot" aria-hidden="true">.</span>
        </a>
        <nav aria-label="Navigation principale">
          <ul>
            <li><a href="#projets" onClick={(e) => scrollToSection(e, 'projets')}>Projets</a></li>
            <li><a href="#contact" onClick={(e) => scrollToSection(e, 'contact')}>Contact</a></li>
          </ul>
        </nav>
      </div>
    </header>
  );
};
export default Header;
