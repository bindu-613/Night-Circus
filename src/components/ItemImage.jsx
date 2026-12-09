import { useState } from 'react'
import './ItemImage.css'

// An item's picture. Until real images arrive (or if one fails to load),
// shows the brand's tent-stripe pattern with a small plaque
// (see "Pattern: the stripe" in brand-identity.md).
export default function ItemImage({ item }) {
  const [failed, setFailed] = useState(false)

  if (item.image && !failed) {
    return (
      <div className="item-image">
        <img src={item.image} alt="" loading="lazy" onError={() => setFailed(true)} />
      </div>
    )
  }

  return (
    <div className="item-image item-image--placeholder" aria-hidden="true">
      <span className="nc-label item-image__plaque">Not yet revealed</span>
    </div>
  )
}
