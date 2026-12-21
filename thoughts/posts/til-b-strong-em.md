---
title: 'TIL: b, strong, and em are not interchangeable'
type: note
deck: All three draw the eye in similar ways. Only two carry importance, and only one changes meaning.
publishedAt: 2017-10-04
topics: [HTML, Semantics, Accessibility]
source: https://x.com/jimmerioles/status/915248001639096320
---

Three HTML elements look close in the browser, but they do different jobs:

- `<b>` draws attention without increasing the importance of the text.
- `<strong>` draws attention and increases importance.
- `<em>` changes the meaning of the whole sentence.

Styling can make them look alike. Markup should still say what each one means.
