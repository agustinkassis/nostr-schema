# docs

- **`nostr-schema.pptx`** — presentation (12 slides, español) explaining how
  nostr-schema works: the problem, the schema model, edges & traversal, the
  protocol graph, the catalog, on-Nostr publishing by domain, the packages, and
  the React explorer.
- **`nostr-schema.pdf`** — the same deck as a PDF (view without PowerPoint).
- **`build-deck.mjs`** — the pptxgenjs source that generates the deck.

## Rebuild the deck

```bash
npm i pptxgenjs react-icons react react-dom sharp
node build-deck.mjs   # → nostr-schema.pptx
```
