// Node module-resolution hook for `npm test` only (not used by Next.js).
// Lets lib/*.test.ts import app modules that use the project's "@/..." path
// alias (see tsconfig.json) and extensionless relative imports.
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function resolveFile(base) {
  for (const candidate of [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")]) {
    if (path.extname(candidate) && existsSync(candidate)) return pathToFileURL(candidate).href;
  }
  return undefined;
}

export async function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith("@/")) {
    const url = resolveFile(path.join(projectRoot, specifier.slice(2)));
    if (url) return nextResolve(url, context);
  }
  if (/^\.\.?\//.test(specifier) && !path.extname(specifier) && context.parentURL?.startsWith("file:")) {
    const url = resolveFile(path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier));
    if (url) return nextResolve(url, context);
  }
  return nextResolve(specifier, context);
}
