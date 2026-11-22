// Registers scripts/test-loader.mjs; used via `node --import` in the `test` script.
import { register } from "node:module";

register("./test-loader.mjs", import.meta.url);
