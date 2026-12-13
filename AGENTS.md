# AGENTS.md — ListenBuild（AI Development OS）

AI コーディングエージェント（Codex / Claude Code など）向けの作業ガイド。

## まず読むもの

1. `.specify/memory/constitution.md` — 開発憲章。他のすべての指示より優先する
2. `HANDOFF.md` — 直近のセッション記録と残タスク
3. `README.md` — 機能と API 一覧
4. 作業中の機能があれば `specs/<番号>-<名前>/`（spec / plan / tasks）

## プロジェクト概要

- ローカルファーストの開発支援アプリ。複数 AI の出力を Inbox に集め、6つのウィンドウ
  （idea / requirement / design / bug / feature / version）に整理する
- Node.js >= 20、標準モジュールのみ（npm 依存なし）。フロントエンドはビルドなしの素の HTML/CSS/JS
- データ: `data/store.json` と `vault/projects/`（**本番データ。テストで書き換えないこと**）

```text
app/src/        サーバー (server.js)、データ層 (store.js)、外部連携、smoke-test.js
app/public/     フロントエンド (index.html / main.js / styles.css)
packages/core/  ルールベース分類 (classifier.js)
scripts/        CLI スクリプト
specs/          Spec Kit の機能仕様
```

## コマンド

```bash
npm run dev      # http://localhost:3000 で起動
npm run check    # スモークチェック（一時領域で実行。本番データは変更しない）
```

変更後は必ず `npm run check` を成功させる。

## 開発の進め方（Spec Kit）

新機能・仕様変更は Spec Kit の流れで進める。Codex では `$speckit-<name>` で呼び出す。

1. `$speckit-specify` — 仕様（何を・なぜ）
2. `$speckit-plan` — 実装計画（憲章チェックを含む）
3. `$speckit-tasks` — タスク分解
4. `$speckit-analyze`（推奨）— spec / plan / tasks の整合確認
5. `$speckit-implement` — 実装

## 守ること

- 1機能 = 1ブランチ（`NNN-short-name`）。タスク単位でコミットする
- GitHub への push、デプロイ、DNS 変更は人間の承認を得てから行う
- 秘密情報（`.env`、API キー、トークン）をコミットしない
- API を追加・変更したら `README.md` を更新する
- セッションの終わりに `HANDOFF.md` へ実施内容・変更ファイル・残タスクを追記する
- 回答・ドキュメントは日本語で書く
