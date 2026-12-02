"use client";

import { useEffect, useState } from "react";
import { CalendarDays, Users, MessageCircle, Sparkles, Check, Heart, ArrowRight, CalendarCheck, LogOut, LockKeyhole, Plus, Copy, Link2, UserPlus, Pencil, RefreshCw } from "lucide-react";
import { createClient, toAuthEmail } from "@/lib/supabase/client";

type Profile = { id: string; user_id: string; nickname: string };
type Group = { id: string; name: string; invite_code: string; created_at: string };
type Member = { user_id: string; nickname: string; user_name: string; role: string };
type EventItem = { id: string; group_id: string; title: string; description: string; status: "open" | "confirmed"; confirmed_candidate_id: string | null; created_at: string };
type Candidate = { id: string; event_id: string; starts_at: string };
type EventAnswer = { user_id: string; nickname: string; response: "yes" | "maybe" | "no" };
type ChatMessage = { id: string; group_id: string; sender_id: string; body: string; image_path: string | null; reply_to_message_id: string | null; created_at: string; nickname: string; image_url: string | null; reply_message?: { id: string; sender_id: string; nickname: string; body: string; image_path: string | null } | null };

export default function Home() {
  const [mode, setMode] = useState<"login" | "signup">("signup");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [passwordNew, setPasswordNew] = useState("");
  const [showPasswordChange, setShowPasswordChange] = useState(false);
  const [groups, setGroups] = useState<Group[]>([]);
  const [membersByGroup, setMembersByGroup] = useState<Record<string, Member[]>>({});
  const [selectedGroupId, setSelectedGroupId] = useState("");
  const [newGroupName, setNewGroupName] = useState("");
  const [inviteCode, setInviteCode] = useState("");
  const [editingGroupId, setEditingGroupId] = useState("");
  const [editingGroupName, setEditingGroupName] = useState("");
  const [events, setEvents] = useState<EventItem[]>([]);
  const [candidatesByEvent, setCandidatesByEvent] = useState<Record<string, Candidate[]>>({});
  const [answersByCandidate, setAnswersByCandidate] = useState<Record<string, EventAnswer[]>>({});
  const [eventTitle, setEventTitle] = useState("");
  const [eventDescription, setEventDescription] = useState("");
  const [candidateDates, setCandidateDates] = useState(["", "", ""]);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [readersByMessage, setReadersByMessage] = useState<Record<string, string[]>>({});
  const [chatText, setChatText] = useState("");
  const [chatImage, setChatImage] = useState<File | null>(null);
  const [replyTarget, setReplyTarget] = useState<ChatMessage | null>(null);
  const [chatBusy, setChatBusy] = useState(false);

  async function loadGroups(userId: string) {
    const supabase = createClient();
    const { data: memberships, error: membershipError } = await supabase
      .from("group_members").select("group_id").eq("user_id", userId);
    if (membershipError) { setNotice("グループ情報を読み込めなかったよ。"); return; }
    const groupIds = [...new Set((memberships ?? []).map(row => row.group_id))];
    if (groupIds.length === 0) {
      setGroups([]); setMembersByGroup({}); setSelectedGroupId(""); return;
    }
    const { data: groupRows, error: groupError } = await supabase
      .from("groups").select("id,name,invite_code,created_at").in("id", groupIds).order("created_at", { ascending: false });
    if (groupError) { setNotice("グループ情報を読み込めなかったよ。"); return; }
    const { data: memberRows, error: membersError } = await supabase
      .from("group_members").select("group_id,user_id,role").in("group_id", groupIds);
    if (membersError) { setNotice("メンバー情報を読み込めなかったよ。"); return; }
    const userIds = [...new Set((memberRows ?? []).map(row => row.user_id))];
    const { data: profileRows } = await supabase.from("profiles").select("id,user_id,nickname").in("id", userIds);
    const profileMap = new Map((profileRows ?? []).map(row => [row.id, row]));
    const grouped: Record<string, Member[]> = {};
    for (const row of memberRows ?? []) {
      const memberProfile = profileMap.get(row.user_id);
      (grouped[row.group_id] ??= []).push({
        user_id: row.user_id,
        nickname: memberProfile?.nickname ?? "メンバー",
        user_name: memberProfile?.user_id ?? "",
        role: row.role,
      });
    }
    setGroups((groupRows ?? []) as Group[]);
    setMembersByGroup(grouped);
    setSelectedGroupId(current => groupRows?.some(group => group.id === current) ? current : groupRows?.[0]?.id ?? "");
  }

  useEffect(() => {
    const supabase = createClient();
    let active = true;
    supabase.auth.getUser().then(async ({ data }) => {
      if (!active || !data.user) return;
      const { data: row } = await supabase.from("profiles").select("id,user_id,nickname").eq("id", data.user.id).maybeSingle();
      if (active && row) setProfile(row);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session?.user) { setProfile(null); setGroups([]); setMembersByGroup({}); }
    });
    return () => { active = false; listener.subscription.unsubscribe(); };
  }, []);

  async function loadEvents(groupId: string) {
    const supabase = createClient();
    const { data: eventRows, error } = await supabase.from("events").select("id,group_id,title,description,status,confirmed_candidate_id,created_at").eq("group_id", groupId).order("created_at", { ascending: false });
    if (error) { setNotice("日程を読み込めなかったよ。"); return; }
    const items = (eventRows ?? []) as EventItem[];
    setEvents(items);
    if (!items.length) { setCandidatesByEvent({}); setAnswersByCandidate({}); return; }
    const { data: candidateRows, error: candidateError } = await supabase.from("event_candidates").select("id,event_id,starts_at").in("event_id", items.map(item => item.id)).order("starts_at");
    if (candidateError) { setNotice("候補日を読み込めなかったよ。"); return; }
    const candidates = (candidateRows ?? []) as Candidate[];
    const grouped: Record<string, Candidate[]> = {};
    for (const candidate of candidates) (grouped[candidate.event_id] ??= []).push(candidate);
    setCandidatesByEvent(grouped);
    if (!candidates.length) { setAnswersByCandidate({}); return; }
    const { data: answerRows, error: answerError } = await supabase.from("event_responses").select("candidate_id,user_id,response").in("candidate_id", candidates.map(item => item.id));
    if (answerError) { setNotice("回答を読み込めなかったよ。"); return; }
    const userIds = [...new Set((answerRows ?? []).map(row => row.user_id))];
    const { data: profiles } = userIds.length ? await supabase.from("profiles").select("id,nickname").in("id", userIds) : { data: [] };
    const nicknames = new Map((profiles ?? []).map(row => [row.id, row.nickname]));
    const answerGroups: Record<string, EventAnswer[]> = {};
    for (const answer of answerRows ?? []) (answerGroups[answer.candidate_id] ??= []).push({ user_id: answer.user_id, nickname: nicknames.get(answer.user_id) ?? "メンバー", response: answer.response });
    setAnswersByCandidate(answerGroups);
  }

  async function handleCreateEvent(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedGroup) return;
    const dates = candidateDates.filter(Boolean);
    if (!dates.length) { setNotice("候補日を1つ以上入力してね。"); return; }
    setBusy(true); setNotice("");
    const { error } = await createClient().rpc("create_tomopla_event", {
      p_group_id: selectedGroup.id,
      p_title: eventTitle.trim(),
      p_description: eventDescription.trim(),
      p_candidate_dates: dates.map(date => new Date(date).toISOString()),
    });
    if (error) setNotice(error.message);
    else {
      setEventTitle(""); setEventDescription(""); setCandidateDates(["", "", ""]);
      setNotice("日程調整を作成したよ！");
      await loadEvents(selectedGroup.id);
    }
    setBusy(false);
  }

  async function handleEventResponse(candidateId: string, response: "yes" | "maybe" | "no") {
    if (!profile || !selectedGroup) return;
    setBusy(true);
    const { error } = await createClient().from("event_responses").upsert({ candidate_id: candidateId, user_id: profile.id, response, updated_at: new Date().toISOString() }, { onConflict: "candidate_id,user_id" });
    if (error) setNotice("回答を保存できなかったよ。");
    else await loadEvents(selectedGroup.id);
    setBusy(false);
  }

  async function handleConfirmDate(eventId: string, candidateId: string) {
    if (!selectedGroup) return;
    setBusy(true);
    const { error } = await createClient().from("events").update({ status: "confirmed", confirmed_candidate_id: candidateId }).eq("id", eventId);
    if (error) setNotice("日程を確定できなかったよ。");
    else { setNotice("日程を確定したよ！"); await loadEvents(selectedGroup.id); }
    setBusy(false);
  }

  async function loadMessages(groupId: string) {
    const supabase = createClient();
    const { data: rows, error } = await supabase.from("messages")
      .select("id,group_id,sender_id,body,image_path,reply_to_message_id,created_at")
      .eq("group_id", groupId).order("created_at", { ascending: true }).limit(100);
    if (error) { setNotice("チャット履歴を読み込めなかったよ。"); return; }
    const senderIds = [...new Set((rows ?? []).map(row => row.sender_id))];
    const { data: profiles } = senderIds.length
      ? await supabase.from("profiles").select("id,nickname").in("id", senderIds)
      : { data: [] };
    const nicknameMap = new Map((profiles ?? []).map(row => [row.id, row.nickname]));
    const hydrated = await Promise.all((rows ?? []).map(async row => {
      let imageUrl: string | null = null;
      if (row.image_path) {
        const { data } = await supabase.storage.from("tomopla-chat-images").createSignedUrl(row.image_path, 3600);
        imageUrl = data?.signedUrl ?? null;
      }
      return { ...row, nickname: nicknameMap.get(row.sender_id) ?? "メンバー", image_url: imageUrl } as ChatMessage;
    }));
    const parentIds = [...new Set(hydrated.map(message => message.reply_to_message_id).filter((id): id is string => Boolean(id)))];
    let parentMap = new Map<string, { id: string; sender_id: string; body: string; image_path: string | null; nickname: string }>();
    if (parentIds.length) {
      const { data: parentRows } = await supabase.from("messages").select("id,sender_id,body,image_path").in("id", parentIds);
      const parentSenderIds = [...new Set((parentRows ?? []).map(row => row.sender_id))];
      const { data: parentProfiles } = parentSenderIds.length
        ? await supabase.from("profiles").select("id,nickname").in("id", parentSenderIds)
        : { data: [] };
      const parentNicknames = new Map((parentProfiles ?? []).map(row => [row.id, row.nickname]));
      parentMap = new Map((parentRows ?? []).map(row => [row.id, { ...row, nickname: parentNicknames.get(row.sender_id) ?? "メンバー" }]));
    }
    const hydratedWithReplies = hydrated.map(message => ({ ...message, reply_message: message.reply_to_message_id ? parentMap.get(message.reply_to_message_id) ?? null : null }));
    setMessages(hydratedWithReplies);
    const unreadIncoming = profile ? hydrated
      .filter(message => message.sender_id !== profile.id)
      .map(message => ({ message_id: message.id, user_id: profile.id })) : [];
    if (unreadIncoming.length) {
      const { error: markError } = await supabase.from("message_reads").insert(unreadIncoming);
      if (markError && markError.code !== "23505") setNotice("既読を更新できなかったよ。");
    }

    // RLS only allows reading receipts for messages sent by the current user.
    const ownMessageIds = hydrated
      .filter(message => message.sender_id === profile?.id)
      .map(message => message.id);
    if (!ownMessageIds.length) { setReadersByMessage({}); return; }
    const { data: ownMessageReads, error: readsError } = await supabase
      .from("message_reads").select("message_id,user_id").in("message_id", ownMessageIds);
    if (readsError) { setNotice("既読情報を読み込めなかったよ。"); return; }
    const groupedReads: Record<string, string[]> = {};
    for (const read of ownMessageReads ?? []) (groupedReads[read.message_id] ??= []).push(read.user_id);
    setReadersByMessage(groupedReads);
  }

  async function handleSendMessage(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedGroup || !profile || (!chatText.trim() && !chatImage)) return;
    if (chatText.length > 2000) { setNotice("メッセージは2000文字以内にしてね。"); return; }
    if (chatImage && (!["image/jpeg","image/png","image/webp","image/gif"].includes(chatImage.type) || chatImage.size > 8 * 1024 * 1024)) {
      setNotice("画像はJPEG・PNG・WebP・GIF、8MB以内にしてね。"); return;
    }
    setChatBusy(true); setNotice("");
    const supabase = createClient();
    let imagePath: string | null = null;
    try {
      if (chatImage) {
        const extension = chatImage.type === "image/jpeg" ? "jpg" : chatImage.type.split("/")[1];
        imagePath = selectedGroup.id + "/" + profile.id + "/" + crypto.randomUUID() + "." + extension;
        const { error: uploadError } = await supabase.storage.from("tomopla-chat-images").upload(imagePath, chatImage, { contentType: chatImage.type, upsert: false });
        if (uploadError) throw uploadError;
      }
      const { error } = await supabase.from("messages").insert({
        group_id: selectedGroup.id, sender_id: profile.id, body: chatText.trim(), image_path: imagePath,
        reply_to_message_id: replyTarget?.id ?? null,
      });
      if (error) {
        if (imagePath) await supabase.storage.from("tomopla-chat-images").remove([imagePath]);
        throw error;
      }
      setChatText(""); setChatImage(null); setReplyTarget(null);
      const fileInput = document.getElementById("chat-image-input") as HTMLInputElement | null;
      if (fileInput) fileInput.value = "";
      await loadMessages(selectedGroup.id);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "メッセージを送れなかったよ。");
    } finally { setChatBusy(false); }
  }

  async function handleDeleteMessage(message: ChatMessage) {
    if (!profile || !selectedGroup || message.sender_id !== profile.id) return;
    if (!window.confirm("このメッセージを削除する？")) return;
    setChatBusy(true);
    const supabase = createClient();
    const { error } = await supabase.from("messages").delete().eq("id", message.id);
    if (error) setNotice("メッセージを削除できなかったよ。");
    else {
      if (message.image_path) await supabase.storage.from("tomopla-chat-images").remove([message.image_path]);
      await loadMessages(selectedGroup.id);
    }
    setChatBusy(false);
  }

  useEffect(() => {
    if (!selectedGroupId) { setMessages([]); setReplyTarget(null); return; }
    setReplyTarget(null);
    void loadMessages(selectedGroupId);
    const supabase = createClient();
    const channel = supabase.channel("tomopla-chat-" + selectedGroupId)
      .on("postgres_changes", { event: "*", schema: "public", table: "messages", filter: "group_id=eq." + selectedGroupId }, () => {
        void loadMessages(selectedGroupId);
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "message_reads" }, () => {
        void loadMessages(selectedGroupId);
      }).subscribe();
    return () => { void supabase.removeChannel(channel); };
  }, [selectedGroupId]);

  useEffect(() => {
    if (profile) void loadGroups(profile.id);
  }, [profile]);

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("invite");
    if (code) setInviteCode(code.toUpperCase());
  }, []);

  async function handleAuth(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setNotice(""); setBusy(true);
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
        const { data, error } = await supabase.auth.signUp({ email: toAuthEmail(userId), password, options: { data: { user_id: userId, nickname } } });
        if (error) throw error;
        if (!data.session) { setNotice("登録リクエストは受け付けたよ。Supabase側のメール確認設定を確認してね。"); return; }
        if (!data.user) throw new Error("登録情報を取得できなかったよ。もう一度試してね。");
        const { data: row, error: profileError } = await supabase.from("profiles").select("id,user_id,nickname").eq("id", data.user.id).single();
        if (profileError) throw profileError;
        setProfile(row); setNotice("アカウントを作成したよ！");
      } else {
        const { data, error } = await supabase.auth.signInWithPassword({ email: toAuthEmail(userId), password });
        if (error) throw new Error("ユーザーIDまたはパスワードが違うよ。");
        const { data: row, error: profileError } = await supabase.from("profiles").select("id,user_id,nickname").eq("id", data.user.id).single();
        if (profileError) throw profileError;
        setProfile(row); setNotice("ログインしたよ！");
      }
    } catch (error) { setNotice(error instanceof Error ? error.message : "処理に失敗したよ。もう一度試してね。"); }
    finally { setBusy(false); }
  }

  async function handleSignOut() {
    setBusy(true); const { error } = await createClient().auth.signOut(); setBusy(false);
    if (error) setNotice("ログアウトに失敗したよ。");
    else { setProfile(null); setGroups([]); setNotice("ログアウトしたよ。"); }
  }

  async function handlePasswordChange(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (passwordNew.length < 8) { setNotice("新しいパスワードは8文字以上にしてね。"); return; }
    setBusy(true); const { error } = await createClient().auth.updateUser({ password: passwordNew }); setBusy(false);
    if (error) setNotice(error.message);
    else { setPasswordNew(""); setShowPasswordChange(false); setNotice("パスワードを変更したよ！"); }
  }

  async function handleCreateGroup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!newGroupName.trim()) return;
    setBusy(true); setNotice("");
    const { data, error } = await createClient().rpc("create_tomopla_group", { p_name: newGroupName.trim() });
    if (error) setNotice(error.message.includes("duplicate") ? "もう一度試してね。" : error.message);
    else {
      const created = Array.isArray(data) ? data[0] : data;
      setNewGroupName(""); setNotice("グループを作成したよ！");
      if (profile) await loadGroups(profile.id);
      if (created?.id) setSelectedGroupId(created.id);
    }
    setBusy(false);
  }

  async function handleJoinGroup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setNotice("");
    const { data, error } = await createClient().rpc("join_tomopla_group", { p_invite_code: inviteCode.trim().toUpperCase() });
    if (error) setNotice(error.message);
    else {
      setNotice("グループに参加したよ！");
      if (profile) await loadGroups(profile.id);
      if (typeof data === "string") setSelectedGroupId(data);
      setInviteCode("");
      window.history.replaceState({}, "", window.location.pathname);
    }
    setBusy(false);
  }

  async function handleRenameGroup(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (!selectedGroup || !editingGroupName.trim()) return;
    setBusy(true);
    const { error } = await createClient().from("groups").update({ name: editingGroupName.trim() }).eq("id", selectedGroup.id);
    if (error) setNotice("グループ名を変更できなかったよ。管理者権限を確認してね。");
    else { setNotice("グループ名を変更したよ！"); setEditingGroupId(""); if (profile) await loadGroups(profile.id); }
    setBusy(false);
  }

  async function copyInviteLink(group: Group) {
    const link = `${window.location.origin}/?invite=${group.invite_code}`;
    try { await navigator.clipboard.writeText(link); setNotice("招待リンクをコピーしたよ！"); }
    catch { setNotice(`招待コード：${group.invite_code}（コピーできない場合はコードを共有してね）`); }
  }

  const selectedGroup = groups.find(group => group.id === selectedGroupId);
  const selectedMembers = selectedGroup ? membersByGroup[selectedGroup.id] ?? [] : [];
  const myRole = selectedMembers.find(member => member.user_id === profile?.id)?.role;

  return (
    <main className="shell">
      <header className="topbar">
        <a className="brand" href="#" aria-label="トモプラ ホーム"><span className="brand-mark"><CalendarCheck size={21} /></span><span>トモプラ</span></a>
        <span className="top-note">MAKE PLANS, MAKE MEMORIES.</span>
      </header>
      {profile ? (
        <section className="dashboard">
          <div className="welcome-row">
            <div><span className="eyebrow"><Sparkles size={14} /> ログイン中</span><h1>おかえり、<span>{profile.nickname}！</span></h1><p className="lead">友達との予定を、ここから作っていこう。</p></div>
            <div className="account-actions"><span className="feature-chip">ID：{profile.user_id}</span><button className="secondary" onClick={handleSignOut} disabled={busy}><LogOut size={15}/> ログアウト</button><button className="text-button" onClick={() => setShowPasswordChange(v => !v)}>パスワード変更</button></div>
          </div>
          {showPasswordChange && <form className="inline-form password-form" onSubmit={handlePasswordChange}><input type="password" value={passwordNew} onChange={e => setPasswordNew(e.target.value)} minLength={8} placeholder="新しいパスワード（8文字以上）" required/><button className="primary compact" disabled={busy}>変更する</button></form>}
          <div className="group-layout">
            <aside className="group-sidebar">
              <div className="section-heading"><div><span className="eyebrow"><Users size={13}/> MY GROUPS</span><h2>グループ</h2></div><span className="count-pill">{groups.length}</span></div>
              {groups.length ? <div className="group-list">{groups.map(group => <button key={group.id} className={selectedGroupId === group.id ? "group-list-item selected" : "group-list-item"} onClick={() => setSelectedGroupId(group.id)}><span className="group-avatar"><Users size={17}/></span><span className="group-list-copy"><strong>{group.name}</strong><small>{(membersByGroup[group.id] ?? []).length}人のメンバー</small></span><ArrowRight size={15}/></button>)}</div> : <p className="empty-copy">まだグループがないよ。最初のグループを作ってみよう！</p>}
              <form className="create-box" onSubmit={handleCreateGroup}><h3><Plus size={16}/> グループを作成</h3><input value={newGroupName} onChange={e => setNewGroupName(e.target.value)} placeholder="グループ名（60文字以内）" maxLength={60} required/><button className="primary compact" disabled={busy}>作成する</button></form>
              <form className="join-box" onSubmit={handleJoinGroup}><h3><UserPlus size={16}/> 招待コードで参加</h3><input value={inviteCode} onChange={e => setInviteCode(e.target.value.toUpperCase())} placeholder="8桁の招待コード" maxLength={8} minLength={8} required/><button className="secondary compact" disabled={busy}>参加する</button></form>
            </aside>
            <section className="group-main">
              {selectedGroup ? <>
                <div className="group-title-row"><div><span className="eyebrow">GROUP SPACE</span>{editingGroupId === selectedGroup.id ? <form className="rename-form" onSubmit={handleRenameGroup}><input value={editingGroupName} onChange={e => setEditingGroupName(e.target.value)} maxLength={60} required/><button className="secondary compact" disabled={busy}>保存</button><button type="button" className="text-button" onClick={() => setEditingGroupId("")}>キャンセル</button></form> : <h2>{selectedGroup.name}{(myRole === "owner" || myRole === "admin") && <button className="icon-button" aria-label="グループ名を編集" onClick={() => {setEditingGroupId(selectedGroup.id);setEditingGroupName(selectedGroup.name);}}><Pencil size={16}/></button>}</h2>}<p className="muted">グループで予定やメッセージを共有しよう。</p></div><button className="icon-button refresh" onClick={() => profile && loadGroups(profile.id)} aria-label="更新"><RefreshCw size={17}/></button></div>
                <div className="invite-panel"><div className="invite-icon"><Link2 size={20}/></div><div className="invite-copy"><strong>友達をグループに招待</strong><span>招待リンクを共有するか、コードを送ってね。</span><code>{selectedGroup.invite_code}</code></div><button className="primary compact copy-button" onClick={() => copyInviteLink(selectedGroup)}><Copy size={14}/> 招待リンクをコピー</button></div>
                <div className="members-panel"><div className="panel-heading"><h3><Users size={17}/> メンバー</h3><span>{selectedMembers.length}人</span></div><div className="member-list">{selectedMembers.map(member => <div className="member-row" key={member.user_id}><span className="member-avatar">{member.nickname.slice(0,1)}</span><span className="member-name"><strong>{member.nickname}</strong><small>@{member.user_name}</small></span><span className={member.role === "owner" ? "role-tag owner" : "role-tag"}>{member.role === "owner" ? "オーナー" : member.role === "admin" ? "管理者" : "メンバー"}</span></div>)}</div></div>
                <section className="schedule-section">
                  <div className="panel-heading schedule-heading"><div><h3><CalendarDays size={17}/> 日程調整</h3><p>候補日を作って、みんなの都合を集めよう。</p></div><span>{events.length}件</span></div>
                  <form className="event-create-form" onSubmit={handleCreateEvent}>
                    <h4>新しい日程調整を作成</h4>
                    <input value={eventTitle} onChange={e => setEventTitle(e.target.value)} placeholder="予定の名前（例：週末のごはん会）" maxLength={100} required/>
                    <textarea value={eventDescription} onChange={e => setEventDescription(e.target.value)} placeholder="メモ（任意）" rows={2}/>
                    <div className="candidate-inputs">{candidateDates.map((date, index) => <label key={index}><span>候補日 {index + 1}</span><input type="datetime-local" value={date} onChange={e => setCandidateDates(current => current.map((value, i) => i === index ? e.target.value : value))}/></label>)}</div>
                    <button type="button" className="text-button add-candidate" onClick={() => setCandidateDates(current => current.length < 8 ? [...current, ""] : current)} disabled={candidateDates.length >= 8}>＋ 候補日を追加（最大8件）</button>
                    <button className="primary compact" disabled={busy}>日程調整を作成</button>
                  </form>
                  {events.some(item => item.status === "confirmed" && item.confirmed_candidate_id) && <div className="confirmed-events-panel">
                    <div className="confirmed-events-title"><CalendarCheck size={16}/> 確定した予定</div>
                    {events.filter(item => item.status === "confirmed" && item.confirmed_candidate_id).map(item => {
                      const confirmedCandidate = (candidatesByEvent[item.id] ?? []).find(candidate => candidate.id === item.confirmed_candidate_id);
                      return <div className="confirmed-event-row" key={item.id}>
                        <strong>{item.title}</strong>
                        <span>{confirmedCandidate ? new Date(confirmedCandidate.starts_at).toLocaleString("ja-JP", { year:"numeric", month:"long", day:"numeric", weekday:"short", hour:"2-digit", minute:"2-digit" }) : "確定日を読み込み中..."}</span>
                      </div>;
                    })}
                  </div>}
                  <div className="event-list">{events.length ? events.map(item => {
                    const candidates = candidatesByEvent[item.id] ?? [];
                    return <article className="event-item" key={item.id}>
                      <div className="event-item-head"><div><span className={item.status === "confirmed" ? "event-status confirmed" : "event-status"}>{item.status === "confirmed" ? "日程確定" : "回答受付中"}</span><h4>{item.title}</h4>{item.description && <p>{item.description}</p>}</div></div>
                      <div className="candidate-list">{candidates.map(candidate => {
                        const answers = answersByCandidate[candidate.id] ?? [];
                        const mine = answers.find(answer => answer.user_id === profile?.id)?.response;
                        const count = (kind: string) => answers.filter(answer => answer.response === kind).length;
                        return <div className={item.confirmed_candidate_id === candidate.id ? "candidate-row confirmed-row" : "candidate-row"} key={candidate.id}>
                          <div className="candidate-date"><strong>{new Date(candidate.starts_at).toLocaleString("ja-JP", { month:"numeric", day:"numeric", weekday:"short", hour:"2-digit", minute:"2-digit" })}</strong>{item.confirmed_candidate_id === candidate.id && <span>確定日</span>}</div>
                          <div className="response-counts"><span>○ {count("yes")}</span><span>△ {count("maybe")}</span><span>× {count("no")}</span></div>
                          {item.status === "open" && <div className="response-actions"><button type="button" className={mine === "yes" ? "response-button yes active" : "response-button yes"} onClick={() => handleEventResponse(candidate.id,"yes")} disabled={busy}>○</button><button type="button" className={mine === "maybe" ? "response-button maybe active" : "response-button maybe"} onClick={() => handleEventResponse(candidate.id,"maybe")} disabled={busy}>△</button><button type="button" className={mine === "no" ? "response-button no active" : "response-button no"} onClick={() => handleEventResponse(candidate.id,"no")} disabled={busy}>×</button></div>}
                          {item.status === "open" && (myRole === "owner" || myRole === "admin") && <button type="button" className="confirm-date" onClick={() => handleConfirmDate(item.id,candidate.id)} disabled={busy}>この日程に確定</button>}
                          <div className="answer-names">{answers.map(answer => <span key={answer.user_id}>{answer.nickname} {answer.response === "yes" ? "○" : answer.response === "maybe" ? "△" : "×"}</span>)}</div>
                        </div>;
                      })}</div>
                    </article>;
                  }) : <p className="empty-copy">まだ日程調整はないよ。上から最初の予定を作ってみよう！</p>}</div>
                </section>
                <section className="chat-panel">
                  <div className="panel-heading"><h3><MessageCircle size={17}/> グループチャット</h3><span>最新100件</span></div>
                  <div className="chat-history" aria-live="polite">
                    {messages.length ? messages.map(message => <div id={"chat-message-" + message.id} className={message.sender_id === profile?.id ? "chat-message mine" : "chat-message"} key={message.id}>
                      <div className="chat-message-meta"><strong>{message.sender_id === profile?.id ? "自分" : message.nickname}</strong><time>{new Date(message.created_at).toLocaleString("ja-JP",{month:"numeric",day:"numeric",hour:"2-digit",minute:"2-digit"})}</time></div>
                      <div className="chat-bubble">
                        {message.reply_to_message_id && <button type="button" className="reply-quote" onClick={() => { if (message.reply_message) document.getElementById("chat-message-" + message.reply_message.id)?.scrollIntoView({behavior:"smooth",block:"center"}); }}><strong>{message.reply_message?.nickname ?? "元のメッセージ"}</strong><span>{message.reply_message ? (message.reply_message.body || (message.reply_message.image_path ? "📷 画像" : "メッセージ")) : "元のメッセージは削除されたよ"}</span></button>}
                        {message.body && <p>{message.body}</p>}
                        {message.image_url && <a href={message.image_url} target="_blank" rel="noreferrer"><img className="chat-image" src={message.image_url} alt="送信された画像"/></a>}
                        {message.image_path && !message.image_url && <span className="image-unavailable">画像を表示できないよ</span>}
                      </div>
                      <div className="chat-message-footer">
                        <button type="button" className="reply-message" onClick={() => setReplyTarget(message)} disabled={chatBusy}>返信</button>
                        {message.sender_id === profile?.id && <span className="read-count">既読 {Math.min(readersByMessage[message.id]?.length ?? 0, Math.max(0, selectedMembers.filter(member => member.user_id !== message.sender_id).length))}/{Math.max(0, selectedMembers.filter(member => member.user_id !== message.sender_id).length)}</span>}
                        {message.sender_id === profile?.id && <button type="button" className="delete-message" onClick={() => handleDeleteMessage(message)} disabled={chatBusy}>削除</button>}
                      </div>
                    </div>) : <p className="empty-copy chat-empty">まだメッセージはないよ。最初のメッセージを送ってみよう！</p>}
                  </div>
                  <form className="chat-compose" onSubmit={handleSendMessage}>
                    {replyTarget && <div className="reply-compose"><div><strong>{replyTarget.sender_id === profile?.id ? "自分" : replyTarget.nickname} に返信</strong><span>{replyTarget.body || (replyTarget.image_path ? "📷 画像" : "メッセージ")}</span></div><button type="button" onClick={() => setReplyTarget(null)}>×</button></div>}
                    {chatImage && <div className="selected-image"><span>{chatImage.name}</span><button type="button" onClick={() => {setChatImage(null);const input=document.getElementById("chat-image-input") as HTMLInputElement|null;if(input)input.value="";}}>取り消す</button></div>}
                    <textarea value={chatText} onChange={e => setChatText(e.target.value)} placeholder="メッセージを入力..." rows={2} maxLength={2000}/>
                    <div className="chat-compose-actions"><label className="attach-image" htmlFor="chat-image-input">画像を添付</label><input id="chat-image-input" className="visually-hidden" type="file" accept="image/jpeg,image/png,image/webp,image/gif" onChange={e => setChatImage(e.target.files?.[0] ?? null)}/><span>画像は8MBまで</span><button className="primary compact" type="submit" disabled={chatBusy || (!chatText.trim() && !chatImage)}>{chatBusy ? "送信中..." : "送信"}</button></div>
                  </form>
                </section>
              </> : <div className="no-group"><Users size={38}/><h2>グループを作ろう</h2><p>左側からグループを作成するか、招待コードで参加してね。</p></div>}
            </section>
          </div>
          {notice && <p role="status" className="notice">{notice}</p>}
        </section>
      ) : (
        <section className="hero">
          <div className="hero-copy"><span className="eyebrow"><Sparkles size={14} /> みんなの予定を、もっと簡単に。</span><h1>「いつにする？」を<br/><span>もっと楽しく。</span></h1><p className="lead">友達も、家族も、仲間も。予定を合わせて、話して、思い出をつくる。トモプラはみんなのための日程調整サービスです。</p><div className="feature-row"><span className="feature-chip"><CalendarDays size={14}/> かんたん日程調整</span><span className="feature-chip"><MessageCircle size={14}/> グループチャット</span><span className="feature-chip"><Users size={14}/> みんなで共有</span></div></div>
          <div className="visual"><div className="orbit"/><div className="phone"><div className="phone-notch"/><div className="phone-head"><div><div className="phone-title">グループの予定</div><div style={{fontSize:10,color:"#8b97aa",marginTop:4}}>みんなで次のお出かけを計画しよう</div></div><div className="avatar">TP</div></div><div className="event-card"><div className="event-top"><span>🍽️ FRIENDS</span><span>回答受付中</span></div><div className="event-name">週末のごはん会</div><div className="date-pills"><span className="date-pill">6/14 土</span><span className="date-pill">6/15 日</span><span className="date-pill">6/21 土</span></div><div className="progress"><span/></div><div style={{fontSize:10,color:"#8491a5",marginTop:7}}>5人中4人が回答しました</div></div><div className="event-card"><div className="event-top"><span>✈️ TRIP</span><span>日程確定</span></div><div className="event-name">夏の小旅行</div><div style={{fontSize:11,color:"#7b899d"}}>6月28日（土）〜 29日（日）</div></div><div className="chat-line"><span className="avatar">み</span><span>みんなで予定を相談中...</span><Heart size={14} color="#e58ba5" style={{marginLeft:"auto"}}/></div></div>
            <div className="auth-card"><h2 className="auth-title">{mode === "signup" ? "さあ、はじめよう！" : "おかえりなさい！"}</h2><p className="auth-sub">メールアドレス不要。ユーザーIDでかんたんログイン。</p><div className="tabs"><button type="button" className={mode === "signup" ? "tab active" : "tab"} onClick={() => {setMode("signup");setNotice("");}}>新規登録</button><button type="button" className={mode === "login" ? "tab active" : "tab"} onClick={() => {setMode("login");setNotice("");}}>ログイン</button></div><form onSubmit={handleAuth}><label className="field"><span>ユーザーID</span><input name="userId" placeholder="例：tomopla123" autoComplete="username" minLength={4} maxLength={24} required/></label>{mode === "signup" && <label className="field"><span>ニックネーム</span><input name="nickname" placeholder="みんなに表示する名前" maxLength={24} required/></label>}<label className="field"><span>パスワード</span><input name="password" type="password" placeholder="8文字以上" autoComplete={mode === "signup" ? "new-password" : "current-password"} minLength={8} required/></label>{mode === "signup" && <label className="field"><span>パスワード（確認）</span><input name="passwordConfirm" type="password" placeholder="もう一度入力" minLength={8} required/></label>}<button className="primary" type="submit" disabled={busy}>{busy ? "処理中..." : mode === "signup" ? "アカウントを作成" : "ログイン"} <ArrowRight size={15} style={{verticalAlign:"middle",marginLeft:5}}/></button></form>{notice && <p role="status" className="notice">{notice}</p>}<p className="auth-foot"><LockKeyhole size={11} style={{verticalAlign:"middle"}}/> パスワードはSupabase Authで安全に管理されます。</p></div>
          </div>
        </section>
      )}
      <footer style={{textAlign:"center",padding:"0 18px 28px",fontSize:11,color:"#9aa5b5"}}>© 2026 Tomopla <span style={{margin:"0 8px"}}>·</span> <span><Check size={11} style={{verticalAlign:"middle"}}/> みんなの予定を、もっと簡単に。</span></footer>
    </main>
  );
}
