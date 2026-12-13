# Data Model: 案件削除時の Vault アーカイブ

store.json のスキーマは変更しない。ファイル配置と監査ログ detail の追加のみ。

## ProjectVaultFolder（案件フォルダ）— 既存

| 項目 | 内容 |
|------|------|
| `path` | `<VAULT_ROOT>/<slug>`（既定 `vault/projects/<slug>`） |
| `slug` | 案件の識別名。新規作成時は、既存案件の slug **および** 既存の案件フォルダ名と重複しない値（FR-008） |

## Archive（アーカイブ）— 新規

| 項目 | 内容 |
|------|------|
| `root` | `ARCHIVE_ROOT = <dirname(VAULT_ROOT)>/_archive`（既定 `vault/_archive`） |
| `name` | `<slug>-<YYYYMMDDTHHMMSSZ>`。同名が既にあれば `-2`, `-3` … を付加（既存を上書きしない） |
| `contents` | 元の案件フォルダの中身をそのまま（ファイルの削除・改変なし） |

- **状態遷移**: 案件フォルダ（`projects/<slug>`） → アーカイブ（`_archive/<name>`）。逆方向（復元）は手動。

## OrphanVaultFolder（孤立フォルダ）— 派生

| 項目 | 内容 |
|------|------|
| `slug` | `VAULT_ROOT` 直下のディレクトリ名で、store の `projects[].slug` に存在しないもの |
| `fileCount` | 配下のファイル数（確認モードで表示） |

## AuditLog.detail の追加項目

| action | 追加される detail |
|--------|-------------------|
| `project.delete` | `archivedTo`: Vault 基準の相対パス（例 `_archive/test-20261214T061500Z`）、フォルダが無かった場合は `null` |
| `vault.archive_orphan`（新規） | `slug`, `archivedTo`, `fileCount` |
