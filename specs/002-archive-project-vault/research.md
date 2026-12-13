# Research: 案件削除時の Vault アーカイブ

## R1. アーカイブ領域の場所

- **Decision**: `ARCHIVE_ROOT = path.join(path.dirname(VAULT_ROOT), "_archive")`（既定 `vault/_archive/`）。
- **Rationale**: Vault 内（FR-003）でありつつ、案件フォルダ一覧 `vault/projects/` の外なので、
  孤立フォルダ判定や案件フォルダ列挙に混ざらない。`VAULT_ROOT` から導出するため、
  001 のサンドボックス（`<tmp>/vault/projects`）でも自動的に `<tmp>/vault/_archive` になり本番に触れない。
- **Alternatives**: `vault/projects/_archive/` → 案件フォルダ一覧に混ざり、slug `archive` 等との扱いが複雑。
  新しい環境変数 → 現時点で不要（YAGNI）。

## R2. 移動方法と保管先名

- **Decision**: `fs.renameSync(src, dest)`。`dest = <ARCHIVE_ROOT>/<slug>-<YYYYMMDDTHHMMSSZ>`、
  既存なら `-2`, `-3` … を付ける。
- **Rationale**: 同一ファイルシステム内の rename は原子的でファイル内容を改変しない（FR-001）。
  日時表記は既存の Inbox / エントリー Markdown のファイル名と同じ形式。連番で上書きを防ぐ（FR-002）。
- **Alternatives**: コピー→削除 → 途中失敗で中途半端な状態が残る。`EXDEV`（別デバイス）は
  `_archive` が Vault 内にあるため通常発生しない。発生時はエラーとして削除を中止する（FR-004）。

## R3. 削除の順序と失敗時の扱い

- **Decision**: `deleteProject` は (1) 案件を特定 → (2) フォルダがあればアーカイブへ移動（失敗なら例外、store 未変更）
  → (3) store から案件・エントリー・Inbox を除去し監査ログ `project.delete` の detail に
  `archivedTo`（Vault 基準の相対パス、無ければ `null`）を記録 → (4) `writeJson`。
  (4) が失敗した場合はフォルダを元の場所へ戻してから例外を再送出する。
- **Rationale**: 「案件はあるのにフォルダが無い」「案件は無いのにフォルダが残る」のどちらのずれも作らない。
- **エラー応答**: 移動失敗は HTTP 500、メッセージ「案件フォルダをアーカイブに移動できませんでした」。
  既存の server.js のエラーハンドリング（statusCode / message）に乗せる。

## R4. slug 採番

- **Decision**: `createProject` のループ条件を
  「既存案件に同 slug がある **または** `projectPath(slug)` が存在する」に変更。
- **Rationale**: 孤立フォルダ・削除漏れのいずれとも衝突しない（FR-008）。衝突が無ければ従来どおり（US2-2）。

## R5. 孤立フォルダの整理

- **Decision**: `store.js` に `listOrphanVaults()`（VAULT_ROOT 直下のディレクトリのうち、
  store の案件 slug に無いもの。名前・ファイル数を返す）と `archiveOrphanVaults()`
  （各対象を `archiveProjectVault` で移し、監査ログ `vault.archive_orphan` を記録）を追加。
  CLI `scripts/archive-orphan-vaults.js` は `require("../app/src/env").loadEnv()` で `.env` を読んでから store を読み込み、
  既定は確認モード（一覧表示のみ）、`--apply` で実行。
- **Rationale**: サーバーと同じ保存先を対象にする（`.env` で保存先を変えている場合も一致）。
  ロジックを store に置くことでスモークチェックから検証できる（FR-011）。
  ARCHIVE_ROOT は VAULT_ROOT の外なので対象に現れない（FR-010）。
- **Alternatives**: API / UI として提供 → 一度きりの作業には過剰（Assumptions）。

## R6. 確認ダイアログ文言

- **Decision**: 「「{name}」を削除しますか？\nエントリーとInboxは一覧から削除され、Markdown記録はアーカイブ（vault/_archive）に保管されます。」
- **Rationale**: FR-007。手数は変わらない（SC-004）。
