---
title: 'TIL: Normalizing beyond 3NF gets expensive quickly'
type: note
deck: A cleaner schema is not free. Past third normal form, the joins pile up fast.
publishedAt: 2016-02-23
topics: [Databases, Performance]
source: https://x.com/jimmerioles/status/702032661062090752
---

The textbook rule says normalize until the data is clean. The query plan asks a different question: how many joins does that cleanliness cost?

Past third normal form, I ran into schemas needing five or more joins for ordinary queries. At that point denormalization stops being a dirty word and starts being a design decision.

Normalize for integrity. Denormalize deliberately when the read path demands it.
