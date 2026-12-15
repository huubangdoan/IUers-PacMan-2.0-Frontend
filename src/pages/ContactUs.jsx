
import './ContactUs.css';

const ISSUES_URL =
  'https://github.com/huubangdoan/IUers-PacMan-2.0-Frontend/issues';

const contactTypes = [
  {
    icon: 'bug',
    title: 'Report a Bug',
    description: 'Something not working?',
  },
  {
    icon: 'idea',
    title: 'Suggest an Idea',
    description: 'Make the game better.',
  },
  {
    icon: 'chat',
    title: 'Ask a Question',
    description: "We're here to help.",
  },
];

function ContactIcon({ type }) {
  if (type === 'bug') {
    return (
      <svg viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="1.8"
        strokeLinecap="round" strokeLinejoin="round">
        <path d="M8 6 6 3M16 6l2-3M8 10h8M7 14H3m18 0h-4M7 18l-3 2m13-2 3 2" />
        <rect x="7" y="6" width="10" height="15" rx="5" />
      </svg>
    );
  }

  if (type === 'idea') {
    return (
      <svg viewBox="0 0 24 24" fill="none"
        stroke="currentColor" strokeWidth="1.8"
        strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 18h6M10 22h4M9 15a7 7 0 1 1 6 0l-1 3h-4l-1-3Z" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 11.5a8 8 0 0 1-8 8 9 9 0 0 1-4-.9L3 20l1.4-4.7A8 8 0 1 1 20 11.5Z" />
      <path d="M8 11.5h8" />
    </svg>
  );
}

export default function ContactUs() {
  return (
    <main className="contact-v2">
      <div className="contact-v2__container">

        <header className="contact-v2__header">
          <span className="contact-v2__eyebrow">
            GET IN TOUCH
          </span>

          <h1>Contact Us</h1>

          <p>
            Found a bug or have an idea?
            <br />
            We'd love to hear from you.
          </p>
        </header>

        <section
          className="contact-v2__grid"
          aria-label="Contact categories"
        >
          {contactTypes.map((item) => (
            <article
              className="contact-v2__card"
              key={item.title}
            >
              <div className="contact-v2__icon">
                <ContactIcon type={item.icon} />
              </div>

              <h2>{item.title}</h2>
              <p>{item.description}</p>
            </article>
          ))}
        </section>

        <section className="contact-v2__action">
          <p>
            Send your feedback through GitHub Issues.
          </p>

          <a
            href={ISSUES_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="contact-v2__button"
          >
            Open GitHub Issues
            <span aria-hidden="true">↗</span>
          </a>
        </section>

        <p className="contact-v2__footer">
          IUers' Pac-Man 2.0 · DSA Project
        </p>

      </div>
    </main>
  );
}
