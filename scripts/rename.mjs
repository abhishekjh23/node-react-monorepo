#!/usr/bin/env node
/**
 * Rebrands the workspace scope: `@app/*` becomes `@<your-name>/*` across every
 * manifest, import, Dockerfile and compose file.
 *
 * Run with: pnpm rename my-project
 *
 * Deliberately narrow — it rewrites the scope and the root package name, and
 * nothing else. Titles, the README and the Postgres database name are yours to
 * edit, because guessing at those does more harm than good.
 */
import { readFileSync, writeFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const CURRENT_SCOPE = "app";

const SKIP_DIRS = new Set(["node_modules", ".git", "dist", "coverage", ".next", "build"]);
const EXTENSIONS = [".ts", ".tsx", ".json", ".yaml", ".yml", ".md", ".mjs", ".js"];
const EXTRA_FILES = new Set(["Dockerfile", ".npmrc"]);

const c = { reset: "\x1b[0m", bold: "\x1b[1m", dim: "\x1b[2m", red: "\x1b[31m", green: "\x1b[32m" };

function fail(message) {
  console.error(`${c.red}✖ ${message}${c.reset}`);
  process.exit(1);
}

/**
 * npm scope rules, enforced up front: a bad name would otherwise be written
 * into every manifest and only fail later, at install time.
 */
function validate(name) {
  if (!/^[a-z0-9][a-z0-9._-]*$/.test(name)) {
    fail(
      `"${name}" is not a valid npm scope.\n` +
        "  Use lowercase letters, digits, hyphens, dots or underscores, starting with a letter or digit.",
    );
  }
  if (name === CURRENT_SCOPE) {
    fail(`The scope is already "@${name}".`);
  }
}

function* walk(dir) {
  for (const entry of readdirSync(dir)) {
    if (SKIP_DIRS.has(entry)) continue;

    const path = join(dir, entry);
    if (statSync(path).isDirectory()) {
      yield* walk(path);
    } else if (EXTENSIONS.some((ext) => entry.endsWith(ext)) || EXTRA_FILES.has(entry)) {
      yield path;
    }
  }
}

function main() {
  const name = process.argv[2];

  if (!name) {
    console.error("Usage: pnpm rename <new-scope>\n\nExample: pnpm rename acme");
    process.exit(1);
  }

  validate(name);

  // Word-boundary-free on purpose: "@app/" is distinctive enough that a plain
  // replacement cannot collide with ordinary prose or another package name.
  const scopePattern = new RegExp(`@${CURRENT_SCOPE}/`, "g");
  const changed = [];

  for (const path of walk(ROOT)) {
    const before = readFileSync(path, "utf8");
    let after = before.replace(scopePattern, `@${name}/`);

    // The root manifest's own `name` field is not scoped, so it needs its own pass.
    if (relative(ROOT, path) === "package.json") {
      after = after.replace(/"name":\s*"node-react-monorepo"/, `"name": "${name}"`);
    }

    if (after !== before) {
      writeFileSync(path, after);
      changed.push(relative(ROOT, path));
    }
  }

  if (changed.length === 0) {
    fail(`Nothing to rename — no references to "@${CURRENT_SCOPE}/" found.`);
  }

  console.log(
    `${c.green}✔${c.reset} Renamed @${CURRENT_SCOPE}/* → @${name}/* in ${changed.length} files:\n`,
  );
  for (const path of changed) {
    console.log(`  ${c.dim}${path}${c.reset}`);
  }
  console.log(
    `\n${c.bold}Next:${c.reset} run \`pnpm install\` to update the lockfile, then edit this script's\n` +
      `CURRENT_SCOPE (or delete the script) so a future rename starts from "@${name}".`,
  );
}

main();
