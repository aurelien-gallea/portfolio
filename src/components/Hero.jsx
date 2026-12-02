import React, { useRef } from 'react';
import gsap from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { useGSAP } from '@gsap/react';
import { ArrowDown, ArrowRight } from 'lucide-react';
import DotField from './DotField';
import { scrollToSection } from './scroll';
import './Hero.css';

gsap.registerPlugin(useGSAP, SplitText);

const skills = [
  'Angular', 'React', 'ASP.NET', 'Développement IA', 'ChatGPT',
  'Claude', 'Gemini', 'Mistral', 'Workflows IA', 'Agents IA',
];

const Hero = () => {
  const root = useRef(null);

  useGSAP((context, contextSafe) => {
    const mm = gsap.matchMedia();

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      gsap.set('.hero-name', { autoAlpha: 0 });
      gsap.set('.hero-reveal', { autoAlpha: 0, y: 24, filter: 'blur(8px)' });
      gsap.set('.hero-portrait', { clipPath: 'circle(0% at 50% 50%)' });
      gsap.set('.hero-marquee', { autoAlpha: 0 });

      const start = contextSafe(() => {
        const split = SplitText.create('.hero-name', { type: 'chars,words', mask: 'words' });
        gsap.set('.hero-name', { autoAlpha: 1 });
        gsap.timeline({ defaults: { ease: 'expo.out' } })
          .from(split.chars, { yPercent: 110, duration: 1.3, stagger: 0.028 })
          .to('.hero-reveal', { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 1, stagger: 0.09 }, 0.45)
          .to('.hero-portrait', { clipPath: 'circle(75% at 50% 50%)', duration: 1.6, ease: 'expo.inOut' }, 0.15)
          .to('.hero-marquee', { autoAlpha: 1, duration: 1.2 }, 0.9);
      });

      // On attend les polices pour découper le titre, sans bloquer plus de 0,8 s
      Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 800))]).then(start);
    });

    // Le portrait s'incline doucement vers le curseur
    mm.add('(prefers-reduced-motion: no-preference) and (hover: hover)', () => {
      const rotX = gsap.quickTo('.hero-portrait-tilt', 'rotationX', { duration: 0.8, ease: 'power3.out' });
      const rotY = gsap.quickTo('.hero-portrait-tilt', 'rotationY', { duration: 0.8, ease: 'power3.out' });
      const onMove = (e) => {
        const nx = e.clientX / window.innerWidth - 0.5;
        const ny = e.clientY / window.innerHeight - 0.5;
        rotY(nx * 18);
        rotX(-ny * 18);
      };
      window.addEventListener('pointermove', onMove, { passive: true });
      return () => window.removeEventListener('pointermove', onMove);
    });
  }, { scope: root });

  return (
    <section id="bienvenue" className="hero" ref={root}>
      <DotField />
      <div className="hero-aura" aria-hidden="true" />

      <div className="container hero-content">
        <div className="hero-text">
          <h1 className="hero-name">Aurélien Gallea</h1>
          <p className="hero-role hero-reveal">
            Software Product Engineer <span aria-hidden="true">/</span> Forward Deployed Engineer
          </p>
          <p className="hero-intro hero-reveal">
            Spécialisé en <strong>Angular</strong>, <strong>React</strong>, <strong>ASP.NET</strong> et <strong>Développement IA</strong>.
            À l'aise avec divers modèles (<strong>ChatGPT</strong>, <strong>Claude</strong>, <strong>Gemini</strong>, <strong>Mistral</strong>) et
            passionné par les <strong>automatisations (Workflows & Agents IA)</strong>.
          </p>
          <div className="hero-actions hero-reveal">
            <a href="#projets" className="hero-btn hero-btn--primary" onClick={(e) => scrollToSection(e, 'projets')}>
              Voir mes projets <ArrowRight size={18} aria-hidden="true" />
            </a>
            <a href="#contact" className="hero-btn hero-btn--ghost" onClick={(e) => scrollToSection(e, 'contact')}>
              Me contacter
            </a>
          </div>
        </div>

        <div className="hero-image">
          <div className="hero-portrait-tilt">
            <div className="hero-portrait">
              <div className="hero-ring" aria-hidden="true" />
              <img src="./image/moi.png" alt="Aurélien Gallea" className="avatar" width="360" height="360" />
            </div>
          </div>
        </div>
      </div>

      <div className="hero-marquee" aria-label="Compétences">
        <div className="hero-marquee-track">
          {[0, 1].map((copy) => (
            <ul key={copy} aria-hidden={copy === 1 ? 'true' : undefined}>
              {skills.map((skill) => (
                <li key={skill}>{skill}</li>
              ))}
            </ul>
          ))}
        </div>
      </div>

      <a href="#projets" className="hero-scroll" onClick={(e) => scrollToSection(e, 'projets')} aria-label="Aller aux projets">
        <ArrowDown size={18} aria-hidden="true" />
      </a>
    </section>
  );
};

export default Hero;
