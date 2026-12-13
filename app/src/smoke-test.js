// Smoke check: runs against a throwaway sandbox so production data is never touched.
// See specs/001-isolate-smoke-test/ for the spec, plan and contract.
const assert = require("assert");
const crypto = require("crypto");
const fs = require("fs");
const os = require("os");
const path = require("path");

const REPO_ROOT = path.resolve(__dirname, "../..");

// T002: resolve production paths to protect, before overriding env.
function productionTargets() {
  const original = {
    root: process.env.AI_DEV_OS_ROOT,
    data: process.env.AI_DEV_OS_DATA,
    vault: process.env.AI_DEV_OS_VAULT
  };
  const root = path.resolve(original.root || REPO_ROOT);
  const targets = [
    path.join(REPO_ROOT, "data/store.json"),
    path.join(REPO_ROOT, "vault/projects"),
    path.resolve(root, original.data || "data/store.json"),
    path.resolve(root, original.vault || "vault/projects")
  ];
  return [...new Set(targets)];
}

// T005: read-only fingerprint of production data.
function hashFile(file) {
  return crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
}

function walk(dir, base, out) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, base, out);
    else if (entry.isFile()) out[path.relative(base, full)] = hashFile(full);
  }
  return out;
}

function fingerprint(targets) {
  const result = {};
  for (const target of targets) {
    if (!fs.existsSync(target)) result[target] = null;
    else if (fs.statSync(target).isDirectory()) result[target] = walk(target, target, {});
    else result[target] = hashFile(target);
  }
  return result;
}

function changedTargets(before, after) {
  return Object.keys(before).filter(
    (target) => JSON.stringify(before[target]) !== JSON.stringify(after[target])
  );
}

const targets = productionTargets();
const before = fingerprint(targets);

// T003: per-run sandbox; env is overridden unconditionally before store is loaded.
const sandboxDir = fs.mkdtempSync(path.join(os.tmpdir(), "listenbuild-check-"));
const sandbox = {
  dir: sandboxDir,
  dataFile: path.join(sandboxDir, "store.json"),
  vaultRoot: path.join(sandboxDir, "vault", "projects")
};
process.env.AI_DEV_OS_DATA = sandbox.dataFile;
process.env.AI_DEV_OS_VAULT = sandbox.vaultRoot;

// T010: always clean up the sandbox, pass or fail.
try {
  const store = require("./store");

  // T004: guard before any write.
  if (store.DATA_FILE !== sandbox.dataFile || store.VAULT_ROOT !== sandbox.vaultRoot) {
    throw new Error(
      `Refusing to run: store paths are outside the check sandbox ` +
        `(DATA_FILE=${store.DATA_FILE}, VAULT_ROOT=${store.VAULT_ROOT})`
    );
  }

  // T008: original four-step check, unchanged.
  const { createProject, createInbox, routeInbox, listEntries } = store;

  const project = createProject({ name: `Smoke Test ${Date.now()}`, description: "Automated local check" });
  const inbox = createInbox(project.slug, {
    source: "test",
    sourceAi: "codex",
    rawContent: "API設計を改善したい。DB schema と Docker 構成も整理する。"
  });
  assert.equal(inbox.classifiedTag, "DESIGN");

  const routed = routeInbox(inbox.id, { category: "design", title: "Smoke routed design" });
  assert.equal(routed.entry.category, "design");

  const entries = listEntries(project.slug, "design");
  assert(entries.some((entry) => entry.id === routed.entry.id));

  // T006: prove production data is unchanged.
  const changed = changedTargets(before, fingerprint(targets));
  assert.deepStrictEqual(changed, [], `Production data changed during check: ${changed.join(", ")}`);

  console.log("Smoke test passed");
} finally {
  try {
    fs.rmSync(sandbox.dir, { recursive: true, force: true });
  } catch (error) {
    console.warn(`Warning: could not remove check sandbox ${sandbox.dir}: ${error.message}`);
  }
}
