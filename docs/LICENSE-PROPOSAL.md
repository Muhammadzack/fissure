# Fissure Arena software licensing proposal (draft)

This document is a proposal for review only. It grants no license or other permission. The text below is not an operative license. Merging this review document alone would not adopt the proposal.

## Proposed scope

The proposed MIT license would apply only to original Fissure Arena software owned by the licensor: the server, game engine, agent clients, browser code and styles, and software tooling (scripts, tests, and deployment configuration). Representative paths include `server.js`, `agents/`, `js/`, `css/`, `scripts/`, `test/`, and `.github/workflows/`. In mixed files, only the eligible software portions would be covered.

The proposal does not cover the Fissure name or marks, logos, films, scripts written for the films, character names or designs, illustrations, sprites, audio, other creative assets, or third-party material. This exclusion applies wherever those materials occur, including embedded data, inline assets, and mixed source files. Third-party material remains subject to its own terms. No trademark permission is proposed.

## Proposed license text, for review only

```text
MIT License

Copyright (c) 2026 Muhammad Zakaria al Yahya

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## Steps before adoption

1. The maintainer confirms the copyright notice, code ownership, and the scope of exclusions.
2. In a separately approved change, add the standard MIT text as the root `LICENSE` and an explicit scope notice linked from the README; preserve existing third-party notices. Clearly annotate mixed files or separate the excluded material before distributing them as licensed.
3. Verify GitHub recognizes the license and the arena still runs; submit any external registration separately, once eligibility is confirmed.
