# The Night Circus — Colour Palette

> A world drawn in black and bone, lit by candle and starlight. The only colour that blooms is the blood-red of the spider lily.

*Opens at nightfall · Closes at dawn*

## Core palette

| Swatch | Name | Hex | Role | Use |
|---|---|---|---|---|
| ⬛ | Midnight Ink | `#0B0B0F` | Primary | The sky over the tents. Default ground for everything. |
| ⬛ | Tent Canvas | `#1A1A1F` | Surface | The black stripe. Cards, panels and raised surfaces. |
| ⬜ | Moonlit Ivory | `#F2EEE6` | Primary | The white stripe. Text on dark, and the light ground. |
| ⬜ | Starlight | `#FFFFFF` | Highlight | Pure white, used only for stars, frost and sparks. |
| ◻️ | Ash Silver | `#B9B4AC` | Secondary | Ice garden and moonlight. Secondary text on dark. |
| ◼️ | Bonfire Smoke | `#6E6A66` | Secondary | Muted text on ivory, rules and dividers. |
| 🟫 | Clockwork Brass | `#B08D57` | Accent | Gears, gilt and lamplight. Labels and fine ornament. |
| 🟥 | Spider Lily | `#A3101C` | Signal | The flower of the threshold. One bloom per layout, never a fill. |

## The Haunting (atmosphere tones)

| Name | Hex | Role | Use |
|---|---|---|---|
| Dried Blood | `#4A0A10` | Shadow | The lily's shadow. Deep fills behind red, wax seals. |
| Witching Violet | `#2B1F33` | Atmosphere | The hour past midnight. Fog, vignettes, night panels. |
| Grave Moss | `#3B4A32` | Atmosphere | Lily stems, cemetery green. Botanical detail only. |
| Candle Smoke | `#8A8178` | Secondary | Haze and ghost text. Faded captions on dark. |

## Proportion

| Share | Colours |
|---|---|
| ~70% | Night: Midnight Ink, Tent Canvas, Witching Violet |
| ~22% | Bone: Moonlit Ivory, Ash Silver |
| ~5% | Clockwork Brass and Dried Blood |
| ~1% | Spider Lily red. One bloom only. |

**Rule:** red belongs to the spider lily. Use it once per layout, as a mark, never as a background fill.

## Design tokens

```css
:root {
  /* Core */
  --nc-midnight-ink:   #0B0B0F;
  --nc-tent-canvas:    #1A1A1F;
  --nc-moonlit-ivory:  #F2EEE6;
  --nc-starlight:      #FFFFFF;
  --nc-ash-silver:     #B9B4AC;
  --nc-bonfire-smoke:  #6E6A66;
  --nc-clockwork-brass:#B08D57;
  --nc-spider-lily:    #A3101C;

  /* The Haunting */
  --nc-dried-blood:    #4A0A10;
  --nc-witching-violet:#2B1F33;
  --nc-grave-moss:     #3B4A32;
  --nc-candle-smoke:   #8A8178;

  /* Roles */
  --nc-bg:        var(--nc-midnight-ink);
  --nc-surface:   var(--nc-tent-canvas);
  --nc-text:      var(--nc-moonlit-ivory);
  --nc-text-muted:var(--nc-ash-silver);
  --nc-accent:    var(--nc-clockwork-brass);
  --nc-signal:    var(--nc-spider-lily);
  --nc-border:    #2A2A30;
}
```

### Contrast notes

- Moonlit Ivory and Ash Silver on Midnight Ink both pass WCAG AA for body text.
- Clockwork Brass on Midnight Ink passes AA for labels.
- Bonfire Smoke on Midnight Ink is too low for body text. Use it on ivory, or for large text only.
- Spider Lily red is for marks and large display only, not small text on dark.
