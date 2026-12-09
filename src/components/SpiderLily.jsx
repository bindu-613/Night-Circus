// Spider lily motif from brand-identity.md. The one red mark per layout.
export default function SpiderLily({ size = 40, className }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 200 200"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
    >
      <g fill="none" strokeLinecap="round">
        <path d="M100 200 Q96 150 100 96" stroke="#3B4A32" strokeWidth="3.5" />
        <path
          d="M100 96 Q77.3 82.8 62.4 82.3 Q53.4 70.9 59.0 72.9 M100 96 Q100.0 69.7 93.1 56.6 Q98.4 43.0 99.5 48.9 M100 96 Q122.8 82.9 130.6 70.3 Q145.1 68.2 140.5 72.0 M100 96 Q122.7 109.2 137.6 109.7 Q146.6 121.1 141.0 119.1 M100 96 Q100.0 122.3 106.9 135.4 Q101.6 149.0 100.5 143.1 M100 96 Q77.2 109.1 69.4 121.7 Q54.9 123.8 59.5 120.0"
          stroke="#A3101C"
          strokeWidth="5"
        />
        <path
          d="M100 96 Q55.5 78.0 12.9 84.4 M100 96 Q61.7 67.1 28.2 67.0 M100 96 Q70.4 58.2 30.7 44.5 M100 96 Q81.2 51.8 53.1 36.8 M100 96 Q93.3 48.5 67.0 18.5 M100 96 Q105.8 48.4 90.5 22.5 M100 96 Q95.0 48.3 112.2 13.2 M100 96 Q107.5 48.6 130.5 27.8 M100 96 Q119.5 52.1 154.2 30.1 M100 96 Q130.2 58.7 162.3 51.4 M100 96 Q138.8 67.8 181.6 64.7 M100 96 Q144.8 78.8 177.4 87.0"
          stroke="#A3101C"
          strokeWidth="1.6"
        />
      </g>
      <g fill="#B08D57">
        <circle cx="12.9" cy="84.4" r="2.6" />
        <circle cx="28.2" cy="67.0" r="2.6" />
        <circle cx="30.7" cy="44.5" r="2.6" />
        <circle cx="53.1" cy="36.8" r="2.6" />
        <circle cx="67.0" cy="18.5" r="2.6" />
        <circle cx="90.5" cy="22.5" r="2.6" />
        <circle cx="112.2" cy="13.2" r="2.6" />
        <circle cx="130.5" cy="27.8" r="2.6" />
        <circle cx="154.2" cy="30.1" r="2.6" />
        <circle cx="162.3" cy="51.4" r="2.6" />
        <circle cx="181.6" cy="64.7" r="2.6" />
        <circle cx="177.4" cy="87.0" r="2.6" />
      </g>
      <circle cx="100" cy="96" r="6" fill="#A3101C" />
    </svg>
  )
}
