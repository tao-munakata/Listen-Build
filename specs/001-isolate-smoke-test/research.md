# Research: スモークチェックの本番データ分離

Technical Context に NEEDS CLARIFICATION は無い。以下は設計上の判断の記録。

## R1. 保存先の切り替え方法

- **Decision**: `smoke-test.js` の先頭で一時ディレクトリを作り、`process.env.AI_DEV_OS_DATA` と
  `process.env.AI_DEV_OS_VAULT` を**絶対パスで無条件に上書き**してから `require("./store")` する。
- **Rationale**: `store.js` はモジュール読み込み時に `DATA_FILE` / `VAULT_ROOT` を確定する
  （`path.resolve(ROOT, env)`。絶対パスなら `ROOT` は無視される）。アプリ本体を変更せずに済み、
  開発者が独自に指定した値も上書きされる（FR-003, FR-008）。`smoke-test.js` は `.env` を読まないため、
  `.env` の値が割り込むこともない。
- **Alternatives considered**:
  - `store.js` に保存先を引数で渡せる API を追加 → アプリ本体の変更が必要になり範囲が広がる。
  - `package.json` の `check` スクリプトで環境変数を設定 → 一時ディレクトリの作成・削除ができず、
    OS ごとのシェル差異も生じる。FR-007（コマンド不変）の趣旨にも合わない。
  - `AI_DEV_OS_ROOT` を一時ディレクトリにする → DATA/VAULT が相対の既定値のときしか効かず、
    開発者が絶対パスを指定していると本番を指してしまう。

## R2. 一時ディレクトリの作成と削除

- **Decision**: `fs.mkdtempSync(path.join(os.tmpdir(), "listenbuild-check-"))` で作成し、
  `try { … } finally { fs.rmSync(dir, { recursive: true, force: true }) }` で削除。
  削除失敗は `console.warn` で警告のみとし、終了コードは検証結果に従う。
- **Rationale**: `mkdtemp` はランダム接尾辞付きで同時実行でも衝突しない（Edge Case）。
  `finally` で成功・失敗の両方を片付けられる（FR-006）。
- **Alternatives considered**: プロジェクト内の `tmp/` → `.gitignore` 管理や残存リスクが増える。
- **Note**: Ctrl+C などによる強制終了時の片付けは保証しない（OS の一時領域なので OS が回収する）。

## R3. 本番データに触れないことの保証

- **Decision**: 2段構えにする。
  1. **事前ガード**: `require` 後に `store.DATA_FILE` と `store.VAULT_ROOT` が一時ディレクトリ配下で
     あることを `assert` する。外れていれば、何も書き込まずに失敗終了する。
  2. **事後検証**: 実行前と実行後に本番データの指紋を取り、一致することを `assert` する。
     指紋 = `data/store.json` の SHA-256（存在しなければ「なし」）+ `vault/projects/` 配下の
     全ファイルの相対パスと SHA-256 の一覧（存在しなければ「なし」）。
- **Rationale**: ガードで事故を未然に防ぎ、事後検証で FR-002 を毎回自動的に証明する（SC-001）。
- **本番パスの決め方**: アプリ既定値（リポジトリ直下の `data/store.json` と `vault/projects`）に加え、
  開発者が環境変数で別の保存先を指定していた場合はその保存先も保護対象として指紋に含める
  （上書き前の環境変数値を退避して解決する）。
- **Alternatives considered**: mtime 比較 → 内容が同じでも変化を検知し、逆に同一秒の変更を見逃す可能性がある。

## R4. 既存の検証内容の維持

- **Decision**: 既存の4段階アサーション（`createProject` → `createInbox` の `classifiedTag === "DESIGN"` →
  `routeInbox` の `category === "design"` → `listEntries` に含まれる）をそのまま一時保存先上で実行する。
- **Rationale**: FR-004。ロジックを変えないことで、検証の意味が変わらない。
