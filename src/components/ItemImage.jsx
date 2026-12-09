import { useState } from 'react'
import './ItemImage.css'

// An item's picture. Until real images arrive (or if one fails to load),
// shows the brand's tent-stripe pattern with a small plaque
// (see "Pattern: the stripe" in brand-identity.md).
// `fill`: stretch to fill the parent instead of keeping its own size.
export default function ItemImage({ item, fill = false }) {
  const base = fill ? 'item-image item-image--fill' : 'item-image'
  const [failed, setFailed] = useState(false)

  if (item.image && !failed) {
    return (
      <div className={base}>
        <img src={item.image} alt="" loading="lazy" onError={() => setFailed(true)} />
      </div>
    )
  }

  return (
    <div className={`${base} item-image--placeholder`} aria-hidden="true">
      <span className="nc-label item-image__plaque">Not yet revealed</span>
    </div>
  )
}
