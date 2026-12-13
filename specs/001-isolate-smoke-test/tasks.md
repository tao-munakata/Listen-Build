---

description: "Task list for 001-isolate-smoke-test"
---

# Tasks: スモークチェックの本番データ分離

**Input**: Design documents from `/specs/001-isolate-smoke-test/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/check-command.md, quickstart.md

**Tests**: 本機能はスモークチェック自体の改修であり、別途のテストタスクは作らない。
検証は quickstart.md のシナリオで行う。

**Organization**: Tasks are grouped by user story. 変更対象は `app/src/smoke-test.js` の1ファイルのため、
ほぼすべて逐次実行となる（[P] は検証タスクのみ）。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1, US2, US3)

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: 着手前の現状把握

- [X] T001 着手前の本番データ指紋（`data/store.json` と `vault/projects/` 配下全ファイルのハッシュ一覧）を scratch に保存する（quickstart.md シナリオ 1 の before 部分）。**修正前の `npm run check` は実行しない**（本番に Smoke Test 案件が増えるため、憲章 原則 I）

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: すべてのストーリーの前提となる「一時保存先への切り替え」

**⚠️ CRITICAL**: このフェーズが終わるまで、チェックは本番に書き込む可能性がある

- [X] T002 `app/src/smoke-test.js` の先頭で、`require("./store")` より前に、上書き前の `process.env.AI_DEV_OS_ROOT` / `AI_DEV_OS_DATA` / `AI_DEV_OS_VAULT` を退避し、保護対象パス一覧（data-model.md `ProductionFingerprint.targets`: 既定の `<repo>/data/store.json`・`<repo>/vault/projects` と、退避した環境変数が指す保存先）を解決する
- [X] T003 `app/src/smoke-test.js` で `fs.mkdtempSync(path.join(os.tmpdir(), "listenbuild-check-"))` により一時ディレクトリを作成し、data-model.md `CheckSandbox.dataFile` / `CheckSandbox.vaultRoot` の絶対パスを `process.env.AI_DEV_OS_DATA` / `AI_DEV_OS_VAULT` に無条件で設定してから `require("./store")` する（research.md R1）
- [X] T004 `app/src/smoke-test.js` で、`require` 直後・最初の書き込み前に `store.DATA_FILE === CheckSandbox.dataFile` かつ `store.VAULT_ROOT === CheckSandbox.vaultRoot` を検証し、不一致なら一時領域外である旨のエラーで終了コード非0にする（data-model.md `CheckSandbox` 検証ルール、contracts/check-command.md「保存先ガード失敗」）

**Checkpoint**: チェックの書き込み先が一時領域に限定された

---

## Phase 3: User Story 1 - 本番データを汚さずにチェックを実行する (Priority: P1) 🎯 MVP

**Goal**: 何回実行しても本番の store.json と vault/ が1バイトも変わらないことを、チェック自身が毎回証明する

**Independent Test**: quickstart.md シナリオ 1（10回連続実行して before/after 比較で差分ゼロ）

- [X] T005 [US1] `app/src/smoke-test.js` に本番指紋関数を実装する: data-model.md `ProductionFingerprint.targets` の各パスについて、ファイルなら SHA-256、ディレクトリなら配下全ファイルの「相対パス → SHA-256」、存在しなければ `null` を返す（`ProductionFingerprint.files`）。読み取りのみ
- [X] T006 [US1] `app/src/smoke-test.js` で、一時保存先作成前に指紋を取得し、検証処理の後に再取得して `assert.deepStrictEqual` で比較する。不一致時は変化したパスがわかるメッセージで失敗させる（contracts/check-command.md「本番データの指紋不一致」）
- [X] T007 [US1] quickstart.md シナリオ 1 とシナリオ 4（環境変数で本番パスを指定して実行）を実施し、本番データの差分ゼロを確認する

**Checkpoint**: US1 単独で価値あり（本番データ保護）

---

## Phase 4: User Story 2 - 既存の検証内容を維持する (Priority: P1)

**Goal**: 従来の4段階検証が一時保存先上で変わらず動き、壊れたら失敗する

**Independent Test**: quickstart.md シナリオ 3（分類を壊すと失敗、戻すと成功）

- [X] T008 [US2] `app/src/smoke-test.js` で既存の4段階アサーション（createProject → createInbox の `classifiedTag === "DESIGN"` → routeInbox の `category === "design"` → listEntries に含まれる）を変更せずに維持し、成功時の出力 `Smoke test passed` と終了コード 0 を保つ（research.md R4、FR-004/FR-005）
- [X] T009 [US2] quickstart.md シナリオ 3 を実施し、`packages/core/classifier.js` を一時的に壊すとチェックが非0で失敗し、`git checkout -- packages/core/classifier.js` で戻すと成功することを確認する

**Checkpoint**: US1 + US2 で検証の意味を保ったまま本番保護が成立

---

## Phase 5: User Story 3 - 一時データを残さない (Priority: P2)

**Goal**: 成功・失敗どちらでも一時領域が残らない

**Independent Test**: quickstart.md シナリオ 2（実行後に `listenbuild-check-*` が 0 件）

- [X] T010 [US3] `app/src/smoke-test.js` で、一時ディレクトリ作成以降の処理全体を `try { … } finally { … }` で囲み、`finally` で `fs.rmSync(CheckSandbox.dir, { recursive: true, force: true })` を実行する。削除失敗は `console.warn` の警告のみとし、終了コードは検証結果に従う（research.md R2、contracts/check-command.md「一時領域の削除失敗」）
- [X] T011 [US3] quickstart.md シナリオ 2 を、成功実行後と T009 の失敗実行後の両方で実施し、一時データ 0 件を確認する

**Checkpoint**: 全ストーリー完了

---

## Phase 6: Polish & Cross-Cutting Concerns

- [X] T012 [P] `HANDOFF.md` に本作業のセッション記録（実施内容・変更ファイル・残タスク「過去の Smoke Test 残骸データの掃除を判断」）を追記する（憲章 原則 V）
- [X] T013 `npm run check` の最終実行と `git status` で、変更が `app/src/smoke-test.js`・`HANDOFF.md`・`specs/001-isolate-smoke-test/` のみであり、`data/` と `vault/` に差分が無いことを確認する

---

## Dependencies & Execution Order

- Phase 1 → Phase 2 → Phase 3 (US1) → Phase 4 (US2) → Phase 5 (US3) → Phase 6
- 実装タスク T002–T006, T008, T010 はすべて同一ファイル `app/src/smoke-test.js` を変更するため逐次実行
- T010（try/finally）は T009 の失敗時片付け確認の前提ではないが、T011 は T009・T010 の両方に依存
- US2 は US1 に技術的には依存しない（Phase 2 完了後ならどちらからでも可）が、同一ファイルのため順番に実施する

## Parallel Opportunities

- T012（HANDOFF.md）は T010 完了後、検証タスク T011 と並行可能
- それ以外は単一ファイル変更のため並列化の余地なし

## Implementation Strategy

- **MVP**: Phase 1–3（T001–T007）。この時点で本番データ保護が完成し、毎回自動で証明される
- **増分**: Phase 4 で検証内容の維持を確認、Phase 5 で後片付けを追加、Phase 6 で記録
- 全体で `app/src/smoke-test.js` 約60行の変更。1コミットでまとめてよい（Spec Kit 成果物は別コミット推奨）
