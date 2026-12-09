import cafe from '../data/cafe.json'
import './Footer.css'

// Hours, location and contact. All placeholders for this portfolio piece:
// edit src/data/cafe.json to change them. A social entry with a "url"
// becomes a link; with "url": null it shows as plain text.
export default function Footer() {
  const { hours, location, contact, socials } = cafe

  return (
    <footer className="site-footer">
      <div className="site-footer__columns">
        <section aria-labelledby="footer-hours">
          <h2 id="footer-hours" className="nc-label site-footer__label">Hours</h2>
          <p className="site-footer__lead">{hours.headline}</p>
          <p>{hours.detail}</p>
          <p className="site-footer__note">{hours.note}</p>
        </section>

        <section aria-labelledby="footer-find">
          <h2 id="footer-find" className="nc-label site-footer__label">Find us</h2>
          <address>
            {location.lines.map((line) => (
              <span key={line}>
                {line}
                <br />
              </span>
            ))}
          </address>
          <p className="site-footer__note">{location.note}</p>
        </section>

        <section aria-labelledby="footer-whispers">
          <h2 id="footer-whispers" className="nc-label site-footer__label">Send word</h2>
          <p>
            <a href={`mailto:${contact.email}`}>{contact.email}</a>
          </p>
          <ul className="site-footer__socials">
            {socials.map((social) => (
              <li key={social.name}>
                <span className="site-footer__social-name">{social.name}</span>{' '}
                {social.url ? (
                  <a href={social.url} target="_blank" rel="noreferrer">
                    {social.handle}
                  </a>
                ) : (
                  <span>{social.handle}</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <div className="site-footer__ticket">
        <p className="nc-label">Dusk → Dawn · No. 0013</p>
        <p className="site-footer__disclaimer">
          A portfolio piece. The Night Circus café is imagined.
        </p>
      </div>
    </footer>
  )
}
