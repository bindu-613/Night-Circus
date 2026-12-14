import { useEffect, useState } from 'react'
import cafe from '../data/cafe.json'
import './Footer.css'

const OPENS = 19 * 60 // 7 pm, in minutes after midnight
const NIGHT = 9 * 60 // open for nine hours, until 4 am

const pad = (n) => String(n).padStart(2, '0')
// "5 h 12 m", or just "43 m" inside the last hour
const duration = (mins) => {
  const h = Math.floor(mins / 60)
  return h ? `${h} h ${mins % 60} m` : `${mins % 60} m`
}

// Whether the tents are open right now, and how far through the night we are
function tonight(now) {
  const mins = now.getHours() * 60 + now.getMinutes()
  const sinceOpening = (mins - OPENS + 1440) % 1440
  const open = sinceOpening < NIGHT
  const hour12 = ((now.getHours() + 11) % 12) + 1
  return {
    time: `${hour12}:${pad(now.getMinutes())} ${now.getHours() < 12 ? 'am' : 'pm'}`,
    open,
    line: open ? 'The tents are open' : 'The tents are dark',
    sub: open
      ? `Dawn arrives in ${duration(NIGHT - sinceOpening)}. ` +
        (sinceOpening >= NIGHT - 60
          ? 'The Dawn Closing Cup is pouring now.'
          : 'The final hour belongs to the Dawn Closing Cup.')
      : `Nightfall comes in ${duration((OPENS - mins + 1440) % 1440)}. ${cafe.location.note}`,
    progress: open ? (sinceOpening / NIGHT) * 100 : 0,
  }
}

// Tonight's status on a dusk-to-dawn track, then location and contact.
// All placeholders for this portfolio piece: edit src/data/cafe.json to
// change them. A social entry with a "url" becomes a link; with
// "url": null it shows as plain text.
// onHome: the "Dusk → Dawn" stub returns to the landing page.
export default function Footer({ onHome }) {
  const { location, contact, socials } = cafe
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000)
    return () => clearInterval(timer)
  }, [])

  const status = tonight(now)

  return (
    <footer className="site-footer">
      <div className="site-footer__columns">
        <section className="site-footer__tonight" aria-labelledby="footer-tonight">
          <h2 id="footer-tonight" className="nc-label site-footer__label">
            Tonight · {status.time}
          </h2>
          <p className="site-footer__status">{status.line}</p>
          <p className="site-footer__sub">{status.sub}</p>

          {/* Dusk-to-dawn track: the diamond marks the hour, the bright end is the last hour */}
          <div
            className="night-track"
            role="img"
            aria-label={
              status.open
                ? `${Math.round(status.progress)}% of the way from nightfall to dawn`
                : 'Open nightly from 7 pm until 4 am'
            }
          >
            <span className="night-track__last-hour" />
            <span
              className={status.open ? 'night-track__marker night-track__marker--lit' : 'night-track__marker'}
              style={{ left: `${status.progress.toFixed(2)}%` }}
            />
          </div>
          <div className="nc-label night-track__hours" aria-hidden="true">
            <span>7 pm</span>
            <span>10 pm</span>
            <span>1 am</span>
            <span className="night-track__close">3 am – 4 am</span>
          </div>
        </section>

        <div className="site-footer__side">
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
                  <span className="visually-hidden">{social.name}: </span>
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
      </div>

      <div className="site-footer__ticket">
        <button type="button" className="nc-label site-footer__home" onClick={onHome}>
          <span className="site-footer__diamond" aria-hidden="true" />
          Dusk → Dawn · No. 0013
          <span className="visually-hidden"> (back to the entrance)</span>
        </button>
        <p className="site-footer__disclaimer">
          A portfolio piece. The Night Circus café is imagined.
        </p>
      </div>
    </footer>
  )
}
