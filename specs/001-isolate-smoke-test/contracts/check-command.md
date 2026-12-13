# Contract: `npm run check`

## 呼び出し

```bash
npm run check          # = node app/src/smoke-test.js（変更なし）
```

引数なし。`AI_DEV_OS_DATA` / `AI_DEV_OS_VAULT` / `AI_DEV_OS_ROOT` が設定されていても、
チェックは独自の一時保存先を使う（設定値は保護対象として扱う）。

## 出力と終了コード

| 状況 | 標準出力 / 標準エラー | 終了コード |
|------|----------------------|-----------|
| 全検証成功・本番不変 | `Smoke test passed`（従来どおり） | 0 |
| 検証失敗（分類・振り分け・一覧） | `AssertionError` の内容 | 0 以外 |
| 保存先ガード失敗 | 保存先が一時領域外である旨のエラー | 0 以外（書き込みは発生しない） |
| 本番データの指紋不一致 | 変化した本番パスを示すエラー | 0 以外 |
| 一時領域の削除失敗 | 警告メッセージ（stderr） | 検証結果に従う |

## 副作用

- 本番の `data/store.json` / `vault/projects/`（および指定された保存先）: **変更なし**
- OS 一時領域: 実行中のみ `listenbuild-check-*` を作成し、終了時に削除
