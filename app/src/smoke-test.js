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
    path.join(REPO_ROOT, "vault"),
    path.resolve(root, original.data || "data/store.json"),
    path.resolve(root, original.vault || "vault/projects"),
    path.join(path.dirname(path.resolve(root, original.vault || "vault/projects")), "_archive")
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

  // 002 US1: deleting a project archives its vault folder.
  const { deleteProject, listOrphanVaults, archiveOrphanVaults, VAULT_ROOT, ARCHIVE_ROOT } = store;
  const listFiles = (dir) => Object.keys(walk(dir, dir, {})).sort();
  const lastAudit = () => JSON.parse(fs.readFileSync(sandbox.dataFile, "utf8")).auditLogs[0];

  const doomed = createProject({ name: "Archive Me" });
  createInbox(doomed.slug, { source: "test", sourceAi: "codex", rawContent: "アーカイブ確認" });
  const doomedDir = path.join(VAULT_ROOT, doomed.slug);
  const filesBefore = listFiles(doomedDir);
  assert(filesBefore.length > 0);
  const deleted = deleteProject(doomed.slug);
  assert.equal(fs.existsSync(doomedDir), false, "project folder should be gone after delete");
  assert.match(deleted.archivedTo, /^_archive\/archive-me-\d{8}T\d{6}Z/);
  const archivedDir = path.join(path.dirname(VAULT_ROOT), deleted.archivedTo);
  assert.deepStrictEqual(listFiles(archivedDir), filesBefore, "archive must keep every file");
  assert.equal(lastAudit().action, "project.delete");
  assert.equal(lastAudit().detail.archivedTo, deleted.archivedTo);

  const doomedAgain = createProject({ name: "Archive Me" });
  const deletedAgain = deleteProject(doomedAgain.slug);
  assert.notEqual(deletedAgain.archivedTo, deleted.archivedTo, "second archive must not overwrite the first");
  assert(fs.existsSync(archivedDir));

  const folderless = createProject({ name: "No Folder" });
  fs.rmSync(path.join(VAULT_ROOT, folderless.slug), { recursive: true, force: true });
  assert.equal(deleteProject(folderless.slug).archivedTo, null);

  // 002 US2: a new project never reuses a leftover folder.
  fs.mkdirSync(path.join(VAULT_ROOT, "collide"), { recursive: true });
  fs.writeFileSync(path.join(VAULT_ROOT, "collide", "old.md"), "old\n");
  const collide = createProject({ name: "collide" });
  assert.equal(collide.slug, "collide-2");
  assert.equal(fs.existsSync(path.join(VAULT_ROOT, collide.slug, "old.md")), false);
  assert.equal(createProject({ name: "fresh name" }).slug, "fresh-name");

  // 002 US3: orphan folders are listed and archived once, live projects untouched.
  for (const name of ["orphan-a", "orphan-b"]) {
    fs.mkdirSync(path.join(VAULT_ROOT, name, "inbox"), { recursive: true });
    fs.writeFileSync(path.join(VAULT_ROOT, name, "inbox", "note.md"), `${name}\n`);
  }
  const liveDir = path.join(VAULT_ROOT, project.slug);
  const liveFiles = listFiles(liveDir);
  assert.deepStrictEqual(
    listOrphanVaults().map((orphan) => orphan.slug),
    ["collide", "orphan-a", "orphan-b"]
  );
  const archivedOrphans = archiveOrphanVaults();
  assert.equal(archivedOrphans.length, 3);
  assert.deepStrictEqual(listOrphanVaults(), []);
  assert.deepStrictEqual(listFiles(liveDir), liveFiles, "live project folder must not change");
  const audits = JSON.parse(fs.readFileSync(sandbox.dataFile, "utf8")).auditLogs;
  assert.equal(audits.filter((log) => log.action === "vault.archive_orphan").length, 3);
  assert.deepStrictEqual(archiveOrphanVaults(), [], "second run must be a no-op");
  assert(fs.readdirSync(ARCHIVE_ROOT).length >= 5);

  // 001: prove production data is unchanged.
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
