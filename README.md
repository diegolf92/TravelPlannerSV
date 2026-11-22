This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Local Perspectives (NVIDIA Nemotron Personas El Salvador)

**Local Perspectives** is a KAI module for travelers who don't know where to go yet, want a surprise, or want to get away from the capital. It shows one place at a time, seen through an exact excerpt from a **synthetic** Salvadoran persona's travel narrative. Each place is a record from KAI's own verified places (curated, OpenStreetMap or Wikidata). "Add to itinerary" uses the same approval flow as Suggestions, and "View on map" pins the place on the workspace map.

### Data source and attribution

- Dataset: [Nemotron-Personas-El-Salvador](https://huggingface.co/datasets/nvidia/Nemotron-Personas-El-Salvador) by **NVIDIA** and **WideLabs**, published on Hugging Face.
- License: [Creative Commons Attribution 4.0 (CC BY 4.0)](https://creativecommons.org/licenses/by/4.0/).
- **Changes made by KAI:** KAI samples rows from the dataset, quotes sentences from the `travel_persona` field verbatim, and matches the places those sentences mention to KAI's verified places. Sentences about places KAI can't verify, sentences framed negatively ("nunca ha ido…"), and duplicates are dropped. The selection and matching are KAI's adaptation of the dataset; the quoted words themselves are never edited.

The personas are AI-generated. They are not real people, and their narratives are not reviews, lived experiences or authoritative facts about places. They don't represent El Salvador's population. The UI states this on every card. Place names inside the narratives are generated text and sometimes wrong (for example, a beach placed in the wrong department). KAI therefore always shows its own verified record for the place, never the narrative's claims about it.

### How the data is built

```bash
npm run import:personas
```

`scripts/import-personas.ts` takes evenly spaced pages from the Hugging Face datasets-server `/rows` API (default 100 pages × 100 rows over the 148,000-row train split), not the full 542 MB Parquet download.

- **Schema and provenance:** it validates the schema and records the dataset revision.
- **Resilience:** it retries with backoff and caches raw pages in `node_modules/.cache/kai-personas` (set `PERSONAS_REFRESH=1` to refetch). If too few pages arrive, it keeps the existing data.
- **Output:** a balanced, deterministic set written to `lib/reviews/data/` (`perspectives.json`, loaded only when the panel opens, plus `summary.ts` with provenance and counts). The import stats are in `PERSPECTIVES_META`.

Matching (`lib/reviews/`):

- Accent- and case-insensitive whole-word matching.
- Hand-reviewed Spanish aliases (e.g. "Ataco" → Concepción de Ataco, "El Tunco" → El Tunco Beach).
- An exclusion list for common words, saints and foreign places (e.g. "Berlín", "San Sebastián", "Dolores").
- Ambiguous names (two different places with the same name) are dropped rather than guessed.
- Each excerpt keeps its row index, uuid and character offsets, and links to the exact row on Hugging Face.

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
