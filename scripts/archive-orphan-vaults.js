#!/usr/bin/env node
// Archive vault folders that have no matching project in store.json.
// Default is a dry run; pass --apply to move them into vault/_archive.
// See specs/002-archive-project-vault/contracts/archive-orphan-vaults.md
require("../app/src/env").loadEnv();
const { VAULT_ROOT, listOrphanVaults, archiveOrphanVaults } = require("../app/src/store");

const apply = process.argv.includes("--apply");

try {
  const orphans = listOrphanVaults();
  console.log(`Vault: ${VAULT_ROOT}`);
  if (orphans.length === 0) {
    console.log("孤立フォルダはありません");
    process.exit(0);
  }

  if (!apply) {
    console.log(`孤立フォルダ: ${orphans.length} 件`);
    const width = Math.max(...orphans.map((orphan) => orphan.slug.length));
    for (const orphan of orphans) {
      console.log(`  ${orphan.slug.padEnd(width)}  ${String(orphan.fileCount).padStart(3)} files`);
    }
    console.log("（確認モード: 何も変更していません。実行するには --apply を付けてください）");
    process.exit(0);
  }

  const results = archiveOrphanVaults();
  for (const result of results) {
    console.log(`archived: ${result.slug} -> ${result.archivedTo} (${result.fileCount} files)`);
  }
  console.log(`${results.length} 件をアーカイブしました`);
} catch (error) {
  console.error(`エラー: ${error.message}`);
  process.exit(1);
}
