# Design

## Home: the hall of giants
THESIS: the homepage is not a menu of cards but a building. Floors are fields; on each floor the giants stand in a row, and whoever stands in the centre takes over the whole room. Refuses the category default of a grid of avatar cards.

OWN-WORLD: there is no single site palette on the home page. The room belongs to the person in the centre:
- Buffett: Omaha newsprint. Ivory newsprint ground #efe7d4, column rules, a ticker-tape band of real yearly Berkshire figures, a nameplate-scale blackletter-free serif wordmark BUFFETT, Berkshire navy #1b2a4a, Coca-Cola red #c4161c in small doses.
- Munger: a private library. Bottle-green leather #17302a, parchment #e9dfc3, ink #1d1a14, brass; floating latticework of mental models (lines and nodes); engraved classical capitals.
- Jobs: keynote stage. True black #000, one cold spotlight cone, tight grotesk display, a blue #2997ff used once; "One more thing…" flickers.
- Coming-soon floors (Science, Literature): an unlit floor, dust-grey #2a2a2c, silhouettes only.
Shared chrome: a lift-style floor indicator on the left (floor numbers + field names), language toggle and Random/List on top. Chrome recolours with the room.

STORY: the visitor sees one giant, large and alive, knows who it is from face and name, sees the others dim at the sides, learns the two axes from the floor indicator and arrows, and taps the centre giant to enter the hall.

FIRST VIEWPORT: centre portrait full-body, 62–72vh tall, standing on the floor line; neighbours at ±1 scaled 0.62, darkened, rotated in perspective; background wordmark spans the width behind the figure; name, years and one sourced line under the figure; floor indicator left; enter action is the figure itself plus a labelled button.

FORM: brief-pinned worlds (owner, 2026-12-11), no concept roll.

## Rules
- Portraits are full-body, stylized painterly illustration (one consistent style for all giants), transparent background, labelled "AI 生成插画 / AI illustration".
- Room changes cross-fade every layer (ground, texture, wordmark, light) over ~700ms with the figure change; floor changes slide vertically like a lift with the floor number rolling.
- The centre figure breathes (subtle scale/translate) and follows pointer/gyro parallax; a looping micro-motion video replaces it when available. prefers-reduced-motion: no breathing, no parallax, no video, instant room change.
- Type per room: Buffett "Old Standard TT" + "Courier Prime" numbers; Munger "Cormorant SC"-free: use "IM Fell English" display; Jobs "Inter Tight" 800 tight. Chinese: "Noto Serif SC" (Buffett, Munger), system sans (Jobs).
