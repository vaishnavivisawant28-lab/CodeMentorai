/**
 * Auto-increments the build number in version.json before every build.
 * Run via: node scripts/bump-build.mjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const versionPath = resolve(root, "version.json");

const v = JSON.parse(readFileSync(versionPath, "utf8"));
v.build += 1;
v.lastBuilt = new Date().toISOString();

writeFileSync(versionPath, JSON.stringify(v, null, 2) + "\n", "utf8");

const semver = `${v.major}.${v.minor}.${v.patch}`;
console.log(`[bump-build] v${semver} build ${v.build} — ${v.lastBuilt}`);

// Print as JSON so the caller can parse it if needed
console.log(`BUILD_INFO=${JSON.stringify(v)}`);
