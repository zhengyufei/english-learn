# Next.js Migration Use Cases

## Goal

Move the existing local word-root learning app from Express plus handwritten DOM JavaScript to a modern Next.js, React, and TypeScript application without modifying or damaging `words.db` or the cached `audio/` files.

## Use Cases

1. As a learner, I can open the app and see total, decomposed, and pending word counts.
2. As a learner, I can search by word text and get a bounded, responsive word list.
3. As a learner, I can filter by root fragment, segment type, and decomposition status.
4. As a learner, I can click a word and see colored word-root segmentation, IPA, Chinese definition, English definition, and segment meanings.
5. As a learner, I can click audio buttons for whole words and segments; existing cached audio remains usable and new audio is cached in `audio/`.
6. As a maintainer, I can still import JSON word data through a TypeScript script that preserves the existing `queries.upsertWord()` behavior.
7. As a maintainer, I can run TypeScript type checks, Vitest tests, and a Next production build.
8. As a future AI collaborator, I can understand component boundaries from file names and tests rather than reverse-engineering a single large DOM script.

## Non-Goals

- Do not redesign the database schema.
- Do not delete or regenerate `words.db`.
- Do not track `audio/` in Git.
- Do not continue the abandoned New Concept English 3 OCR/import task.
