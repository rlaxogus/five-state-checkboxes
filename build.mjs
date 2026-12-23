// The plugin is plain JavaScript, so building means copying the source out.
import { copyFileSync } from "node:fs";

copyFileSync("src/main.js", "main.js");
