// Le site utilise un HashRouter : un lien "#projets" changerait la route.
// On fait défiler jusqu'à la section à la main, sans toucher à l'URL.
export function scrollToSection(event, id) {
  event.preventDefault();
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!id) {
    window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    return;
  }
  document.getElementById(id)?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
}
