# Implementation Plan: 案件削除時の Vault アーカイブ

**Branch**: `002-archive-project-vault` | **Date**: 2026-12-14 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/002-archive-project-vault/spec.md`

## Summary

`store.js` にアーカイブ領域 `ARCHIVE_ROOT`（= Vault 案件フォルダ一覧の兄弟 `vault/_archive/`）と
`archiveProjectVault(slug)` を追加する。`deleteProject` は **先に** 案件フォルダを
`_archive/<slug>-<UTC日時>[-N]/` へ `rename` で移し、成功した場合のみ store.json を更新する
（store 書き込み失敗時はフォルダを元に戻す）。`createProject` の slug 採番は既存案件に加えて
既存の案件フォルダも避ける。孤立フォルダの一覧・整理関数を `store.js` に置き、
確認モード既定の CLI `scripts/archive-orphan-vaults.js`（`--apply` で実行）から呼ぶ。
UI の確認文言を変更し、スモークチェック（001 のサンドボックス上）に US1〜US3 の検証を追加する。

## Technical Context

**Language/Version**: Node.js >= 20（CommonJS）

**Primary Dependencies**: なし（`fs` / `path` のみ）

**Storage**: `data/store.json` + `vault/projects/<slug>/`、新設 `vault/_archive/`

**Testing**: `npm run check`（001 の一時サンドボックス上で実行）

**Target Platform**: ローカル（macOS / Linux）。同一ファイルシステム内の移動

**Project Type**: ローカルファースト Web アプリ（Node http + 素の HTML/JS）

**Performance Goals**: 削除操作の体感時間は従来と同等（フォルダ移動は rename 1回）

**Constraints**: ファイルの削除・改変なし／移動失敗時は案件を削除しない／外部依存なし

**Scale/Scope**: 変更 `app/src/store.js`・`app/public/main.js`・`app/src/smoke-test.js`、新規 `scripts/archive-orphan-vaults.js`、文書 `README.md`・`RELEASE_NOTES.md`・`HANDOFF.md`

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原則 | 判定 | 根拠 |
|------|------|------|
| I. ローカルファースト & データ保全 | ✅ | 完全削除せずアーカイブへ移動。移動→store 更新の順で、失敗時は削除中止／ロールバック。削除は UI 確認と監査ログ（保管先付き）。テストはサンドボックスで実行 |
| II. 依存最小・シンプル | ✅ | `fs.renameSync` のみ。アーカイブ閲覧 UI・保存期間などは作らない |
| III. AIは提案、人間が決定 | ✅ 該当なし | AI 機能に変更なし |
| IV. 検証可能な変更 | ✅ | スモークチェックに US1〜US3 の検証を追加。README に削除 API と整理 CLI を追記 |
| V. 仕様駆動とトレーサビリティ | ✅ | Spec Kit 手順。RELEASE_NOTES に Unreleased として記載、HANDOFF 更新 |
| 技術・セキュリティ制約 | ✅ | 外部公開・秘密情報に影響なし。整理 CLI は `.env` を読み、サーバーと同じ保存先を対象にする |
| 開発ワークフロー | ✅ | フィーチャーブランチ。孤立フォルダの本番整理（`--apply`）は人間の確認後に実行 |

**Phase 1 後の再評価**: 違反なし。

## Project Structure

### Documentation (this feature)

```text
specs/002-archive-project-vault/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   ├── delete-project.md          # DELETE /api/projects/:projectRef の振る舞い
│   └── archive-orphan-vaults.md   # 整理 CLI の振る舞い
├── checklists/requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
app/src/store.js                  # ARCHIVE_ROOT, archiveProjectVault, deleteProject 変更,
                                  # createProject の slug 採番変更, listOrphanVaults, archiveOrphanVaults
app/public/main.js                # 削除確認ダイアログの文言
app/src/smoke-test.js             # US1〜US3 の検証追加
scripts/archive-orphan-vaults.js  # 新規: 孤立フォルダ整理 CLI（既定は確認モード）
README.md / RELEASE_NOTES.md / HANDOFF.md
```

**Structure Decision**: 既存構成のまま。ロジックは `store.js` に集約し（スモークチェックから検証可能にするため）、
CLI は既存の `scripts/` に薄いラッパーとして置く。

## Complexity Tracking

該当なし。
