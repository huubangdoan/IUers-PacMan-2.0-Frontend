import { useEffect, useRef, useState } from 'react';
import homeArt from '../assets/home-art.webp';
import UiverseButton from '../components/UiverseButton';

const FEATURE_VIEWS = {
  play: [
    {
      id: 'mazes',
      kicker: 'MAZES',
      title: 'Find your way through.',
      description: 'Five maze styles keep every run feeling a little different.',
      layout: 'wide',
      preview: 'maze',
    },
    {
      id: 'ghost-ai',
      kicker: 'GHOST AI',
      title: 'They learn your moves.',
      description: 'Stay sharp: the Ghosts are always on your trail.',
      layout: 'compact',
      preview: 'ghost',
    },
  ],
  collection: [
    {
      id: 'fruit-effects',
      kicker: 'FRUIT EFFECTS',
      title: 'A little boost goes far.',
      description: 'Collect fruit for helpful surprises along the way.',
      layout: 'compact',
      preview: 'fruit',
    },
    {
      id: 'skins',
      kicker: 'YOUR LOOK',
      title: 'Make the maze your own.',
      description: 'Unlock skins, pick a favorite, and take it for a spin.',
      layout: 'wide',
      preview: 'skins',
    },
  ],
};

function FeaturePreview({ type }) {
  if (type === 'maze') {
    return (
      <div className="home-bento__visual home-bento__maze" aria-hidden="true">
        <svg viewBox="0 0 480 150" role="presentation">
          <path d="M12 20h70v40h50V20h76v40h48V20h80v40h48V20h82M12 75h48v45h72V75h70v45h76V75h60v45h86M12 145h92v-25h72v25h86v-25h94v25h104" />
          <circle cx="12" cy="20" r="6" />
          <circle cx="468" cy="20" r="6" />
          <circle cx="468" cy="120" r="6" />
          <circle cx="12" cy="145" r="6" />
        </svg>
      </div>
    );
  }

  if (type === 'ghost') {
    return (
      <div className="home-bento__visual home-bento__ghost" aria-hidden="true">
        <svg viewBox="0 0 160 110" role="presentation">
          <path className="home-bento__ghost-trail" d="M12 80h34V34h44v42h58" />
          <path className="home-bento__ghost-shape" d="M56 83V51a24 24 0 0 1 48 0v32l-8-7-8 7-8-7-8 7-8-7-8 7z" />
          <circle className="home-bento__ghost-eye" cx="73" cy="52" r="3" />
          <circle className="home-bento__ghost-eye" cx="87" cy="52" r="3" />
        </svg>
      </div>
    );
  }

  if (type === 'fruit') {
    return (
      <div className="home-bento__visual home-bento__fruit" aria-hidden="true">
        <span>🍒</span><span>🍓</span><span>🍊</span><span>🍇</span>
      </div>
    );
  }

  if (type === 'skins') {
    return (
      <div className="home-bento__visual home-bento__skins" aria-hidden="true">
        <span className="home-bento__skin home-bento__skin--gold" />
        <span className="home-bento__skin home-bento__skin--blue" />
        <span className="home-bento__skin home-bento__skin--pink" />
        <span className="home-bento__skin home-bento__skin--mint" />
      </div>
    );
  }

  throw new Error(`Unknown feature preview: ${type}`);
}

function Home({ isAuthenticated, setCurrentPage }) {
  const pageRef = useRef(null);
  const [activeFeatureView, setActiveFeatureView] = useState('play');
  const [revealReady, setRevealReady] = useState(false);
  const [revealedSections, setRevealedSections] = useState(() => new Set());

  useEffect(() => {
    if (!pageRef.current || typeof window.IntersectionObserver !== 'function') return undefined;

    const targets = [...pageRef.current.querySelectorAll('[data-reveal]')];
    const observer = new window.IntersectionObserver((entries) => {
      const visibleSections = entries
        .filter((entry) => entry.isIntersecting)
        .map((entry) => {
          observer.unobserve(entry.target);
          return entry.target.dataset.reveal;
        });
      if (!visibleSections.length) return;

      setRevealedSections((current) => {
        const next = new Set(current);
        visibleSections.forEach((section) => next.add(section));
        return next.size === current.size ? current : next;
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -24px 0px' });

    targets.forEach((target) => observer.observe(target));
    setRevealReady(true);

    return () => observer.disconnect();
  }, []);

  const revealClass = (name, className) => [
    className,
    revealReady && 'home-reveal',
    revealedSections.has(name) && 'home-reveal--visible',
  ].filter(Boolean).join(' ');

  return (
    <div className="home-container home-page" ref={pageRef}>
      <section
        className={revealClass('hero', 'home-hero')}
        data-reveal="hero"
        aria-labelledby="home-title"
      >
        <p className="home-hero__eyebrow">IUers&apos; presents</p>
        <h1 className="home-hero__title" id="home-title">
          Pac-Man,
          <br />
          <span>reimagined.</span>
        </h1>
        <p className="home-hero__subtitle">
          Race through new mazes and outsmart the Ghosts.
          <br />
          {' '}
          Your next favorite round starts here.
        </p>
        <div className="home-hero__actions">
          <UiverseButton
            className="home-hero__primary"
            onClick={() => setCurrentPage(isAuthenticated ? 'game-menu' : 'login')}
          >
            Play now
          </UiverseButton>
          <a className="home-hero__secondary" href="#features">
            Learn more <span aria-hidden="true">›</span>
          </a>
        </div>
      </section>

      <section
        className={revealClass('showcase', 'home-showcase')}
        data-reveal="showcase"
        aria-label="Pac-Man game artwork"
      >
        <div className="home-showcase__frame">
          <img
            src={homeArt}
            alt="Pac-Man: Multiverse game artwork"
            className="home-showcase__image"
          />
        </div>
      </section>

      <section
        className={revealClass('features', 'home-bento')}
        data-reveal="features"
        id="features"
        aria-labelledby="features-title"
      >
        <header className="home-bento__heading">
          <p className="home-bento__eyebrow">Made for one more round</p>
          <h2 id="features-title">A familiar chase, with more to explore.</h2>
        </header>

        <div
          className="home-bento__tabs"
          role="group"
          aria-label="Feature category"
          data-active={activeFeatureView}
        >
          <span className="home-bento__tab-indicator" aria-hidden="true" />
          <button
            className="home-bento__tab"
            type="button"
            aria-pressed={activeFeatureView === 'play'}
            onClick={() => setActiveFeatureView('play')}
          >
            Play
          </button>
          <button
            className="home-bento__tab"
            type="button"
            aria-pressed={activeFeatureView === 'collection'}
            onClick={() => setActiveFeatureView('collection')}
          >
            Collection
          </button>
        </div>

        <div className="home-bento__grid">
          {FEATURE_VIEWS[activeFeatureView].map((feature) => (
            <article
              className={`home-bento__card home-bento__card--${feature.layout}`}
              key={feature.id}
            >
              <div className="home-bento__copy">
                <span className="home-bento__kicker">{feature.kicker}</span>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
              </div>
              <FeaturePreview type={feature.preview} />
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}

export default Home;
