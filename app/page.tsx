"use client";

import { useState } from "react";
import { CalendarDays, Users, MessageCircle, Sparkles, Check, Heart, Image as ImageIcon, ArrowRight, CalendarCheck } from "lucide-react";

export default function Home() {
  const [mode, setMode] = useState<"login" | "signup">("signup");
  const [notice, setNotice] = useState("");

  function handlePreview(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice("画面のプレビューです。アカウント認証は次の開発ステップで接続します。");
  }

  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="トモプラ ホーム">
          <span className="brand-mark"><CalendarCheck size={21} /></span>
          <span>トモプラ</span>
        </a>
        <span className="top-note">MAKE PLANS, MAKE MEMORIES.</span>
      </header>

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
            <div className="phone-head">
              <div><div className="phone-title">グループの予定</div><div style={{fontSize:10,color:"#8b97aa",marginTop:4}}>みんなで次のお出かけを計画しよう</div></div>
              <div className="avatar">TP</div>
            </div>
            <div className="event-card">
              <div className="event-top"><span>🍽️ FRIENDS</span><span>回答受付中</span></div>
              <div className="event-name">週末のごはん会</div>
              <div className="date-pills"><span className="date-pill">6/14 土</span><span className="date-pill">6/15 日</span><span className="date-pill">6/21 土</span></div>
              <div className="progress"><span /></div>
              <div style={{fontSize:10,color:"#8491a5",marginTop:7}}>5人中4人が回答しました</div>
            </div>
            <div className="event-card">
              <div className="event-top"><span>✈️ TRIP</span><span>日程確定</span></div>
              <div className="event-name">夏の小旅行</div>
              <div style={{fontSize:11,color:"#7b899d"}}>6月28日（土）〜 29日（日）</div>
            </div>
            <div className="chat-line"><span className="avatar">み</span><span>みんなで予定を相談中...</span><Heart size={14} color="#e58ba5" style={{marginLeft:"auto"}} /></div>
          </div>
          <div className="auth-card">
            <h2 className="auth-title">{mode === "signup" ? "さあ、はじめよう！" : "おかえりなさい！"}</h2>
            <p className="auth-sub">メールアドレス不要。ユーザーIDでかんたんログイン。</p>
            <div className="tabs">
              <button className={mode === "signup" ? "tab active" : "tab"} onClick={() => {setMode("signup");setNotice("");}}>新規登録</button>
              <button className={mode === "login" ? "tab active" : "tab"} onClick={() => {setMode("login");setNotice("");}}>ログイン</button>
            </div>
            <form onSubmit={handlePreview}>
              <label className="field"><span>ユーザーID</span><input name="userId" placeholder="例：tomopla123" autoComplete="username" minLength={4} required /></label>
              {mode === "signup" && <label className="field"><span>ニックネーム</span><input name="nickname" placeholder="みんなに表示する名前" maxLength={24} required /></label>}
              <label className="field"><span>パスワード</span><input name="password" type="password" placeholder="8文字以上" autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength={8} required /></label>
              {mode === "signup" && <label className="field"><span>パスワード（確認）</span><input name="passwordConfirm" type="password" placeholder="もう一度入力" minLength={8} required /></label>}
              <button className="primary" type="submit">{mode === "signup" ? "アカウントを作成" : "ログイン"} <ArrowRight size={15} style={{verticalAlign:"middle",marginLeft:5}} /></button>
            </form>
            {notice && <p role="status" style={{fontSize:11,color:"#315fd0",lineHeight:1.6,marginTop:12}}>{notice}</p>}
            <p className="auth-foot">登録・利用は無料です。<br />パスワードは安全に管理されます。</p>
          </div>
        </div>
      </section>
      <footer style={{textAlign:"center",padding:"0 18px 28px",fontSize:11,color:"#9aa5b5"}}>© 2026 Tomopla <span style={{margin:"0 8px"}}>·</span> <span><Check size={11} style={{verticalAlign:"middle"}} /> みんなの予定を、もっと簡単に。</span></footer>
    </main>
  );
}
