import { memo } from 'react'
import { TENTS } from '../tents/canvas.js'
import './Tent.css'

// Soot, damp and grain, laid over a finished piece of cloth. Drawn once: the
// pieces that move are separate layers, so hovering never runs it again.
function WearFilter({ id, seed }) {
  return (
    <filter id={id} x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
      <feTurbulence type="fractalNoise" baseFrequency="0.02 0.014" numOctaves="3" seed={seed} result="cloud" />
      <feColorMatrix in="cloud" values="0 0 0 0 0.06  0 0 0 0 0.038  0 0 0 0 0.024  2.6 0 0 0 -1.28" result="soot" />
      <feColorMatrix in="cloud" values="0 0 0 0 0.24  0 0 0 0 0.16  0 0 0 0 0.065  0 2 0 0 -0.92" result="damp" />
      <feTurbulence type="fractalNoise" baseFrequency="0.11 0.008" numOctaves="2" seed={seed + 3} result="rain" />
      <feColorMatrix in="rain" values="0 0 0 0 0.055  0 0 0 0 0.036  0 0 0 0 0.024  3 0 0 0 -1.4" result="runs" />
      <feMerge result="dirt">
        <feMergeNode in="damp" />
        <feMergeNode in="runs" />
        <feMergeNode in="soot" />
      </feMerge>
      <feComposite in="dirt" in2="SourceAlpha" operator="in" result="onCloth" />
      <feMerge>
        <feMergeNode in="SourceGraphic" />
        <feMergeNode in="onCloth" />
      </feMerge>
    </filter>
  )
}

const Stripes = ({ of }) => of.map((s, i) => <path key={i} d={s.d} className={s.dyed ? 'cloth-dyed' : 'cloth-cream'} />)
const Shade = ({ of, className }) => of.map((s, i) => <path key={i} d={s.d} className={className} opacity={s.o} />)

function Folds({ hollows, ridges, blur }) {
  return (
    <g filter={`url(#${blur})`}>
      <Shade of={hollows} className="cloth-hollow" />
      <Shade of={ridges} className="cloth-ridge" />
    </g>
  )
}

function Flap({ flap, id, seed, side }) {
  return (
    <svg className={`tent__flap tent__flap--${side}`} viewBox="0 0 130 330">
      <defs>
        <WearFilter id={`${id}-wear`} seed={seed} />
        <filter id={`${id}-soft`}><feGaussianBlur stdDeviation="1.5" /></filter>
        <linearGradient id={`${id}-dusk`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopOpacity="0.8" />
          <stop offset="0.22" stopOpacity="0.2" />
          <stop offset="0.55" stopOpacity="0.1" />
          <stop offset="1" stopOpacity="0.82" />
        </linearGradient>
      </defs>
      <g filter={`url(#${id}-wear)`}>
        <Stripes of={flap.stripes} />
        <Folds {...flap} blur={`${id}-soft`} />
        <path d={flap.stripes.map((s) => s.d).join('')} fill={`url(#${id}-dusk)`} />
      </g>
      <path d={flap.ends} className="tent__cord tent__cord--ends" />
      <path d={flap.cord} className="tent__cord tent__cord--shadow" />
      <path d={flap.cord} className="tent__cord" />
      <path d={flap.cord} className="tent__cord tent__cord--twist" />
    </svg>
  )
}

// One tent of old striped canvas, for decoration only. index: 0 to 4.
// The text goes in the doorway, between the flaps.
function Tent({ index, children }) {
  const { seed, tilt, red, roof, hem, flaps } = TENTS[index % TENTS.length]
  const id = `tent-${index}`
  return (
    <span className={`tent__canvas${red ? ' tent__canvas--red' : ''}`} style={{ '--tilt': `${tilt}deg` }}>
      <svg className="tent__roof" viewBox="0 0 300 120" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <WearFilter id={`${id}-wear`} seed={seed} />
          <filter id={`${id}-soft`}><feGaussianBlur stdDeviation="1.7" /></filter>
          <filter id={`${id}-spread`} x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="3.5" /></filter>
          <linearGradient id={`${id}-soot`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopOpacity="0.92" />
            <stop offset="0.28" stopOpacity="0.5" />
            <stop offset="0.6" stopOpacity="0.05" />
            <stop offset="0.86" stopOpacity="0.05" />
            <stop offset="1" stopOpacity="0.5" />
          </linearGradient>
          <linearGradient id={`${id}-sides`}>
            <stop offset="0" stopOpacity="0.5" />
            <stop offset="0.3" stopOpacity="0" />
            <stop offset="0.7" stopOpacity="0" />
            <stop offset="1" stopOpacity="0.5" />
          </linearGradient>
        </defs>
        <g filter={`url(#${id}-wear)`}>
          <Stripes of={roof.stripes} />
          <g filter={`url(#${id}-spread)`}>
            {roof.damp.map((d, i) => <path key={i} d={d} className="cloth-damp" />)}
          </g>
          <Folds {...roof} blur={`${id}-soft`} />
          <g filter={`url(#${id}-soft)`}>
            {roof.runs.map((r, i) => <path key={i} d={r.d} className="cloth-run" strokeWidth={r.w} opacity={r.o} />)}
          </g>
          <path d={roof.outline} fill={`url(#${id}-soot)`} />
          <path d={roof.outline} fill={`url(#${id}-sides)`} />
        </g>
        {roof.patch && <path d={roof.patch} className="tent__patch" />}
        {roof.stitches && <path d={roof.stitches} className="tent__stitches" />}
        {roof.hole && <path d={roof.hole} className="tent__hole" />}
      </svg>

      <span className="tent__body">
        <span className="tent__dark" aria-hidden="true" />
        <span className="tent__glow" aria-hidden="true" />
        <span className="tent__flaps" aria-hidden="true">
          <Flap flap={flaps[0]} id={`${id}-l`} seed={seed + 1} side="left" />
          <Flap flap={flaps[1]} id={`${id}-r`} seed={seed + 2} side="right" />
        </span>
        <svg className="tent__hem" viewBox="0 0 300 60" aria-hidden="true">
          <defs>
            <WearFilter id={`${id}-h-wear`} seed={seed + 5} />
            <filter id={`${id}-h-soft`}><feGaussianBlur stdDeviation="1.2" /></filter>
            <linearGradient id={`${id}-h-shade`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopOpacity="0.65" />
              <stop offset="0.16" stopOpacity="0.1" />
              <stop offset="0.45" stopOpacity="0.2" />
              <stop offset="1" stopOpacity="0.8" />
            </linearGradient>
          </defs>
          <g filter={`url(#${id}-h-wear)`}>
            <Stripes of={hem.tatters} />
            <Stripes of={hem.stripes} />
            <g filter={`url(#${id}-h-soft)`}><Shade of={hem.hollows} className="cloth-hollow" /></g>
            <path d={[...hem.tatters, ...hem.stripes].map((s) => s.d).join('')} fill={`url(#${id}-h-shade)`} />
          </g>
        </svg>
        <span className="tent__sign">{children}</span>
      </span>
    </span>
  )
}

export default memo(Tent)
