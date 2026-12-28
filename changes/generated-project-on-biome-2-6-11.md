**A generated project is formatted by Biome 2.6.11.** `init` pins `@biomejs/biome` 2.6.11, the version the kit and the example run, and the `$schema` of the `biome.json` it writes names it. This version writes a type alias on several lines only when it does not fit the line width: a union of a few short members goes back on one line.

To move: nothing is required, a project that stays on 2.6.9 keeps working; to follow, `npm i -D -E @biomejs/biome@2.6.11` and set the `$schema` of `biome.json` to `https://biomejs.dev/schemas/2.6.11/schema.json`, then `npm run format`.
