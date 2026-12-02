import React from 'react';

const Footer = () => {
  return (
    <footer style={{
      padding: '2rem 0',
      borderTop: '1px solid var(--line)',
      color: 'var(--text-muted)',
      fontSize: '0.9rem',
    }}>
      <div className="container" style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
        <span>© {new Date().getFullYear()} Aurélien Gallea</span>
        <span>Fait main avec React &amp; GSAP</span>
      </div>
    </footer>
  );
};
export default Footer;
