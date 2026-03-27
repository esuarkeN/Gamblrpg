# GamblRPG DALL-E Tile-First Asset Prompts

Use each block as its own separate prompt.

For the world map, modular tiles are better than scenic single images.

The target asset logic is:

1. Seamless base ground tiles
2. Transparent transition overlay tiles
3. Transparent props
4. Transparent landmark icons
5. Splash and loading art

For tile prompts, the image must behave like a reusable game tile, not like an illustration.

## 01. Overworld Visual Bible

```text
Create one visual development image for the overworld of a dark-fantasy roguelite called GamblRPG: Wheel of Bad Decisions.

Strict top-down orthographic 2D game art. Stylized hand-painted premium indie game look. Not photorealistic. Not pixel art. No isometric angle. No perspective tilt. No cinematic framing. No characters. No UI. No text. No labels. No border. No frame.

Show the full world language: cursed roads, mossy forest paths, ruined city stone, dungeon approaches, shrine spaces, plague sewer entrances, crypt gates, campfires, lanterns, ember glow, damp grime, cracked earth, worn masonry, ominous but beautiful dark-fantasy atmosphere.

The image should feel cohesive, readable from gameplay distance, high-stakes, seductive, unlucky, premium, and clearly designed for a top-down world map that the player returns to after each dungeon run.

Palette: charcoal, moss green, muddy brown, worn tan stone, ash gray, sickly teal, muted gold, ember orange.
```

## 02. Forest Base Tile

```text
Create exactly one seamless square base terrain tile for a top-down dark-fantasy game map.

Terrain type: forest ground.

Strict top-down orthographic game asset. Stylized hand-painted premium indie game art. Not photorealistic. Not pixel art. No props. No characters. No UI. No text. No labels. No border. No frame.

The image must behave like a reusable map tile. The full square should be surface only: dense moss, damp soil, tangled roots, sparse grass, subtle leaf litter, light ruin fragments.

Important technical constraints: perfectly seamless on all four edges, tileable left-right and top-bottom, repeatable in all directions, no unique center focal point, no single object that breaks repetition, no edge lighting mismatch, no dramatic shadow crossing the edge.

Mood: overgrown, damp, quietly cursed, adventurous.
```

## 03. Forest Variant Tile

```text
Create exactly one seamless square alternate forest base terrain tile for a top-down dark-fantasy game map.

Strict top-down orthographic game asset. Stylized hand-painted premium indie game art. Not photorealistic. Not pixel art. No props. No characters. No UI. No text. No labels. No border. No frame.

The tile must match an existing mossy forest-floor tile family, but provide a second variation for visual repetition control. Surface only: wetter soil patches, moss variation, finer roots, scattered grass, subtle organic breakup.

Important technical constraints: perfectly seamless on all four edges, same material language as other forest base tiles, no center focal object, no unique diagonal feature that cannot repeat, no edge lighting mismatch.
```

## 04. Cracked Road Base Tile

```text
Create exactly one seamless square base terrain tile for a top-down dark-fantasy game map.

Terrain type: cracked cursed road.

Strict top-down orthographic game asset. Stylized hand-painted premium indie game art. Not photorealistic. Not pixel art. No props. No characters. No UI. No text. No labels. No border. No frame.

The full square should be surface only: packed earth, worn travel marks, wagon wear, dust, gravel, cracks, old damage, readable at gameplay distance.

Important technical constraints: perfectly seamless on all four edges, tileable in all directions, no single hero crack shape, no centered composition, no edge lighting mismatch, no hard cast shadow.

Mood: dangerous road, high-stakes travel, worn by bad decisions.
```

## 05. Cracked Road Variant Tile

```text
Create exactly one seamless square alternate cracked-road base terrain tile for a top-down dark-fantasy game map.

Strict top-down orthographic game asset. Stylized hand-painted premium indie game art. Not photorealistic. Not pixel art. No props. No characters. No UI. No text. No labels. No border. No frame.

The tile must match an existing cursed-road tile family, but provide a second variation. Surface only: packed earth, worn ruts, dust, broken gravel, uneven crack rhythm, readable from far away.

Important technical constraints: perfectly seamless on all four edges, same material language as other road tiles, no unique center crack, no edge lighting mismatch, no dramatic one-off feature.
```

## 06. Ruined City Stone Base Tile

```text
Create exactly one seamless square base terrain tile for a top-down dark-fantasy game map.

Terrain type: ruined city stone.

Strict top-down orthographic game asset. Stylized hand-painted premium indie game art. Not photorealistic. Not pixel art. No props. No characters. No UI. No text. No labels. No border. No frame.

The full square should be surface only: worn stone slabs, chipped edges, fine cracks, dirt in joints, soot, small moss intrusion, old urban decay, readable slab rhythm.

Important technical constraints: perfectly seamless on all four edges, tileable in all directions, no center focal feature, no decorative object, no edge lighting mismatch, no one-off large crack shape.

Mood: black market district, old prosperity turned rotten.
```

## 07. Ruined City Stone Variant Tile

```text
Create exactly one seamless square alternate ruined-city-stone base terrain tile for a top-down dark-fantasy game map.

Strict top-down orthographic game asset. Stylized hand-painted premium indie game art. Not photorealistic. Not pixel art. No props. No characters. No UI. No text. No labels. No border. No frame.

The tile must match an existing ruined city stone tile family, but provide a second variation. Surface only: slab pattern variation, softer dirt pockets, chipped joints, soot, subtle moss.

Important technical constraints: perfectly seamless on all four edges, same material language as other city-stone tiles, no unique centerpiece, no edge lighting mismatch.
```

## 08. Dungeon Stone Base Tile

```text
Create exactly one seamless square base terrain tile for a top-down dark-fantasy game map.

Terrain type: dungeon stone.

Strict top-down orthographic game asset. Stylized hand-painted premium indie game art. Not photorealistic. Not pixel art. No props. No characters. No UI. No text. No labels. No border. No frame.

The full square should be surface only: cold stone blocks, dark grout lines, damp patches, erosion, grime, oppressive underground structure, readable block rhythm at gameplay distance.

Important technical constraints: perfectly seamless on all four edges, tileable in all directions, no central focal object, no unique large crack, no edge lighting mismatch, no dramatic shadow.

Mood: oppressive, ancient, lethal, cursed.
```

## 09. Dungeon Stone Variant Tile

```text
Create exactly one seamless square alternate dungeon-stone base terrain tile for a top-down dark-fantasy game map.

Strict top-down orthographic game asset. Stylized hand-painted premium indie game art. Not photorealistic. Not pixel art. No props. No characters. No UI. No text. No labels. No border. No frame.

The tile must match an existing dungeon stone tile family, but provide a second variation. Surface only: alternate stone rhythm, grime pockets, dampness, dark joints, slightly different wear pattern.

Important technical constraints: perfectly seamless on all four edges, same material language as other dungeon tiles, no central focal object, no edge lighting mismatch.
```

## 10. Cursed Water Base Tile

```text
Create exactly one seamless square base terrain tile for a top-down dark-fantasy game map.

Terrain type: cursed shallow water.

Strict top-down orthographic game asset. Stylized hand-painted premium indie game art. Not photorealistic. Not pixel art. No shore. No props. No characters. No UI. No text. No labels. No border. No frame.

The full square should be surface only: murky water, oily ripple logic, sickly blue-green variation, faint slime, subtle reflections, rot and contamination, readable from far away.

Important technical constraints: perfectly seamless on all four edges, tileable in all directions, no isolated wave event, no shoreline, no unique splash shape, no edge lighting mismatch.

Mood: diseased, unnatural, cold.
```

## 11. Cursed Water Variant Tile

```text
Create exactly one seamless square alternate cursed-water base terrain tile for a top-down dark-fantasy game map.

Strict top-down orthographic game asset. Stylized hand-painted premium indie game art. Not photorealistic. Not pixel art. No shore. No props. No characters. No UI. No text. No labels. No border. No frame.

The tile must match an existing cursed-water tile family, but provide a second variation. Surface only: alternate ripple rhythm, murky depth variation, slime drift patterns, subtle toxic highlights.

Important technical constraints: perfectly seamless on all four edges, same material language as other cursed-water tiles, no unique center event, no edge lighting mismatch.
```

## 12. Forest Transition Overlay Sheet

```text
Create a modular transition overlay sheet for a top-down dark-fantasy game map.

Strict top-down orthographic game asset. Stylized hand-painted premium indie game art. Not photorealistic. Not pixel art. Transparent background. No props. No characters. No UI. No text. No labels. No border. No frame.

Material: forest ground overlay only. Show moss, roots, grass, damp soil, and organic irregular edges.

Create the image as a clean 4 by 4 grid of 16 square transition overlay tiles. Each tile must be a transparent overlay fragment meant to sit on top of another terrain tile. The visible forest material should form modular edge and corner shapes suitable for autotiling. Keep the brushwork, scale, and lighting consistent across all 16 cells.

Important constraints: clear modular edge logic, transparent background, no scenic composition, no props, no giant focal roots, no labels on the grid.
```

## 13. Road Transition Overlay Sheet

```text
Create a modular transition overlay sheet for a top-down dark-fantasy game map.

Strict top-down orthographic game asset. Stylized hand-painted premium indie game art. Not photorealistic. Not pixel art. Transparent background. No props. No characters. No UI. No text. No labels. No border. No frame.

Material: cracked road overlay only. Show dust, packed earth, gravel, cracks, and worn route edges.

Create the image as a clean 4 by 4 grid of 16 square transition overlay tiles. Each tile must be a transparent overlay fragment meant to sit on top of another terrain tile. The visible road material should form modular edge and corner shapes suitable for autotiling. Keep scale, lighting, and material density consistent across all 16 cells.

Important constraints: transparent background, modular edge logic, no decorative props, no one-off large crack, no labels on the grid.
```

## 14. City Stone Transition Overlay Sheet

```text
Create a modular transition overlay sheet for a top-down dark-fantasy game map.

Strict top-down orthographic game asset. Stylized hand-painted premium indie game art. Not photorealistic. Not pixel art. Transparent background. No props. No characters. No UI. No text. No labels. No border. No frame.

Material: ruined city stone overlay only. Show broken slab edges, dirt, moss in joints, soot, and urban stone fragments.

Create the image as a clean 4 by 4 grid of 16 square transition overlay tiles. Each tile must be a transparent overlay fragment meant to sit on top of another terrain tile. The visible city-stone material should form modular edge and corner shapes suitable for autotiling. Keep scale, lighting, and slab rhythm consistent across all 16 cells.

Important constraints: transparent background, modular edge logic, no props, no scenic composition, no labels on the grid.
```

## 15. Dungeon Stone Transition Overlay Sheet

```text
Create a modular transition overlay sheet for a top-down dark-fantasy game map.

Strict top-down orthographic game asset. Stylized hand-painted premium indie game art. Not photorealistic. Not pixel art. Transparent background. No props. No characters. No UI. No text. No labels. No border. No frame.

Material: dungeon stone overlay only. Show dark masonry, dampness, heavier grime, cold block edges, oppressive underground wear.

Create the image as a clean 4 by 4 grid of 16 square transition overlay tiles. Each tile must be a transparent overlay fragment meant to sit on top of another terrain tile. The visible dungeon-stone material should form modular edge and corner shapes suitable for autotiling. Keep scale, lighting, and block rhythm consistent across all 16 cells.

Important constraints: transparent background, modular edge logic, no props, no giant focal crack, no labels on the grid.
```

## 16. Water Transition Overlay Sheet

```text
Create a modular transition overlay sheet for a top-down dark-fantasy game map.

Strict top-down orthographic game asset. Stylized hand-painted premium indie game art. Not photorealistic. Not pixel art. Transparent background. No props. No characters. No UI. No text. No labels. No border. No frame.

Material: cursed water overlay only. Show murky water, slime, oily surface variation, dirty wet edges, shallow contaminated pooling.

Create the image as a clean 4 by 4 grid of 16 square transition overlay tiles. Each tile must be a transparent overlay fragment meant to sit on top of another terrain tile. The visible water material should form modular edge and corner shapes suitable for autotiling. Keep scale, lighting, and ripple logic consistent across all 16 cells.

Important constraints: transparent background, modular edge logic, no shoreline scene, no reeds, no props, no labels on the grid.
```

## 17. Bush Prop

```text
Create one single top-down bush prop for a dark-fantasy 2D overworld game.

Strict top-down orthographic isolated game asset. Stylized hand-painted premium indie game prop. Transparent background. Centered in a square canvas with generous padding. No ground tile under the prop. No extra objects. No text. No UI. No border. No frame.

Dense tangled bush with dark leaves, mossy clumps, slightly cursed mood, clear readable silhouette at small size.
```

## 18. Grass Clump Prop

```text
Create one single top-down grass clump prop for a dark-fantasy 2D overworld game.

Strict top-down orthographic isolated game asset. Stylized hand-painted premium indie game prop. Transparent background. Centered in a square canvas with generous padding. No ground tile under the prop. No extra objects. No text. No UI. No border. No frame.

Wild uneven grass, damp and overgrown, compact readable silhouette, suitable for small map decoration.
```

## 19. Rock Cluster Prop

```text
Create one single top-down rock cluster prop for a dark-fantasy 2D overworld game.

Strict top-down orthographic isolated game asset. Stylized hand-painted premium indie game prop. Transparent background. Centered in a square canvas with generous padding. No ground tile under the prop. No extra objects. No text. No UI. No border. No frame.

Small rough stone cluster, worn edges, muted gray palette, readable silhouette at small size.
```

## 20. Skull Prop

```text
Create one single top-down skull prop for a dark-fantasy 2D overworld game.

Strict top-down orthographic isolated game asset. Stylized hand-painted premium indie game prop. Transparent background. Centered in a square canvas with generous padding. No ground tile under the prop. No extra objects. No text. No UI. No border. No frame.

Weathered skull, aged bone color, slightly cracked, grim but readable silhouette, suitable for dungeon decoration.
```

## 21. Bones Prop

```text
Create one single top-down scattered bones prop for a dark-fantasy 2D overworld game.

Strict top-down orthographic isolated game asset. Stylized hand-painted premium indie game prop. Transparent background. Centered in a square canvas with generous padding. No ground tile under the prop. No extra objects. No text. No UI. No border. No frame.

Small broken bone scatter, compact shape, bleak dungeon atmosphere, readable at small size.
```

## 22. Torch Prop

```text
Create one single top-down torch prop for a dark-fantasy 2D overworld game.

Strict top-down orthographic isolated game asset. Stylized hand-painted premium indie game prop. Transparent background. Centered in a square canvas with generous padding. No ground tile under the prop. No extra objects. No text. No UI. No border. No frame.

Wall-torch or mounted torch style, compact flame glow, readable from small size, moody ember lighting.
```

## 23. Barrel Prop

```text
Create one single top-down barrel prop for a dark-fantasy 2D overworld game.

Strict top-down orthographic isolated game asset. Stylized hand-painted premium indie game prop. Transparent background. Centered in a square canvas with generous padding. No ground tile under the prop. No extra objects. No text. No UI. No border. No frame.

Worn wooden barrel with metal bands, readable circular top silhouette, suitable for market and city routes.
```

## 24. Crate Prop

```text
Create one single top-down crate prop for a dark-fantasy 2D overworld game.

Strict top-down orthographic isolated game asset. Stylized hand-painted premium indie game prop. Transparent background. Centered in a square canvas with generous padding. No ground tile under the prop. No extra objects. No text. No UI. No border. No frame.

Worn wooden crate with a clear top-down shape, subtle damage, readable at small size.
```

## 25. Campfire Prop

```text
Create one single top-down campfire prop for a dark-fantasy 2D overworld game.

Strict top-down orthographic isolated game asset. Stylized hand-painted premium indie game prop. Transparent background. Centered in a square canvas with generous padding. No ground tile under the prop. No extra objects. No text. No UI. No border. No frame.

Small ring of stones with warm fire glow and embers, safe-but-fragile mood, compact readable silhouette.
```

## 26. Lantern Prop

```text
Create one single top-down lantern prop for a dark-fantasy 2D overworld game.

Strict top-down orthographic isolated game asset. Stylized hand-painted premium indie game prop. Transparent background. Centered in a square canvas with generous padding. No ground tile under the prop. No extra objects. No text. No UI. No border. No frame.

Small old lantern with warm glow, readable compact silhouette, shrine or dungeon approach mood.
```

## 27. Blood Stain Prop

```text
Create one single top-down blood stain prop for a dark-fantasy 2D overworld game.

Strict top-down orthographic isolated game asset. Stylized hand-painted premium indie game prop. Transparent background. Centered in a square canvas with generous padding. No ground tile under the prop. No extra objects. No text. No UI. No border. No frame.

Irregular dark blood stain, grim atmosphere, readable shape, not too graphic, suitable for dungeon route decoration.
```

## 28. Campfire Sanctuary Landmark Icon

```text
Create one single top-down landmark icon for a campfire sanctuary in a dark-fantasy 2D overworld game.

Strict top-down orthographic isolated game icon. Stylized hand-painted premium indie game landmark. Transparent background. Centered in a square canvas with generous padding. No text. No UI. No border. No frame.

Campfire, stones, bedroll hints, safe rest-stop energy, warm ember glow, compact and readable silhouette.
```

## 29. Black Market Landmark Icon

```text
Create one single top-down landmark icon for the Black Market in a dark-fantasy 2D overworld game.

Strict top-down orthographic isolated game icon. Stylized hand-painted premium indie game landmark. Transparent background. Centered in a square canvas with generous padding. No text. No UI. No border. No frame.

Crooked stalls, dark canopy cloth, crates, lanterns, illicit trade vibe, compact silhouette, readable at small size, luxurious but shady atmosphere.
```

## 30. Tavern Of Regret Landmark Icon

```text
Create one single top-down landmark icon for Tavern of Regret in a dark-fantasy 2D overworld game.

Strict top-down orthographic isolated game icon. Stylized hand-painted premium indie game landmark. Transparent background. Centered in a square canvas with generous padding. No text. No UI. No border. No frame.

Worn tavern building, warm windows, damaged roof, cozy but dangerous mood, readable silhouette, compact composition.
```

## 31. Crimson Arena Landmark Icon

```text
Create one single top-down landmark icon for the Crimson Arena in a dark-fantasy 2D overworld game.

Strict top-down orthographic isolated game icon. Stylized hand-painted premium indie game landmark. Transparent background. Centered in a square canvas with generous padding. No text. No UI. No border. No frame.

Circular fighting pit or arena structure, stone and crimson cloth accents, dramatic but compact silhouette, readable at small size.
```

## 32. Shrine Landmark Icon

```text
Create one single top-down landmark icon for a cursed woodland shrine in a dark-fantasy 2D overworld game.

Strict top-down orthographic isolated game icon. Stylized hand-painted premium indie game landmark. Transparent background. Centered in a square canvas with generous padding. No text. No UI. No border. No frame.

Ancient altar, candles, carved stones, moss, faint mystical glow, eerie sacred mood, compact readable silhouette.
```

## 33. Plague Sewers Landmark Icon

```text
Create one single top-down landmark icon for the Plague Sewers in a dark-fantasy 2D overworld game.

Strict top-down orthographic isolated game icon. Stylized hand-painted premium indie game landmark. Transparent background. Centered in a square canvas with generous padding. No text. No UI. No border. No frame.

Sewer grate entrance, damp masonry, pipe hints, sickly green glow, contaminated underground mood, compact readable silhouette.
```

## 34. Forked Dungeon Landmark Icon

```text
Create one single top-down landmark icon for a Forked Dungeon in a dark-fantasy 2D overworld game.

Strict top-down orthographic isolated game icon. Stylized hand-painted premium indie game landmark. Transparent background. Centered in a square canvas with generous padding. No text. No UI. No border. No frame.

Split stair or double gate dungeon entrance, dark stone, ominous depth, branching-path feeling, compact readable silhouette.
```

## 35. Crypt Landmark Icon

```text
Create one single top-down landmark icon for a crypt entrance in a dark-fantasy 2D overworld game.

Strict top-down orthographic isolated game icon. Stylized hand-painted premium indie game landmark. Transparent background. Centered in a square canvas with generous padding. No text. No UI. No border. No frame.

Stone tomb gate, broken grave markers, slight fog mood, cursed and ancient feeling, compact readable silhouette.
```

## 36. Splash Art

```text
Create splash art for a dark-fantasy roguelite called GamblRPG: Wheel of Bad Decisions.

Strict top-down world-map presentation, not isometric, not side view, not character portrait art. Stylized hand-painted premium indie game art. No UI. No labels. No text overlay.

Show a cursed overworld with roads connecting a campfire sanctuary, black market, tavern, crimson arena, shrine, plague sewers, forked dungeon, and crypt. The world should feel moody, seductive, unlucky, high-stakes, and premium. Use ember glow, mossy ruins, cracked earth, ruined stone, dungeon darkness, and dangerous beauty.

Palette: charcoal, moss green, muddy brown, worn tan stone, muted gold, ember orange, sickly teal.
```

## 37. Loading Screen Art

```text
Create loading screen art for the world of GamblRPG: Wheel of Bad Decisions.

Stylized hand-painted premium indie game art. Dark-fantasy mood. No UI. No text. No labels. No frame.

Show the overworld as a dangerous network of cursed routes, campfires, market lights, shrine glow, sewer sickness, and looming dungeon gates. The image should feel atmospheric, readable, premium, and directly tied to a top-down world-map game loop where the player repeatedly leaves the map for risky actions and returns to it afterward.
```
