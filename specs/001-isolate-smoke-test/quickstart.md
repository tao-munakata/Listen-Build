# Quickstart: スモークチェックの本番データ分離の検証

## 前提

- Node.js >= 20、リポジトリ直下で実行
- 振る舞いの定義は [contracts/check-command.md](./contracts/check-command.md) を参照

## シナリオ 1: 本番データが変化しない（US1 / SC-001）

```bash
shasum -a 256 data/store.json > /tmp/before.txt
find vault/projects -type f | sort | xargs shasum -a 256 >> /tmp/before.txt
for i in $(seq 1 10); do npm run check --silent || break; done
shasum -a 256 data/store.json > /tmp/after.txt
find vault/projects -type f | sort | xargs shasum -a 256 >> /tmp/after.txt
diff /tmp/before.txt /tmp/after.txt && echo "本番データ不変"
```

期待: `Smoke test passed` が10回表示され、`diff` の差分なし。

## シナリオ 2: 一時データが残らない（US3 / SC-002）

```bash
ls -d "${TMPDIR:-/tmp}"/listenbuild-check-* 2>/dev/null | wc -l   # 実行後に 0
```

## シナリオ 3: 検証が機能している（US2 / SC-003）

1. `packages/core/classifier.js` の DESIGN の `words` 配列を**丸ごと**ダミー（例: `["__broken__"]`）に置き換える
   （テスト文は「設計」「構成」なども含むため、一部のキーワード削除では DESIGN 判定のまま成功してしまう）
2. `npm run check` → 失敗し、終了コードが 0 以外であること
3. シナリオ 2 を実行 → 一時データ 0 件（失敗時も片付く）
4. 変更を `git checkout -- packages/core/classifier.js` で戻し、`npm run check` が成功すること

## シナリオ 4: 環境変数で保存先を指定していても保護される（Edge Case / FR-003）

```bash
AI_DEV_OS_DATA=./data/store.json AI_DEV_OS_VAULT=./vault/projects npm run check
```

期待: 成功し、シナリオ 1 と同じ比較で差分なし。
