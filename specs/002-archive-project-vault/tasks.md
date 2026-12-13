---

description: "Task list for 002-archive-project-vault"
---

# Tasks: 案件削除時の Vault アーカイブ

**Input**: Design documents from `/specs/002-archive-project-vault/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/, quickstart.md

**Tests**: spec FR-011 によりスモークチェック（`app/src/smoke-test.js`）への検証追加を各ストーリーに含める。
スモークチェックは 001 のサンドボックス上で動くため本番データに触れない。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: US1, US2, US3

---

## Phase 1: Setup

- [X] T001 着手前の本番データ指紋（`data/store.json` と `vault/` 配下全ファイルのハッシュ一覧）を scratch に保存し、`npm run check` が成功することを確認する（001 によりチェックは本番に触れない）

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: US1・US3 が共有するアーカイブ移動の基盤

- [X] T002 `app/src/store.js` に `ARCHIVE_ROOT = path.join(path.dirname(VAULT_ROOT), "_archive")` を追加し `module.exports` に含める（data-model.md `Archive.root`、research.md R1）
- [X] T003 `app/src/store.js` に `archiveProjectVault(slug)` を追加する: `projectPath(slug)` が無ければ `null` を返す。あれば `ARCHIVE_ROOT` を作成し、data-model.md `Archive.name`（`<slug>-<YYYYMMDDTHHMMSSZ>`、既存なら `-2`, `-3`…）の保管先へ `fs.renameSync` で移動し、Vault 基準の相対パス（例 `_archive/<name>`）と絶対パスを返す。移動失敗時は `statusCode: 500`、メッセージ「案件フォルダをアーカイブに移動できませんでした: <原因>」の例外を投げる（research.md R2、contracts/delete-project.md）

**Checkpoint**: アーカイブ移動の部品が完成

---

## Phase 3: User Story 1 - 案件を削除すると記録がアーカイブされる (Priority: P1) 🎯 MVP

**Goal**: 削除時に案件フォルダをアーカイブへ移し、失敗時は削除しない

**Independent Test**: quickstart.md シナリオ 1（自動）とシナリオ 2（画面）

- [X] T004 [US1] `app/src/store.js` の `deleteProject` を research.md R3 の順序に変更する: 案件特定 → `archiveProjectVault` → store から案件・エントリー・Inbox を除去 → 監査ログ `project.delete` の detail に `slug` と `archivedTo`（data-model.md `AuditLog.detail`、無ければ `null`）→ `writeJson`。`writeJson` 失敗時はアーカイブを元の場所へ `rename` で戻して例外を再送出する。戻り値は `{ ok, slug, archivedTo }`（contracts/delete-project.md）
- [X] T005 [P] [US1] `app/public/main.js` の削除確認ダイアログ文言を contracts/delete-project.md の文言に変更する（FR-007）
- [X] T006 [US1] `app/src/smoke-test.js` に US1 の検証を追加する: 案件を作成し Inbox を1件入れ、削除前の案件フォルダのファイル一覧を取得 → `deleteProject` → 案件フォルダが存在しないこと、`archivedTo` のフォルダに同じ相対パスのファイルが全て存在すること（SC-001）、監査ログ先頭が `project.delete` で `archivedTo` を持つこと。同名案件をもう一度作って削除し、2つ目のアーカイブが別名であること（US1-3）。フォルダの無い案件（フォルダを事前に手動削除）の削除が `archivedTo: null` で成功すること（FR-005）
- [X] T007 [US1] `npm run check` を実行して成功を確認する

**Checkpoint**: 削除時アーカイブが完成（MVP）

---

## Phase 4: User Story 2 - 削除済み案件と同じ名前で新規作成しても混ざらない (Priority: P1)

**Goal**: slug 採番が既存フォルダも避ける

**Independent Test**: quickstart.md シナリオ 1（自動）

- [X] T008 [US2] `app/src/store.js` の `createProject` の slug 採番ループ条件を「既存案件に同 slug がある、または `fs.existsSync(projectPath(slug))`」に変更する（data-model.md `ProjectVaultFolder.slug`、research.md R4）
- [X] T009 [US2] `app/src/smoke-test.js` に US2 の検証を追加する: サンドボックスの VAULT_ROOT に案件の無いフォルダ `collide/`（中に `old.md`）を作成 → `createProject({ name: "collide" })` の slug が `collide` 以外（`collide-2`）であり、新案件フォルダに `old.md` が無いこと（SC-002）。衝突しない名前では従来どおりの slug になること（US2-2）
- [X] T010 [US2] `npm run check` を実行して成功を確認する

**Checkpoint**: US1 + US2 完成

---

## Phase 5: User Story 3 - 既に残っている孤立フォルダを一度だけ整理する (Priority: P2)

**Goal**: 孤立フォルダを確認モード付きで一括アーカイブ

**Independent Test**: quickstart.md シナリオ 1（自動）とシナリオ 3（本番、人間の確認後）

- [X] T011 [US3] `app/src/store.js` に `listOrphanVaults()`（`VAULT_ROOT` 直下のディレクトリのうち store の `projects[].slug` に無いもの。data-model.md `OrphanVaultFolder.slug` / `OrphanVaultFolder.fileCount` を返す。VAULT_ROOT が無ければ空配列）と `archiveOrphanVaults()`（各対象を `archiveProjectVault` で移動し、監査ログ `vault.archive_orphan`（detail: `slug`, `archivedTo`, `fileCount`）を記録して `writeJson`、結果一覧を返す。途中失敗時はそれまでの監査ログを書き込んでから例外を再送出）を追加し export する（research.md R5）
- [X] T012 [P] [US3] `scripts/archive-orphan-vaults.js` を新規作成する: `require("../app/src/env").loadEnv()` の後に store を読み込み、引数なしは確認モード（Vault パス・件数・名前とファイル数・「何も変更していません」）、`--apply` で `archiveOrphanVaults()` を実行し結果を表示、0件時は「孤立フォルダはありません」。失敗時は原因を表示して終了コード 1（contracts/archive-orphan-vaults.md）
- [X] T013 [US3] `app/src/smoke-test.js` に US3 の検証を追加する: サンドボックスに孤立フォルダを2つ作成 → `listOrphanVaults()` がその2件だけ（既存案件・`_archive` を含まない）を返す → `archiveOrphanVaults()` 後に孤立0件、既存案件フォルダのファイル一覧が不変、監査ログ `vault.archive_orphan` が2件（SC-003）→ 再実行で0件（冪等）。T009 で作った `collide/` もこの時点では孤立フォルダとして扱われる点に注意して件数を組み立てる
- [X] T014 [US3] `npm run check` を実行して成功を確認する
- [X] T015 [US3] **本番**で `node scripts/archive-orphan-vaults.js`（確認モード）を実行し、対象が `aaa`・`aios-demo`・`test` の3件のみであることを確認して**人間の承認を得る**。承認後に `--apply` を実行し、再度確認モードで0件、`git status -- vault` で3フォルダの移動のみであることを確認する（quickstart.md シナリオ 3）

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T016 [P] `README.md` に案件削除 API（`DELETE /api/projects/{projectRef}`、アーカイブ動作と `archivedTo`）と整理 CLI（`node scripts/archive-orphan-vaults.js [--apply]`）を追記する（憲章 原則 IV）
- [X] T017 [P] `RELEASE_NOTES.md` に `## Unreleased` として本機能の変更点を追記する（憲章 原則 V）
- [X] T018 [P] `HANDOFF.md` にセッション記録を追記する
- [X] T019 最終確認: `npm run check` 成功、`git status` で変更が plan.md 記載のファイルと T015 の Vault 移動・store.json の監査ログ追記のみであること、T001 の指紋と比べて既存4案件（ai / a2a / inbox / aios）のフォルダが不変であることを確認する

---

## Dependencies & Execution Order

- Phase 1 → Phase 2 → US1 → US2 → US3 → Polish
- `app/src/store.js`（T002, T003, T004, T008, T011）と `app/src/smoke-test.js`（T006, T009, T013）は同一ファイルのため逐次
- US2（T008）は Phase 2 に依存しないが、store.js を共有するため US1 の後に実施
- T015（本番整理）は T012・T014 完了後、かつ**人間の承認**が必要
- T019 は全タスク完了後

## Parallel Opportunities

- T005（main.js）は T004 と並行可能
- T012（新規スクリプト）は T011 完了後、T013 と並行可能
- T016・T017・T018 は互いに並行可能

## Implementation Strategy

- **MVP**: Phase 1–3（T001–T007）。削除時アーカイブが動作し、以後は孤立フォルダが増えない
- **増分**: US2 で名前衝突による混入を防止 → US3 で過去の残骸を整理（本番作業は承認制）→ 文書更新
- コミット単位: Spec Kit 文書 / 実装（store・UI・スモーク・CLI）/ 本番 Vault 整理 / 文書更新
