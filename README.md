# トモプラ (Tomopla)

友達・家族・仲間との日程調整とグループコミュニケーションを簡単にするWebサービスです。

## 技術スタック
- Next.js 15 / React 19 / TypeScript
- Supabase (Auth / Postgres / Storage / Realtime)
- Vercel
- GitHubをメインリポジトリ、GitLabをバックアップ先として利用予定

## 開発環境
1. Node.js 20.9以上を用意
2. `npm install`
3. `.env.example` を `.env.local` にコピーしてSupabaseのURLとPublishable Keyを設定
4. `npm run dev`

## 現在の実装状況
- [x] 初期Next.js構成
- [x] 日本語ランディングページ・レスポンシブデザイン
- [x] ユーザーID/ニックネーム/パスワードの登録画面UI
- [ ] ユーザーID認証のサーバー実装
- [ ] グループ・メンバー管理
- [ ] 日程調整・回答・集計
- [ ] テキスト/画像チャット
- [ ] 通知・割り勘

> 現在の登録・ログインフォームは画面プレビューです。認証処理やデータ保存はまだ接続されていません。公開前に必ず実装とセキュリティテストを行ってください。
