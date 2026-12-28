# Gunnar animation production pilot, 2026-12-27

This proof combines an original Agent Sprite Forge-inspired output pipeline with CAIRNBOUND's **existing** `Sprites.getSprite` renderer, preserving the actual game art and avoiding a competing production sprite engine. It adds a **working 6-state x 6-frame compatibility preview** at `scripts/gunnar-animation-preview.html`, and an executable Node contract test. Open via local HTTP server.

The separate 36 PNG-frame candidate package generated in this chat is **not committed to GitHub**, because it has not been compared side-by-side to the approved Gunnar portrait, knight reference and game scale. The source archive may be transferred after an art review and added under a separate review branch if accepted. Source candidate has idle, walk, attack, block, hurt, death; hurt/death are derived from other frames and need artistic repainting. DO NOT overwrite production knight or Gunnar art.

## Acceptance gate
1. Pixel identity: the approved Gunnar reference, armor color, wolf fur, cape, shield and face must match across 6 animations.
2. 6 states x 6 valid frames each; all PNGs 256x256 with transparent edges, uniform grid and frame indexing. **Candidate artifact check: 36 PNGs with alpha borders verified.**
3. Render idle/walk/attack/block/hurt/death at 1x and 2x pixel scaling; reject foot sliding, joint deformation, frame-to-frame silhouette jump, mismatched shield and weapon motion.
4. Existing game reference `Sprites.getSprite('knight',...)` compatibility verified in browser. **Not executed in this pass.**
5. `node --test tests/gunnar-animation.test.cjs`; `npm test` and a real combat run must pass before promotion. **Not executed in GitHub CI in this pass.**
6. No production asset replacement, no live deployment or automatic merge without owner approval.

Upstream [Agent Sprite Forge](https://github.com/0x0funky/agent-sprite-forge) is MIT, but its media-generation routes can invoke paid third-party providers. This pilot uses none of those providers or repository scripts. It is an adaptation, not a full upstream installation.
