
import { useEffect, useRef, useState } from 'react';
import UiverseButton from '../../components/common/UiverseButton';

import classicImg from '../../assets/Menu Graphics/map1.webp';
import chaosImg from '../../assets/Menu Graphics/map2.webp';
import fogImg from '../../assets/Menu Graphics/map3.webp';
import mixImg from '../../assets/Menu Graphics/endless.webp';

import blinkyImg from '../../assets/Default Skin/ghosts/blinky.webp';
import pinkyImg from '../../assets/Default Skin/ghosts/pinky.webp';
import inkyImg from '../../assets/Default Skin/ghosts/inky.webp';

import orangeSkin from '../../assets/Gacha Skin/Common Skin/orange/right/1.webp';
import blueSkin from '../../assets/Gacha Skin/Common Skin/blue/right/1.webp';

import chilliImg from '../../assets/New Fruit/chilli.webp';
import watermelonImg from '../../assets/New Fruit/watermelon.webp';
import kiwiImg from '../../assets/New Fruit/Kiwi.webp';
import durianImg from '../../assets/New Fruit/Durian.webp';
import dragonFruitImg from '../../assets/New Fruit/DragonFruit.webp';

const GAME_MODES = [
  {
    id: 'classic',
    name: 'Classic',
    subtitle: 'The original challenge.',
    description:
      'Collect dots, avoid ghosts, and master the classic maze.',
    image: classicImg,
    index: '01',
  },
  {
    id: 'chaotiles',
    name: 'Chao Tiles',
    subtitle: 'Expect the unexpected.',
    description:
      'Teleporters, traps, and special tiles change your path.',
    image: chaosImg,
    index: '02',
  },
  {
    id: 'fog',
    name: 'Invisible',
    subtitle: 'Trust your instincts.',
    description:
      'Explore a maze where your vision is limited by fog.',
    image: fogImg,
    index: '03',
  },
  {
    id: 'mix',
    name: 'Map Mix',
    subtitle: 'Multiple challenges, one maze.',
    description:
      'Face a combination of fog and special tile mechanics.',
    image: mixImg,
    index: '04',
  },
];

const FEATURE_VIEWS = {
  play: [
    {
      id: 'mazes',
      kicker: 'MAZE EXPLORATION',
      title: 'Every maze is a new challenge.',
      description:
        'Four game modes, different layouts, and new ways to survive.',
      layout: 'wide',
      preview: 'maze',
    },
    {
      id: 'ghost-ai',
      kicker: 'GHOST AI',
      title: 'Stay one step ahead.',
      description:
        'Watch their movements, plan your escape, and protect your lives.',
      layout: 'compact',
      preview: 'ghost',
    },
  ],
  collection: [
    {
      id: 'fruit-effects',
      kicker: 'SPECIAL FRUITS',
      title: 'A little power changes everything.',
      description:
        'Discover temporary effects that can turn a difficult run around.',
      layout: 'compact',
      preview: 'fruit',
    },
    {
      id: 'skins',
      kicker: 'SKIN COLLECTION',
      title: 'Your Pac-Man. Your style.',
      description:
        'Use points to roll Gacha, collect skins, and equip your favorite.',
      layout: 'wide',
      preview: 'skins',
    },
  ],
};

function FeaturePreview({ type }) {
  if (type === 'maze') {
    return (
      <div
        className="home-bento__visual home-bento__maze"
        aria-hidden="true"
      >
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
      <div
        className="home-bento__visual home-feature-ghosts"
        aria-hidden="true"
      >
        {[blinkyImg, pinkyImg, inkyImg].map((image, index) => (
          <img src={image} alt="" key={index} />
        ))}
      </div>
    );
  }

  if (type === 'fruit') {
    return (
      <div
        className="home-bento__visual home-feature-fruits"
        aria-hidden="true"
      >
        {[
          chilliImg,
          watermelonImg,
          kiwiImg,
          durianImg,
          dragonFruitImg,
        ].map((image, index) => (
          <img src={image} alt="" key={index} />
        ))}
      </div>
    );
  }

  if (type === 'skins') {
    return (
      <div
        className="home-bento__visual home-feature-skins"
        aria-hidden="true"
      >
        <img src={orangeSkin} alt="" />
        <img src={blueSkin} alt="" />
      </div>
    );
  }

  return null;
}

export default function Home({
  isAuthenticated,
  setCurrentPage,
}) {
  const pageRef = useRef(null);
  const [activeFeatureView, setActiveFeatureView] =
    useState('play');

  const [revealReady, setRevealReady] = useState(false);
  const [revealedSections, setRevealedSections] =
    useState(() => new Set());

  const goToGame = () => {
    setCurrentPage(
      isAuthenticated ? 'game-menu' : 'login'
    );
  };

  const goToGacha = () => {
    setCurrentPage(
      isAuthenticated ? 'gacha' : 'login'
    );
  };

  const goToSkins = () => {
    setCurrentPage(
      isAuthenticated ? 'skins' : 'login'
    );
  };

  useEffect(() => {
    if (
      !pageRef.current ||
      typeof window.IntersectionObserver !== 'function'
    ) {
      return undefined;
    }

    const targets = [
      ...pageRef.current.querySelectorAll('[data-reveal]'),
    ];

    const observer = new window.IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .map((entry) => {
            observer.unobserve(entry.target);
            return entry.target.dataset.reveal;
          });

        if (!visible.length) return;

        setRevealedSections((current) => {
          const next = new Set(current);
          visible.forEach((name) => next.add(name));
          return next;
        });
      },
      {
        threshold: 0.1,
        rootMargin: '0px 0px -20px 0px',
      }
    );

    targets.forEach((target) => observer.observe(target));
    setRevealReady(true);

    return () => observer.disconnect();
  }, []);

  const revealClass = (name, className) =>
    [
      className,
      revealReady && 'home-reveal',
      revealedSections.has(name) &&
        'home-reveal--visible',
    ]
      .filter(Boolean)
      .join(' ');

  return (
    <div
      className="home-container home-page home-redesign"
      ref={pageRef}
    >
      {/* ===============================
          1. HERO
         =============================== */}

      <section
        className={revealClass('hero', 'home-hero')}
        data-reveal="hero"
        aria-labelledby="home-title"
      >
        <p className="home-hero__eyebrow">
          IUers&apos; Pac-Man 2.0
        </p>

        <h1 className="home-hero__title" id="home-title">
          The maze
          <br />
          <span>has evolved.</span>
        </h1>

        <p className="home-hero__subtitle">
          Classic Pac-Man meets unpredictable mazes,
          intelligent ghosts,
          <br />
          and powerful fruit effects.
        </p>

        <div className="home-hero__actions">
          <UiverseButton
            className="home-hero__primary"
            onClick={goToGame}
          >
            Play now
          </UiverseButton>

          <a
            className="home-hero__secondary"
            href="#game-modes"
          >
            Explore modes
            <span aria-hidden="true">›</span>
          </a>
        </div>
      </section>

      {/* ===============================
          2. GAME MODES
         =============================== */}

      <section
        className={revealClass(
          'modes',
          'home-modes home-section-block'
        )}
        data-reveal="modes"
        id="game-modes"
        aria-labelledby="home-modes-title"
      >
        <header className="home-section-heading">
          <p className="home-bento__eyebrow">
            CHOOSE YOUR CHALLENGE
          </p>

          <h2 id="home-modes-title">
            Four ways to play.
            <br />
            One multiverse.
          </h2>

          <p>
            From the classic chase to unpredictable
            special tiles, every mode brings a
            different experience.
          </p>
        </header>

        <div className="home-modes__grid">
          {GAME_MODES.map((mode) => (
            <article
              className="home-modes__card"
              key={mode.id}
            >
              <div className="home-modes__top">
                <span className="home-modes__number">
                  {mode.index}
                </span>
                <span className="home-modes__category">
                  GAME MODE
                </span>
              </div>

              <div className="home-modes__image">
                <img src={mode.image} alt="" />
              </div>

              <div className="home-modes__copy">
                <h3>{mode.name}</h3>
                <strong>{mode.subtitle}</strong>
                <p>{mode.description}</p>
              </div>
            </article>
          ))}
        </div>

        <div className="home-section-action">
          <UiverseButton onClick={goToGame}>
            Choose a mode
          </UiverseButton>
        </div>
      </section>

      {/* ===============================
          3. FEATURES
         =============================== */}

      <section
        className={revealClass(
          'features',
          'home-bento home-section-block'
        )}
        data-reveal="features"
        id="features"
        aria-labelledby="features-title"
      >
        <header className="home-bento__heading">
          <p className="home-bento__eyebrow">
            MADE FOR ONE MORE ROUND
          </p>

          <h2 id="features-title">
            A familiar chase,
            <br />
            with more to explore.
          </h2>
        </header>

        <div
          className="home-bento__tabs"
          role="group"
          aria-label="Feature category"
          data-active={activeFeatureView}
        >
          <span
            className="home-bento__tab-indicator"
            aria-hidden="true"
          />

          <button
            className="home-bento__tab"
            type="button"
            aria-pressed={activeFeatureView === 'play'}
            onClick={() =>
              setActiveFeatureView('play')
            }
          >
            Play
          </button>

          <button
            className="home-bento__tab"
            type="button"
            aria-pressed={
              activeFeatureView === 'collection'
            }
            onClick={() =>
              setActiveFeatureView('collection')
            }
          >
            Collection
          </button>
        </div>

        <div className="home-bento__grid">
          {FEATURE_VIEWS[activeFeatureView].map(
            (feature) => (
              <article
                className={
                  `home-bento__card ` +
                  `home-bento__card--${feature.layout}`
                }
                key={feature.id}
              >
                <div className="home-bento__copy">
                  <span className="home-bento__kicker">
                    {feature.kicker}
                  </span>

                  <h3>{feature.title}</h3>

                  <p>{feature.description}</p>
                </div>

                <FeaturePreview type={feature.preview} />
              </article>
            )
          )}
        </div>
      </section>

      {/* ===============================
          4. GACHA & SKINS
         =============================== */}

      <section
        className={revealClass(
          'collection',
          'home-collection home-section-block'
        )}
        data-reveal="collection"
        aria-labelledby="home-collection-title"
      >
        <div className="home-collection__copy">
          <p className="home-bento__eyebrow">
            GACHA & SKIN COLLECTION
          </p>

          <h2 id="home-collection-title">
            Your Pac-Man.
            <br />
            <span>Your style.</span>
          </h2>

          <p>
            Earn points while playing, roll Gacha to
            discover new skins, and equip your favorite
            look for the next round.
          </p>

          <div className="home-collection__actions">
            <UiverseButton onClick={goToGacha}>
              Explore Gacha
            </UiverseButton>

            <button
              className="home-collection__link"
              type="button"
              onClick={goToSkins}
            >
              View skins
              <span aria-hidden="true">›</span>
            </button>
          </div>
        </div>

        <div
          className="home-collection__art"
          aria-hidden="true"
        >
          <img
            className="home-collection__skin home-collection__skin--orange"
            src={orangeSkin}
            alt=""
          />
          <img
            className="home-collection__skin home-collection__skin--blue"
            src={blueSkin}
            alt=""
          />
        </div>
      </section>

      {/* ===============================
          5. FINAL CTA
         =============================== */}

      <section
        className={revealClass(
          'final',
          'home-final home-section-block'
        )}
        data-reveal="final"
        aria-labelledby="home-final-title"
      >
        <p className="home-bento__eyebrow">
          YOUR NEXT ROUND STARTS HERE
        </p>

        <h2 id="home-final-title">
          Ready to enter
          <br />
          the Multiverse?
        </h2>

        <p>
          Choose a maze, collect points,
          and challenge your best score.
        </p>

        <UiverseButton onClick={goToGame}>
          Start playing
        </UiverseButton>
      </section>
    </div>
  );
}
