import React, { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';
import { Mail, Linkedin } from 'lucide-react';
import './Contact.css';

gsap.registerPlugin(useGSAP, ScrollTrigger);

const Contact = () => {
  const email = 'aurelien.gallea@gmail.com';
  const root = useRef(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      // fromTo avec une arrivée explicite : la transition CSS sur transform
      // faussait la position finale lue par gsap.from (bouton décalé).
      // clearProps rend ensuite la main au CSS (effet de survol).
      gsap.fromTo('.contact-btn', { autoAlpha: 0, y: 24 }, {
        autoAlpha: 1,
        y: 0,
        duration: 1,
        ease: 'expo.out',
        stagger: 0.1,
        clearProps: 'transform,opacity,visibility',
        scrollTrigger: { trigger: '.contact-section', start: 'top 80%' },
      });
    });
  }, { scope: root });

  return (
    <section id="contact" className="contact-section" ref={root}>
      <div className="contact-glow" aria-hidden="true" />
      <div className="container contact-actions">
        <a href={`mailto:${email}?subject=Prise%20de%20contact`} className="contact-btn contact-btn--primary">
          <Mail size={20} aria-hidden="true" />
          <span>Envoyer un e-mail</span>
        </a>

        <a
          href="https://linkedin.com/in/aurelien-gallea"
          target="_blank"
          rel="noopener noreferrer"
          className="contact-btn contact-btn--ghost"
        >
          <Linkedin size={20} aria-hidden="true" />
          <span>LinkedIn</span>
        </a>
      </div>
    </section>
  );
};

export default Contact;
