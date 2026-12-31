import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

const slides = [
  { label: 'Skin care', category: 'skincare', artwork: '/beaura-skin-banner.webp', title: 'Make care a daily ritual', description: 'Find cleansers, moisturizers, and oils for your skin type.' },
  { label: 'Hair care', category: 'haircare', artwork: '/beaura-hair-banner.webp', title: 'A simpler hair routine', description: 'Browse hair care by type and concern.' },
  { label: 'Beard care', category: 'beardcare', artwork: '/beaura-beard-banner.webp', title: 'Care for your beard', description: 'Explore beard oil and find the right fit for your routine.' }
];

function BannerTitle({ title, active }) {
  let letterIndex = 0;
  return (
    <h2 aria-label={title}>
      {title.split(' ').map((word, index) => (
        <span aria-hidden="true" key={index}>
          {index > 0 && ' '}
          <span className="be-headline-word">
            {[...word].map((letter, position) => (
              <span key={position} className={active ? 'be-headline-letter' : undefined}
                style={{ '--letter-delay': `${letterIndex++ * 48}ms` }}>{letter}</span>
            ))}
          </span>
        </span>
      ))}
    </h2>
  );
}

export default function HomeHeroCarousel() {
  const track = useRef(null);
  const carousel = useRef(null);
  const [introReady, setIntroReady] = useState(false);
  const [active, setActive] = useState(0);

  function goTo(index) {
    const element = track.current;
    const next = (index + slides.length) % slides.length;
    element.scrollTo({ left: element.clientWidth * next });
  }

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const timer = setInterval(() => {
      const region = carousel.current;
      if (document.hidden || reducedMotion.matches || region.matches(':hover, :focus-within')) return;
      const { top, bottom } = region.getBoundingClientRect();
      if (bottom <= 0 || top >= window.innerHeight) return;
      const element = track.current;
      element.scrollTo({ left: element.clientWidth * ((active + 1) % slides.length) });
    }, 3000);
    return () => clearInterval(timer);
  }, [active]);

  return (
    <div ref={carousel} className="be-width be-hero-carousel" role="region" aria-roledescription="carousel" aria-label="Explore BeAura">
      <div className="be-carousel-frame">
        <div className="be-carousel-track" ref={track} tabIndex={0}
          aria-label="Hero slides"
          onScroll={event => {
            const { scrollLeft, clientWidth } = event.currentTarget;
            if (clientWidth) setActive(Math.round(scrollLeft / clientWidth));
          }}
          onKeyDown={event => {
            if (event.target !== event.currentTarget || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
            event.preventDefault();
            goTo(active + (event.key === 'ArrowRight' ? 1 : -1));
          }}>
          {slides.map(({ label, category, artwork, title, description }, index) => (
            <figure className="be-hero-media be-banner-slide be-banner-editorial" key={label} role="group" aria-roledescription="slide"
              aria-label={`${index + 1} of ${slides.length} · ${label}`} inert={active !== index}>
              <div className="be-hero-slide-photo">
                <img src={artwork} alt="" fetchPriority={index === 0 ? 'high' : 'low'} draggable={false}
                  className={index === 0 && introReady ? 'be-banner-intro' : undefined}
                  onLoad={index === 0 ? () => setIntroReady(true) : undefined} />
                <span className="be-banner-art-label">Illustrative packaging</span>
              </div>
              <div className="be-hero-slide-copy">
                <BannerTitle title={title} active={active === index} />
                <div className="be-banner-details">
                  <p>{description}</p>
                  <Link className="be-button" to={`/products?category=${category}`}>Shop {label.toLowerCase()}</Link>
                </div>
              </div>
            </figure>
          ))}
        </div>
      </div>
      <div className="be-carousel-dots" aria-label="Choose a slide" role="group">
        {slides.map(({ label }, index) => (
          <button key={label} type="button" aria-label={label} aria-current={active === index ? 'true' : undefined} onClick={() => goTo(index)} />
        ))}
      </div>
    </div>
  );
}
