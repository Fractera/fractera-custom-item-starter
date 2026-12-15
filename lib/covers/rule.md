# The cover of a matter — one drawn standard (draw it as SVG code)

Roma, the owner of Fractera, 2026-12-15 (Telegram 1322): «Генерировать картинку, схематическую использовать для обложки и снипета, чтобы
создавать узнаваемую карточку»; 1335, on the covers below: «фиксируем для проекта».

Draw ONE flat illustration that tells what this matter is about at a glance, even small in a messenger's feed.

- Canvas: `<svg xmlns="http://www.w3.org/2000/svg" width="960" height="1260" viewBox="0 0 480 630">`.
- The room: a wall `<rect width="480" height="630" fill="#E9E4DA"/>` and a floor `<rect y="506" width="480" height="124" fill="#BCA88C"/>`.
  You may put one soft circle (`#DBD3C4`, r 150–170) behind the subject.
- ONE subject, big, centred, standing on the floor (its base between y 506 and 545), 60–80 % of the width, with a soft shadow
  ellipse under it (`#A69176`). Nothing important closer than 24 px to an edge.
- Draw what the matter is ABOUT — its topic — never its channel or tool (no phone, laptop, screen or network logo): many matters of one
  channel (ten posts of one blog) must not look alike; the message around the picture already names the channel.
- ONE detail that tells the story (a fallen drawer, steam over a pot, a check mark over the best bar, a signature and a key).
- Only these colours: wall #E9E4DA, #DBD3C4 · floor #BCA88C, #A69176 · wood #C4925F, #AB7A4B, #8A5E38 · ink #3A2A20 · paper #FCFAF5,
  #E2DACB · warm #D9774F, #BC5F3A · leaf #7C9A62 · and ONE accent, blue #3F7FE8 / #2B5FBC, used on one or two small things only.
- Flat shapes only: rect (rounded corners), circle, ellipse, path. No gradients, no filters, no shadows except the floor ellipse, no
  thin outlines; a line only as a thick rounded stroke (steam, a handle, a path). Two tones of one colour give depth (a side darker).
- Never any text, letters, digits, logos, faces or people's names. Nothing of a real person: it may be seen by anybody.
- Code only a drawing: no `<text>`, `<image>`, `<script>`, `<foreignObject>`, no link to a file or an address — the command refuses them.

## Three covers of this standard, drawn by its author — match their hand

The same room, the same simple big subject, the same one telling detail:

- `examples/drawer.svg` — the matter «Как починить выпавший ящик комода за вечер»;
- `examples/menu.svg` — the matter «Меню на неделю для семьи из четырёх»;
- `examples/lease.svg` — the matter «Аренда квартиры: что проверить в договоре».

## Look before you leave it

The command prints the card's picture: open it and look at it as a stranger who sees it once, small, in a feed. The topic is not
clear at a glance, a shape is stray, a word crept in — draw it again ONCE, then stop.
