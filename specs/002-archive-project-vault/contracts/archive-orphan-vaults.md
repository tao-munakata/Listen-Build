# Contract: `node scripts/archive-orphan-vaults.js [--apply]`

`.env` を読み込み、サーバーと同じ保存先（`AI_DEV_OS_DATA` / `AI_DEV_OS_VAULT`）を対象にする。

## 確認モード（既定、引数なし）

```text
Vault: /path/to/vault/projects
孤立フォルダ: 3 件
  aaa         2 files
  aios-demo  13 files
  test        2 files
（確認モード: 何も変更していません。実行するには --apply を付けてください）
```

- 副作用: なし。終了コード 0

## 実行モード（`--apply`）

```text
archived: aaa -> _archive/aaa-20261214T061500Z (2 files)
...
3 件をアーカイブしました
```

- 副作用: 各孤立フォルダを `_archive/` へ移動、監査ログ `vault.archive_orphan` を1件ずつ記録
- 対象 0 件のとき: 「孤立フォルダはありません」と表示し、何も変更しない（冪等）
- 途中で移動に失敗した場合: それまでの移動は保持し、失敗したフォルダ名と原因を表示して終了コード 1
- 対象外: store に存在する案件のフォルダ、`_archive/`（VAULT_ROOT の外）、ディレクトリ以外のファイル
