# TaskFlow

Kanban 形式のタスク管理アプリ。認証付きでボード / リスト / カードを作成し、ドラッグ&ドロップでカードを移動できます。

## 主な機能

- メールアドレス + パスワードによるユーザー登録・ログイン（JWT認証）
- ボードの作成・削除（作成時に「To Do / In Progress / Done」の3リストを自動生成）
- カードの作成・削除
- ドラッグ&ドロップによるカードの並び替え・リスト間移動（[@dnd-kit](https://dndkit.com/)）
- 自分が所有していないボード / カードへのアクセスを拒否（所有権チェック）

## 技術スタック

| レイヤー | 技術 |
| --- | --- |
| フロントエンド | React 19, TypeScript, Vite, React Router, Tailwind CSS, dnd-kit, axios |
| バックエンド | Node.js, Express 5, TypeScript, Prisma ORM, JWT (jsonwebtoken), bcryptjs, zod |
| データベース | SQLite（`better-sqlite3` ドライバーアダプタ経由） |
| テスト | Vitest, Supertest |

## ディレクトリ構成

```
portfolio-taskflow/
├── client/   # React + Vite フロントエンド
└── server/   # Express API サーバー
```

## セットアップ

### バックエンド

```bash
cd server
npm install
cp .env.example .env   # JWT_SECRET を任意の値に変更してください
npx prisma migrate dev
npm run dev             # http://localhost:4000
```

### フロントエンド

```bash
cd client
npm install
npm run dev              # http://localhost:5173 (APIへは /api 経由でプロキシ)
```

## テスト

```bash
cd server
npm test
```

認証・ボード/カードCRUD・所有権チェックについて Vitest + Supertest で自動テストを実装しています。

## API概要

| メソッド | パス | 説明 |
| --- | --- | --- |
| POST | `/api/auth/register` | ユーザー登録 |
| POST | `/api/auth/login` | ログイン |
| GET | `/api/boards` | 自分のボード一覧 |
| POST | `/api/boards` | ボード作成（デフォルト3リスト付き） |
| GET | `/api/boards/:id` | ボード詳細（リスト・カード込み） |
| DELETE | `/api/boards/:id` | ボード削除 |
| POST | `/api/boards/:boardId/lists` | リスト作成 |
| PATCH \| DELETE | `/api/boards/lists/:id` | リスト更新・削除 |
| POST | `/api/boards/lists/:listId/cards` | カード作成 |
| PATCH \| DELETE | `/api/boards/cards/:id` | カード更新（移動含む）・削除 |

すべて `/api/auth` を除き `Authorization: Bearer <token>` が必要です。
