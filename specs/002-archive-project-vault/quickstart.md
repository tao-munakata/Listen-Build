# Quickstart: 案件削除時の Vault アーカイブの検証

契約: [delete-project.md](./contracts/delete-project.md) / [archive-orphan-vaults.md](./contracts/archive-orphan-vaults.md)

## シナリオ 1: 自動チェック（US1〜US3、本番データに触れない）

```bash
npm run check
```

期待: `Smoke test passed`。001 のサンドボックス上で、削除→アーカイブ、同名作成の衝突回避、
孤立フォルダ整理（確認モード・実行・再実行で0件）が検証される。

## シナリオ 2: 画面から削除（US1、手動）

1. `npm run dev` → http://localhost:3000
2. 新しい案件「archive-demo」を作り、Inbox に1件入れる
3. サイドバーの × → 確認ダイアログに「アーカイブ（vault/_archive）に保管」の文言があること → OK
4. `ls vault/projects/archive-demo` が存在しないこと、`ls vault/_archive/` に `archive-demo-<日時>` があること
5. 監査タブ（または `GET /api/projects/.../audit` は案件削除後に使えないため store.json の auditLogs）で
   `project.delete` の `archivedTo` を確認

## シナリオ 3: 孤立フォルダの整理（US3、本番・人間の確認後に実行）

```bash
node scripts/archive-orphan-vaults.js          # 確認モード: aaa / aios-demo / test の3件のみであること
node scripts/archive-orphan-vaults.js --apply  # 実行
node scripts/archive-orphan-vaults.js          # 0件であること
```

期待: 既存4案件（ai / a2a / inbox / aios）のフォルダは変化なし（`git status -- vault/projects` で
上記3フォルダの削除のみ、`vault/_archive/` に3フォルダ追加）。
