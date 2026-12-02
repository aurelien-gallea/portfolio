import React, { useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { useGSAP } from '@gsap/react';
import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import './Projects.css';

gsap.registerPlugin(useGSAP, ScrollTrigger, SplitText);

const projectsData = [
  {
    id: 18,
    title: 'Commande du jour',
    link: '/commande-du-jour/',
    image: './image/commande-du-jour.svg',
  },
  {
    id: 15,
    title: 'Mon Budget',
    link: '/budget/',
    image: './image/budget.svg',
  },
  {
    id: 16,
    title: 'Thermique ou électrique ?',
    link: '/thermique-vs-electrique/',
    image: './image/thermique-vs-electrique.svg',
  },
  {
    id: 14,
    title: 'Zombie Rules',
    link: '/survival-game/',
    image: './image/zombie-rules.jpg',
  },
  {
    id: 17,
    title: 'Zelda like 2D (en cours de dev)',
    link: '/zelda-2d/',
    image: './image/zelda-2d.svg',
  },
  {
    id: 13,
    title: 'CineTech',
    link: '/cinetech-react/',
    image: './image/cinetech.jpg',
  },
  {
    id: 8,
    title: 'Pokémon Finder',
    link: '/pkmnfinder/',
    image: './image/pikachu.avif',
  },
  {
    id: 12,
    title: 'DanyPiano',
    link: 'https://danypiano.fr',
    image: './image/danypiano.jpg',
  },
  {
    id: 1,
    title: 'Le Pendu',
    link: 'https://eclatdevweb.github.io/projet-passerelle-1/',
    image: './image/pendu.png',
  }
];

// La lueur suit le curseur à l'intérieur de la carte
const trackPointer = (e) => {
  const rect = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
  e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
};

const ProjectCard = ({ project }) => {
  const external = project.link.startsWith('http');
  const content = (
    <>
      <div className="project-image-container">
        <img src={project.image} alt="" className="project-img" loading="lazy" />
      </div>
      <div className="project-info">
        <h4>{project.title}</h4>
        <ArrowUpRight className="project-arrow" size={20} aria-hidden="true" />
      </div>
    </>
  );

  if (external) {
    return (
      <a href={project.link} target="_blank" rel="noreferrer" className="project-card" onPointerMove={trackPointer}>
        {content}
        <span className="visually-hidden"> (nouvel onglet)</span>
      </a>
    );
  }

  return (
    <Link to={project.link} className="project-card" onPointerMove={trackPointer}>
      {content}
    </Link>
  );
};

const Projects = () => {
  const root = useRef(null);

  useGSAP((context, contextSafe) => {
    const mm = gsap.matchMedia();
    mm.add('(prefers-reduced-motion: no-preference)', () => {
      document.fonts.ready.then(contextSafe(() => {
        const split = SplitText.create('.section-header h2', { type: 'chars', mask: 'chars' });
        gsap.from(split.chars, {
          yPercent: 100,
          duration: 1.1,
          ease: 'expo.out',
          stagger: 0.035,
          scrollTrigger: { trigger: '.section-header', start: 'top 85%' },
        });
      }));

      gsap.from('.section-header .section-sub', {
        autoAlpha: 0,
        y: 16,
        duration: 1,
        ease: 'expo.out',
        delay: 0.25,
        scrollTrigger: { trigger: '.section-header', start: 'top 85%' },
      });

      gsap.set('.project-card', { autoAlpha: 0, y: 60, scale: 0.96 });
      ScrollTrigger.batch('.project-card', {
        start: 'top 92%',
        once: true,
        onEnter: (cards) => gsap.to(cards, {
          autoAlpha: 1,
          y: 0,
          scale: 1,
          duration: 1.1,
          ease: 'expo.out',
          stagger: 0.08,
          overwrite: true,
        }),
      });
    });
  }, { scope: root });

  return (
    <section id="projets" className="projects-section" ref={root}>
      <div className="container">
        <div className="section-header">
          <h2>Créations</h2>
          <div className="section-sub">
            <h3>Découvrez quelques-uns de mes projets</h3>
            <span className="project-count">{projectsData.length} projets</span>
          </div>
        </div>

        <div className="projects-grid">
          {projectsData.map((project) => (
            <ProjectCard key={project.id} project={project} />
          ))}
        </div>
      </div>
    </section>
  );
};

export default Projects;
