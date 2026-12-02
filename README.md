# トモプラ (Tomopla)

友達・家族・仲間との日程調整とグループコミュニケーションを簡単にするWebサービスです。

## 技術スタック
- Next.js 15 / React 19 / TypeScript
- Supabase Auth / Postgres / Storage / Realtime
- Vercel
- GitHubをメインリポジトリ、GitLabをバックアップ先として利用予定

## 開発環境
1. Node.js 20.9以上を用意
2. `npm install`
3. `.env.example` を `.env.local` にコピーしてSupabaseのURLとPublishable Keyを設定
4. `npm run dev`

## 認証方式
- ユーザーIDとパスワードで登録・ログイン（メールアドレスはユーザーに要求しない）
- Supabase Authの内部識別子として `<user_id>@users.tomopla.invalid` を使用
- ニックネームはAuthユーザーメタデータからDBトリガーで `profiles` に作成
- パスワードはSupabase Authが管理し、アプリ独自の平文保存はしない
- ログアウト、ログイン状態の復元、ログイン後のパスワード変更に対応

### Supabase側の必須設定
このメールアドレス不要方式では、Authのメール確認を無効にする必要がある。Supabase Dashboardで **Authentication → Providers → Email** を開き、**Confirm email** をOFFにすること。確認メールを送れない内部用アドレスを使うため、この設定がONだと登録後にセッションが発行されずログイン完了できない。

> パスワードを忘れた場合の本人確認・復旧手段はまだ未実装。メールアドレスを使わない仕様のため、公開前に別の復旧方法を設計する必要がある。

## 実装状況
- [x] 初期Next.js構成・日本語ランディングページ
- [x] ユーザーID/ニックネーム/パスワードの登録・ログイン画面とSupabase Auth接続
- [x] ログアウト・セッション復元・ログイン後のパスワード変更
- [x] profiles作成用DBトリガー
- [ ] Supabase Authのメール確認設定の確認
- [ ] 実機での新規登録・ログイン・ログアウト試験
- [ ] パスワード忘れ時の復旧方法
- [ ] グループ・メンバー管理
- [ ] 日程調整・回答・集計
- [ ] テキスト/画像チャット
- [ ] 通知・割り勘
