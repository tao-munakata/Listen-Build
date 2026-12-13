# Contract: `DELETE /api/projects/:projectRef`

`projectRef` は案件の `id` または `slug`。

## 成功 — 200

```json
{ "ok": true, "slug": "test", "archivedTo": "_archive/test-20261214T061500Z" }
```

- `archivedTo`: Vault 基準の相対パス。案件フォルダが無かった場合は `null`（FR-005）
- 副作用: 案件・エントリー・Inbox を store から除去／案件フォルダをアーカイブへ移動／
  監査ログ `project.delete`（detail に `slug`, `archivedTo`）

## 失敗

| 状況 | ステータス | 副作用 |
|------|-----------|--------|
| 案件が無い | 404 `Project not found`（従来どおり） | なし |
| アーカイブへの移動に失敗 | 500 `案件フォルダをアーカイブに移動できませんでした: <原因>` | なし（store も Vault も変更しない） |
| store 書き込みに失敗 | 500 | フォルダを元の場所へ戻す（ロールバック） |

## UI（`app/public/main.js`）

確認ダイアログ文言:
「「{name}」を削除しますか？
エントリーとInboxは一覧から削除され、Markdown記録はアーカイブ（vault/_archive）に保管されます。」
