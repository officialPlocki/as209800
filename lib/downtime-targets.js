const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const DEFAULT_INTERVAL_MS = 30000;
const DEFAULT_TIMEOUT_SECONDS = 2;

function extractArrayLiteral(source, key) {
  const keyIndex = source.indexOf(`${key}:`);
  if (keyIndex === -1) return null;

  const bracketStart = source.indexOf("[", keyIndex);
  if (bracketStart === -1) return null;

  let depth = 0;
  for (let i = bracketStart; i < source.length; i += 1) {
    const ch = source[i];
    if (ch === "[") depth += 1;
    if (ch === "]") depth -= 1;
    if (depth === 0) {
      return source.slice(bracketStart, i + 1);
    }
  }
  return null;
}

function loadDatacentersFromAsnConfig() {
  try {
    const asnConfigPath = path.join(process.cwd(), "lib", "asn-config.ts");
    const source = fs.readFileSync(asnConfigPath, "utf8");
    const literal = extractArrayLiteral(source, "datacenters");
    if (!literal) return [];

    const parsed = vm.runInNewContext(`(${literal})`);
    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter((dc) => dc && typeof dc.id === "string" && Array.isArray(dc.monitoringTargets))
      .map((dc) => ({
        id: dc.id,
        name: typeof dc.name === "string" ? dc.name : dc.id,
        ips: dc.monitoringTargets.filter((ip) => typeof ip === "string"),
      }))
      .filter((dc) => dc.ips.length > 0);
  } catch {
    return [];
  }
}

function getDowntimeConfig() {
  const datacenters = loadDatacentersFromAsnConfig();
  return {
    intervalMs: DEFAULT_INTERVAL_MS,
    timeoutSeconds: DEFAULT_TIMEOUT_SECONDS,
    datacenters,
  };
}

module.exports = {
  getDowntimeConfig,
};
