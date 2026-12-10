# Claude Code handoff — integrate Lucky Number Seven world decks

You are working in the existing Lucky Number Seven game repository. Integrate the assets in this pack without changing game rules, scoring, deck probabilities, dealer behavior or UI flow.

## 1. Inspect before editing

- Inspect the current framework, card component, asset-loading approach, routing and game state.
- Read the repository's `AGENTS.md`, README and existing design conventions if present.
- Identify how the current deck/world is selected and how card faces/backs are rendered.
- Do not introduce a new rendering engine or dependency unless the project genuinely requires it.

## 2. Assets

Read `manifest.json` and use its world IDs and asset paths. The seven world IDs are:

- `wild-west`
- `aztec-empire`
- `area-51`
- `castle`
- `atlantis`
- `underworld`
- `olympus`

Each world has one card back SVG and 36 number-card SVGs (2–10 × four suits). SVGs are editable and scale cleanly. Use `assets/card-backs/svg/<world-id>.svg` for card backs and `assets/number-cards/svg/<world-id>/<rank>_of_<suit>.svg` for number-card faces.

## 3. Required behavior

- Select the correct deck skin based on the current world.
- Use the matching world card back for face-down cards.
- Use the matching world number-card face for 2–10.
- Keep normal rank/suit data and game logic independent of the visual asset filename.
- Preserve the existing card component dimensions and animation behavior where possible; maintain the pack's 5:7 card ratio if the current game has no established dimensions.
- Preload or cache assets using the project's existing asset pipeline.
- Provide a fallback to the existing card rendering if an asset is missing.
- Do not use the contact sheets as individual cards.

## 4. Number-card correctness is mandatory

The prior generated number-card contact sheet had incorrect/missing/duplicated rank labels. **Do not use that sheet as an asset.**

The supplied SVGs have been rebuilt with the following verified composition:

| Rank | Pip count |
|---|---:|
| 2 | 2 |
| 3 | 3 |
| 4 | 4 |
| 5 | 5 |
| 6 | 6 |
| 7 | 7 |
| 8 | 8 |
| 9 | 9 |
| 10 | 10 |

Every world has all four suits for every rank 2–10. Keep the rank index and pip count aligned. Do not add or remove pips based on world theme. World identity is communicated through palette, border and card-back motif; readability takes priority over ornament.

## 5. Court cards

The `art-reference/court-cards-and-card-backs-concept-reference.png` image is mood-board guidance only for custom Ace, King, Queen and Jack art. It is not a source of production-ready single-card files. Keep the game's existing court-card rendering until individual court-card assets have been commissioned/created. Do not crop the contact sheet automatically or stretch a full board into a card.

## 6. Visual review and QA

- Run the game and inspect a face-down card and several face-up cards in each world.
- Confirm that the selected world changes both the back and number-card theme.
- Verify all ranks 2–10 and all four suits load.
- Confirm no card clipping, distorted ratio, unreadable pips or incorrect corner indices.
- Test mobile/laptop/desktop sizes if the game supports them.
- Run the project's existing tests and build.

## 7. Deliverable

Summarize modified files, how world-to-deck selection works, and any missing court-card art. Include screenshots of the rendered cards in-game. Do not claim the court-card art is complete when only the concept board is present.
