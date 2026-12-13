# Implementation Plan: スモークチェックの本番データ分離

**Branch**: `001-isolate-smoke-test` | **Date**: 2026-12-14 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/001-isolate-smoke-test/spec.md`

## Summary

`npm run check`（`app/src/smoke-test.js`）が本番の `data/store.json` と `vault/projects/` に
テスト案件を書き込む問題を解消する。チェック起動時に OS の一時領域へ専用ディレクトリを作り、
`store.js` を読み込む**前に** `AI_DEV_OS_DATA` / `AI_DEV_OS_VAULT` をその絶対パスで上書きする。
`store.js` は読み込み時に保存先を確定するため、これだけで全書き込みが一時領域へ向く。
加えて、(1) 書き込み前に保存先が一時領域内であることを確認するガード、
(2) 実行前後で本番データの指紋（ハッシュ）が一致することの検証、
(3) `finally` での一時領域削除、を入れる。アプリ本体（`store.js` / `server.js`）は変更しない。

## Technical Context

**Language/Version**: Node.js >= 20（CommonJS）

**Primary Dependencies**: なし（標準モジュール `fs` / `os` / `path` / `crypto` / `assert` のみ）

**Storage**: JSON ファイル（`data/store.json`）+ Markdown Vault（`vault/projects/`）

**Testing**: `npm run check` → `node app/src/smoke-test.js`（`assert` ベースのスモークチェック）

**Target Platform**: 開発者のローカル環境（macOS / Linux）

**Project Type**: ローカルファーストの Web アプリ（Node http サーバー + 静的フロントエンド）

**Performance Goals**: チェック全体が数秒以内（従来と同程度）

**Constraints**: 本番データへの書き込みゼロ、一時データの残存ゼロ、外部依存追加なし、実行コマンド不変

**Scale/Scope**: 変更ファイル 1 つ（`app/src/smoke-test.js`）、約 60 行規模

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原則 | 判定 | 根拠 |
|------|------|------|
| I. ローカルファースト & データ保全 | ✅ 適合（本機能の目的） | テストが本番データを汚す現状の違反を解消する。本番データは読み取り（ハッシュ計算）のみ |
| II. 依存最小・シンプル | ✅ 適合 | 標準モジュールのみ。新しい抽象化・テストフレームワークは導入しない |
| III. AIは提案、人間が決定 | ✅ 該当なし | AI 機能に変更なし（ルールベース分類のみ使用） |
| IV. 検証可能な変更 | ✅ 適合 | `npm run check` 成功を維持し、本番データ不変の検証を自動化。分類を壊すと失敗する確認手順を quickstart に記載 |
| V. 仕様駆動とトレーサビリティ | ✅ 適合 | Spec Kit 手順で実施。完了時に HANDOFF.md 更新。ユーザー向け機能変更ではないため README / RELEASE_NOTES の API 変更はなし |
| 技術・セキュリティ制約 | ✅ 適合 | 秘密情報・公開範囲・VPS に影響なし |
| 開発ワークフロー | ✅ 適合 | フィーチャーブランチで作業、push はしない |

**Phase 1 後の再評価**: 違反なし。Complexity Tracking は不要。

## Project Structure

### Documentation (this feature)

```text
specs/001-isolate-smoke-test/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
├── contracts/
│   └── check-command.md # `npm run check` の振る舞い契約
├── checklists/
│   └── requirements.md  # spec 品質チェック
└── tasks.md             # Phase 2 output (/speckit-tasks)
```

### Source Code (repository root)

```text
app/src/
├── smoke-test.js   # 変更対象: 一時保存先の準備・ガード・本番指紋比較・後片付け
└── store.js        # 変更なし（読み込み時に AI_DEV_OS_DATA / AI_DEV_OS_VAULT を解決）

package.json        # 変更なし（"check": "node app/src/smoke-test.js"）
```

**Structure Decision**: 既存の単一プロジェクト構成のまま、`app/src/smoke-test.js` のみを変更する。
テスト用ディレクトリやヘルパーモジュールは新設しない（原則 II）。

## Complexity Tracking

該当なし（Constitution Check に違反なし）。
