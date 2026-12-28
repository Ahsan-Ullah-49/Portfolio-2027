// Runs after every build of the site: what the site tells AI assistants (`llms.txt`) is also what its own agent knows.
import { copyFile } from "node:fs/promises";
import path from "node:path";
await copyFile(
  path.join(import.meta.dirname, "..", "out", "llms.txt"),
  path.join(import.meta.dirname, "knowledge.txt"),
);
console.log("the agent has read the new site");
