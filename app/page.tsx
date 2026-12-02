"use client";

import { useEffect, useState } from "react";
import { CalendarDays, Users, MessageCircle, Sparkles, Check, Heart, ArrowRight, CalendarCheck, LogOut, LockKeyhole } from "lucide-react";
import { createClient, toAuthEmail } from "@/lib/supabase/client";

type Profile = { user_id: string; nickname: string };

export default function Home() {
  const [mode, setMode] = useState<"login" | "signup">("signup");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [passwordNew, setPasswordNew] = useState("");
  const [showPasswordChange, setShowPasswordChange] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    let active = true;
    supabase.auth.getUser().then(async ({ data }) => {
      if (!active || !data.user) return;
      const { data: row } = await supabase.from("profiles").select("user_id,nickname").eq("id", data.user.id).maybeSingle();
      if (active && row) setProfile(row);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) setProfile(null);
    });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);

  async function handleAuth(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("");
    setBusy(true);
    const form = new FormData(event.currentTarget);
    const userId = String(form.get("userId") ?? "").trim().toLowerCase();
    const password = String(form.get("password") ?? "");
    const nickname = String(form.get("nickname") ?? "").trim();
    const supabase = createClient();

    try {
      if (!/^[a-z0-9_-]{4,24}$/.test(userId)) throw new Error("ユーザーIDは半角英小文字・数字・_・-の4〜24文字で入力してね。");
      if (password.length < 8) throw new Error("パスワードは8文字以上にしてね。");

      if (mode === "signup") {
        if (nickname.length < 1 || nickname.length > 24) throw new Error("ニックネームは1〜24文字で入力してね。");
        if (password !== String(form.get("passwordConfirm") ?? "")) throw new Error("確認用パスワードが一致しないよ。");
        const { data, error } = await supabase.auth.signUp({
          email: toAuthEmail(userId),
          password,
          options: { data: { user_id: userId, nickname } },
        });
        if (error) throw error;
        if (!data.session) {
          setNotice("登録リクエストは受け付けたよ。Supabase側でメール確認が有効だと、この方式ではログインを完了できないため、管理設定の変更が必要だよ。");
          return;
        }
        if (!data.user) throw new Error("登録情報を取得できなかったよ。もう一度試してね。");
        const { data: row, error: profileError } = await supabase.from("profiles").select("user_id,nickname").eq("id", data.user.id).single();
        if (profileError) throw profileError;
        setProfile(row);
        setNotice("アカウントを作成したよ！");
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email: toAuthEmail(userId), password });
        if (error) throw new Error("ユーザーIDまたはパスワードが違うよ。");
        const { data: row, error: profileError } = await supabase.from("profiles").select("user_id,nickname").eq("id", data.user.id).single();
        if (profileError) throw profileError;
        setProfile(row);
        setNotice("ログインしたよ！");
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "処理に失敗したよ。もう一度試してね。");
    } finally {
      setBusy(false);
    }
  }

  async function handleSignOut() {
    setBusy(true);
    const { error } = await createClient().auth.signOut();
    setBusy(false);
    if (error) setNotice("ログアウトに失敗したよ。");
    else { setProfile(null); setNotice("ログアウトしたよ。"); }
  }

  async function handlePasswordChange(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (passwordNew.length < 8) { setNotice("新しいパスワードは8文字以上にしてね。"); return; }
    setBusy(true);
    const { error } = await createClient().auth.updateUser({ password: passwordNew });
    setBusy(false);
    if (error) setNotice(error.message);
    else { setPasswordNew(""); setShowPasswordChange(false); setNotice("パスワードを変更したよ！"); }
  }

  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="トモプラ ホーム">
          <span className="brand-mark"><CalendarCheck size={21} /></span><span>トモプラ</span>
        </a>
        <span className="top-note">MAKE PLANS, MAKE MEMORIES.</span>
      </header>

      {profile ? (
        <section className="hero" style={{minHeight:"70vh"}}>
          <div className="hero-copy">
            <span className="eyebrow"><Sparkles size={14} /> ログイン中</span>
            <h1>おかえり、<br /><span>{profile.nickname}！</span></h1>
            <p className="lead">トモプラへようこそ。ここからグループや予定を作っていこう。</p>
            <div className="feature-row"><span className="feature-chip">ユーザーID：{profile.user_id}</span></div>
            <button className="primary" style={{maxWidth:220,marginTop:24}} onClick={handleSignOut} disabled={busy}><LogOut size={15} /> ログアウト</button>
            <button className="tab" style={{marginTop:12}} onClick={() => setShowPasswordChange(v => !v)}>パスワードを変更</button>
            {showPasswordChange && <form onSubmit={handlePasswordChange} style={{maxWidth:360,marginTop:14}}>
              <label className="field"><span>新しいパスワード</span><input type="password" value={passwordNew} onChange={e => setPasswordNew(e.target.value)} minLength={8} autoComplete="new-password" required /></label>
              <button className="primary" type="submit" disabled={busy}>変更する</button>
            </form>}
            {notice && <p role="status" style={{fontSize:12,color:"#315fd0",marginTop:12}}>{notice}</p>}
          </div>
          <div className="visual"><div className="auth-card"><h2 className="auth-title">次の機能を準備中！</h2><p className="auth-sub">次はグループ作成と招待機能をつなげていくよ。</p><div className="feature-chip"><Users size={14}/> グループ機能</div><div className="feature-chip"><CalendarDays size={14}/> 日程調整</div><div className="feature-chip"><MessageCircle size={14}/> チャット</div></div></div>
        </section>
      ) : (
        <section className="hero">
          <div className="hero-copy">
            <span className="eyebrow"><Sparkles size={14} /> みんなの予定を、もっと簡単に。</span>
            <h1>「いつにする？」を<br /><span>もっと楽しく。</span></h1>
            <p className="lead">友達も、家族も、仲間も。予定を合わせて、話して、思い出をつくる。トモプラはみんなのための日程調整サービスです。</p>
            <div className="feature-row">
              <span className="feature-chip"><CalendarDays size={14} /> かんたん日程調整</span>
              <span className="feature-chip"><MessageCircle size={14} /> グループチャット</span>
              <span className="feature-chip"><Users size={14} /> みんなで共有</span>
            </div>
          </div>
          <div className="visual">
            <div className="orbit" />
            <div className="phone">
              <div className="phone-notch" />
              <div className="phone-head"><div><div className="phone-title">グループの予定</div><div style={{fontSize:10,color:"#8b97aa",marginTop:4}}>みんなで次のお出かけを計画しよう</div></div><div className="avatar">TP</div></div>
              <div className="event-card"><div className="event-top"><span>🍽️ FRIENDS</span><span>回答受付中</span></div><div className="event-name">週末のごはん会</div><div className="date-pills"><span className="date-pill">6/14 土</span><span className="date-pill">6/15 日</span><span className="date-pill">6/21 土</span></div><div className="progress"><span /></div><div style={{fontSize:10,color:"#8491a5",marginTop:7}}>5人中4人が回答しました</div></div>
              <div className="event-card"><div className="event-top"><span>✈️ TRIP</span><span>日程確定</span></div><div className="event-name">夏の小旅行</div><div style={{fontSize:11,color:"#7b899d"}}>6月28日（土）〜 29日（日）</div></div>
              <div className="chat-line"><span className="avatar">み</span><span>みんなで予定を相談中...</span><Heart size={14} color="#e58ba5" style={{marginLeft:"auto"}} /></div>
            </div>
            <div className="auth-card">
              <h2 className="auth-title">{mode === "signup" ? "さあ、はじめよう！" : "おかえりなさい！"}</h2>
              <p className="auth-sub">メールアドレス不要。ユーザーIDでかんたんログイン。</p>
              <div className="tabs">
                <button type="button" className={mode === "signup" ? "tab active" : "tab"} onClick={() => {setMode("signup");setNotice("");}}>新規登録</button>
                <button type="button" className={mode === "login" ? "tab active" : "tab"} onClick={() => {setMode("login");setNotice("");}}>ログイン</button>
              </div>
              <form onSubmit={handleAuth}>
                <label className="field"><span>ユーザーID</span><input name="userId" placeholder="例：tomopla123" autoComplete="username" minLength={4} maxLength={24} required /></label>
                {mode === "signup" && <label className="field"><span>ニックネーム</span><input name="nickname" placeholder="みんなに表示する名前" maxLength={24} required /></label>}
                <label className="field"><span>パスワード</span><input name="password" type="password" placeholder="8文字以上" autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength={8} required /></label>
                {mode === "signup" && <label className="field"><span>パスワード（確認）</span><input name="passwordConfirm" type="password" placeholder="もう一度入力" minLength={8} required /></label>}
                <button className="primary" type="submit" disabled={busy}>{busy ? "処理中..." : mode === "signup" ? "アカウントを作成" : "ログイン"} <ArrowRight size={15} style={{verticalAlign:"middle",marginLeft:5}} /></button>
              </form>
              {notice && <p role="status" style={{fontSize:11,color:"#315fd0",lineHeight:1.6,marginTop:12}}>{notice}</p>}
              <p className="auth-foot"><LockKeyhole size={11} style={{verticalAlign:"middle"}} /> パスワードはSupabase Authで安全に管理されます。</p>
            </div>
          </div>
        </section>
      )}
      <footer style={{textAlign:"center",padding:"0 18px 28px",fontSize:11,color:"#9aa5b5"}}>© 2026 Tomopla <span style={{margin:"0 8px"}}>·</span> <span><Check size={11} style={{verticalAlign:"middle"}} /> みんなの予定を、もっと簡単に。</span></footer>
    </main>
  );
}
