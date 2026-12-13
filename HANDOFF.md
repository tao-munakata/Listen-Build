# HANDOFF.md — ListenBuild

## プロジェクト概要
<!-- 目的・概要を記載 -->

## 技術スタック
<!-- フレームワーク・DB・外部サービスなど -->

## 環境構築
```bash
# セットアップ手順を記載
```

## 現状
<!-- 実装済み機能・現バージョン -->

## 残タスク
<!-- 次にやること -->

## セッション記録
<!-- /exit 時に自動追記 -->

## 2026-01-17 セッション記録
- v0.2.0 実装完了：デイリーワークフロー＆AI Scrum Master タブ追加
- Inbox未処理・対応中・次にやる候補の3列表示、AI推薦アクション機能実装
- エントリステータス更新 API (`PATCH /api/entries/{entryId}`) 実装
- main ブランチ（コミット 4本）、package-lock.json 未追跡
- 残タスク: 期日・オーナー機能追加でスプリントボード化

## 2026-01-18 セッション記録
- スプリントボード機能実装：期限・担当者フィールド追加、color-coded期限バッジ表示
- `store.js`：`dueDate`・`owner`フィールド追加、`createEntry`・`updateEntry`でサポート
- `main.js`：`dueBadge()`関数で期限ステータス色分け、`bindInlineEdit()`でカード上インライン編集
- `renderToday()`を「スプリントボード」に改名、期限切れセクション先頭化、期限日順ソート
- `styles.css`：期限バッジ・担当者チップのスタイル追加
- 修正ファイル：app/public/main.js、app/public/styles.css、app/src/store.js

## 2026-06-23 セッション記録
- `npm run dev` でアプリ実行確認：ローカル 3000 ポートで正常動作を確認
- 「今日」タブのスプリントボード表示・デイリーワークフロー、AI Scrum Master タブ機能確認
- VPS デプロイの検討：`data/store.json` ローカルファースト設計のため、複数端末アクセス対応要検討
- 未コミット変更：`.gitignore`, `TODAY_PROGRESS.md`, app 配下の JS・CSS・store.js
- 残タスク：VPS 環境へのデプロイ・複数端末対応、本番環境設定

## 2026-01-19 セッション記録
- サイドバー案件削除機能実装：各案件に `×` ボタンを追加、ホバーで赤ハイライト
- 削除時確認ダイアログ表示（「エントリーとInboxもすべて削除されます」）、OK で削除
- API 実装：`DELETE /api/projects/:projectRef`（関連エントリー・Inbox も一括削除）
- 削除後自動リロード、選択中案件削除時は選択状態解除
- 修正ファイル：app/public/main.js、app/public/styles.css、app/src/server.js、app/src/store.js

## 2026-06-23 セッション記録（削除機能実装完了）
- サイドバー案件削除ボタン UI 完成：`renderProjects()` で各案件の横に削除ボタン追加、スタイリング完了
- 削除確認ダイアログ実装：削除前に「この案件とエントリーをすべて削除します」確認、OK で実行
- DELETE API 完成：`DELETE /api/projects/:projectRef` で関連データ一括削除、自動リロード
- サーバー再起動・ブラウザリロードで削除ボタン機能確認完了
- 残タスク：複数端末対応、本番環境デプロイ

## 2026-06-23 セッション記録（削除機能デバッグ）
- `deleteProject` をstore.js の `module.exports` に追加（エクスポート漏れバグ修正）
- サーバー再起動してブラウザリロード、削除ボタン機能確認
- 変更ファイル：app/src/store.js（1 行追加）
- 残タスク：複数端末対応、本番環境デプロイ

## 2026-06-23 セッション記録（v0.3.0 リリース）
- v0.3.0 リリース：スプリントボード・期日機能・担当者・案件削除機能を統合
- コミット `447caf7` で main ブランチへマージ
- GitHub (`tao-munakata/Listen-Build`) へ push 完了
- サーバー再起動確認
- 残タスク：複数端末対応、本番環境デプロイ

## 2026-12-14 セッション記録（Spec Kit 導入・001 スモークチェック本番データ分離）
- バックアップ：tar.gz（`~/ai/ListenBuild-backup-20261214.tar.gz`）、タグ `pre-speckit-20261214`、ブランチ `backup/pre-speckit-20261214`
- Spec Kit 1.5.0 導入（Claude Code 連携）、constitution v1.0.0 制定（`.specify/memory/constitution.md`）
- 機能 001（ブランチ `001-isolate-smoke-test`、`specs/001-isolate-smoke-test/`）：
  `npm run check` が OS 一時領域の専用サンドボックスで動作し、本番の `data/store.json`・`vault/projects/` を変更しないよう改修。
  書き込み前の保存先ガード、実行前後の本番データ SHA-256 比較、終了時の一時領域削除を追加
- 検証：10回連続実行・環境変数指定時とも本番データ差分ゼロ、分類破壊時に失敗（exit 1）、一時データ残存ゼロ
- 変更ファイル：app/src/smoke-test.js、HANDOFF.md、specs/001-isolate-smoke-test/
- 残タスク：過去の Smoke Test 残骸（store.json 内の案件、`vault/projects/smoke-test-*`）の掃除を判断、Codex 連携追加、複数端末対応・本番デプロイ

## 2026-12-14 セッション記録（002 案件削除時の Vault アーカイブ）
- ブランチ `002-archive-project-vault`、仕様 `specs/002-archive-project-vault/`
- 案件削除時に `vault/projects/<slug>/` を `vault/_archive/<slug>-<UTC日時>/` へ移動（移動失敗時は削除中止、store 書き込み失敗時はロールバック）。監査ログ・API 応答に `archivedTo`
- 新規案件の slug 採番が既存 Vault フォルダも回避（古いファイルの混入を防止）
- `scripts/archive-orphan-vaults.js`（既定は確認モード、`--apply` で孤立フォルダをアーカイブ）
- 削除確認ダイアログの文言をアーカイブ前提に変更
- スモークチェックに US1〜US3 の検証を追加（変異テストで3種の退行を検出できることを確認）
- 変更ファイル：app/src/store.js、app/public/main.js、app/src/smoke-test.js、scripts/archive-orphan-vaults.js、README.md、RELEASE_NOTES.md、HANDOFF.md
- 残タスク：複数端末対応・本番デプロイ（認証の仕様化から）、リリース時に version と RELEASE_NOTES の Unreleased を確定
- 画面確認（quickstart シナリオ 2）完了：案件「archive-demo」を作成→Inbox 1件→サイドバー×で削除。
  確認ダイアログにアーカイブ文言、`vault/_archive/archive-demo-<日時>/` に3ファイル移動、監査ログ `project.delete` に `archivedTo` を確認。
  確認用データ（アーカイブフォルダ・store.json の監査ログ3件）は確認後に元へ戻した
