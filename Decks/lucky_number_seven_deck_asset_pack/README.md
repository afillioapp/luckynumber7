# Lucky Number Seven — World Deck Asset Pack

This pack is a **game-ready SVG starter set for seven world-themed decks**, plus art-direction references for the custom face cards.

## What's included

- **7 card backs**: one themed SVG + PNG per world.
- **252 number-card SVGs**: 2–10 × Hearts, Diamonds, Clubs, Spades × 7 worlds.
- **7 PNG contact sheets**: each shows all 36 number cards for one world, arranged as 4 suit columns × 9 rank rows.
- `manifest.json`: world IDs, names, palettes and asset paths.
- `docs/CLAUDE_CODE_INTEGRATION.md`: implementation brief for Claude Code / VS Code.
- `art-reference/`: visual references only. One old generated number sheet is explicitly marked DO NOT USE because it contains rank/sequence mistakes.

## Number-card audit

Every world directory contains exactly these ranks, in order: **2, 3, 4, 5, 6, 7, 8, 9, 10**.
Each rank has exactly four suits: **hearts, diamonds, clubs, spades**.
That is **9 ranks × 4 suits = 36 number cards per world**, and **36 × 7 = 252 number-card SVGs total**.

All cards use the same 5:7 playing-card ratio (`viewBox="0 0 250 350"`, rendered at 500×700), the same corner-index convention, and consistent rank-specific pip counts. The lower-right index and bottom-row pips are rotated 180 degrees for standard two-way orientation.

### Pip-count verification

- 2: 2 pips
- 3: 3 pips
- 4: 4 pips
- 5: 5 pips
- 6: 6 pips
- 7: 7 pips
- 8: 8 pips
- 9: 9 pips
- 10: 10 pips

The pips are laid out symmetrically and remain separate from the corner indices. The rank is never inferred from a decorative motif; the corner index and pip count agree.

## Important scope note

The generated court-card board (`A`, `K`, `Q`, `J`) is included as **art direction only**. It is a single concept image, not individually exported transparent/production card artwork, and it does not contain all four suit variants for every rank and world. Do not crop it into final game cards without a separate art-production pass. The SVG number cards and card backs are the usable assets in this pack.

## Suggested integration

Use the path pattern:

`assets/number-cards/svg/<world-id>/<rank>_of_<suit>.svg`

Example:

`assets/number-cards/svg/wild-west/07_of_hearts.svg`

Card back path:

`assets/card-backs/svg/<world-id>.svg`

See `docs/CLAUDE_CODE_INTEGRATION.md` for the exact Claude Code handoff prompt.
