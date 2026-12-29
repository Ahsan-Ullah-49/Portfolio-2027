// Runs after every build of the site: what the site tells AI assistants (`llms-full.txt`) is also what its own agent knows.
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
const text = await readFile(path.join(import.meta.dirname, "..", "out", "llms-full.txt"), "utf8");
// A module and not a text file, so every host packs it together with the code.
await writeFile(
  path.join(import.meta.dirname, "knowledge.mjs"),
  `// Written by learn.mjs with every build of the site. Do not edit it by hand.\nexport const facts = [\n${text
    .split(/\r?\n/)
    .map((line) => `  ${JSON.stringify(line)},\n`)
    .join("")}].join("\\n");\n`,
);
console.log("the agent has read the new site");
