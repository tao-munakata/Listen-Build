# Data Model: スモークチェックの本番データ分離

本機能は永続データのスキーマを変更しない。チェック実行中だけ存在する概念を記す。

## CheckSandbox（チェック用一時保存先）

| 項目 | 内容 |
|------|------|
| `dir` | `os.tmpdir()` 配下の `listenbuild-check-XXXXXX`（実行ごとに一意） |
| `dataFile` | `<dir>/store.json` |
| `vaultRoot` | `<dir>/vault/projects` |

- **ライフサイクル**: 作成（チェック開始時）→ 使用（検証中）→ 削除（成功・失敗とも終了時）
- **検証ルール**: `store.DATA_FILE === dataFile` かつ `store.VAULT_ROOT === vaultRoot` でなければ、書き込み前に失敗終了。

## ProductionFingerprint（本番データの指紋）

| 項目 | 内容 |
|------|------|
| `targets` | 保護対象パスの一覧（既定の `data/store.json`・`vault/projects`、および開発者が指定していた保存先） |
| `files` | 各対象配下のファイルについて「相対パス → SHA-256」。対象が存在しない場合は `null` |

- **検証ルール**: チェック開始前と終了時の指紋が完全一致すること（FR-002 / SC-001）。
- 本番データは**読み取りのみ**。

## 既存エンティティ（変更なし）

Project / Inbox / Entry / AuditLog は `store.js` の既存定義のまま。チェックでは一時保存先上に作成される。
