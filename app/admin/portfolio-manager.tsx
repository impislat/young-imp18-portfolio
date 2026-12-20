"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Track = {
  id: string; title: string; artist: string; genre: string; work_type: string;
  description: string; audio_key: string; cover_key: string | null;
  is_published: boolean; is_featured: boolean; sort_order: number;
};

const types = [
  ["own_music", "Собственная музыка"], ["client_mixing", "Сведение клиента"],
  ["mastering", "Мастеринг"], ["mixing_mastering", "Сведение + мастеринг"],
];

export default function PortfolioManager({ initialTracks }: { initialTracks: Track[] }) {
  const [tracks, setTracks] = useState(initialTracks);
  const [editing, setEditing] = useState<Track | null>(null);
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("Young imp18");
  const [genre, setGenre] = useState("");
  const [workType, setWorkType] = useState("client_mixing");
  const [description, setDescription] = useState("");
  const [audio, setAudio] = useState<File | null>(null);
  const [cover, setCover] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  function reset() {
    setEditing(null); setTitle(""); setArtist("Young imp18"); setGenre("");
    setWorkType("client_mixing"); setDescription(""); setAudio(null); setCover(null);
    const a = document.getElementById("audio-file") as HTMLInputElement | null;
    const c = document.getElementById("cover-file") as HTMLInputElement | null;
    if (a) a.value = ""; if (c) c.value = "";
  }

  function startEdit(track: Track) {
    setEditing(track); setTitle(track.title); setArtist(track.artist); setGenre(track.genre);
    setWorkType(track.work_type); setDescription(track.description); setAudio(null); setCover(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editing && !audio) { setNotice("Добавь MP3-файл."); return; }
    if (audio && (audio.size > 50 * 1024 * 1024 || !/^audio\//.test(audio.type))) { setNotice("Аудио: до 50 МБ, формат должен быть аудио."); return; }
    if (cover && (cover.size > 10 * 1024 * 1024 || !["image/jpeg","image/png","image/webp"].includes(cover.type))) { setNotice("Обложка: JPG, PNG или WEBP до 10 МБ."); return; }
    setBusy(true); setNotice("");
    const supabase = createClient();
    let audioKey = editing?.audio_key ?? "";
    let coverKey = editing?.cover_key ?? null;
    const uploaded: { bucket: string; key: string }[] = [];
    try {
      if (audio) {
        audioKey = `${crypto.randomUUID()}-${audio.name.replace(/[^a-zA-Z0-9._-]/g,"_")}`;
        const { error } = await supabase.storage.from("portfolio-audio").upload(audioKey, audio, { upsert: false, contentType: audio.type });
        if (error) throw error;
        uploaded.push({ bucket: "portfolio-audio", key: audioKey });
      }
      if (cover) {
        coverKey = `${crypto.randomUUID()}-${cover.name.replace(/[^a-zA-Z0-9._-]/g,"_")}`;
        const { error } = await supabase.storage.from("portfolio-covers").upload(coverKey, cover, { upsert: false, contentType: cover.type });
        if (error) throw error;
        uploaded.push({ bucket: "portfolio-covers", key: coverKey });
      }
      const payload = { title: title.trim(), artist: artist.trim(), genre: genre.trim(), work_type: workType, description: description.trim(), audio_key: audioKey, cover_key: coverKey, updated_at: new Date().toISOString() };
      const result = editing
        ? await supabase.from("portfolio_tracks").update(payload).eq("id", editing.id).select().single()
        : await supabase.from("portfolio_tracks").insert(payload).select().single();
      if (result.error) throw result.error;
      if (editing && audio && editing.audio_key) await supabase.storage.from("portfolio-audio").remove([editing.audio_key]);
      if (editing && cover && editing.cover_key) await supabase.storage.from("portfolio-covers").remove([editing.cover_key]);
      setTracks(old => editing ? old.map(t => t.id === editing.id ? result.data as Track : t) : [result.data as Track, ...old]);
      setNotice(editing ? "Изменения сохранены." : "Трек добавлен как черновик.");
      reset();
    } catch (e) {
      await Promise.all(uploaded.map(f => supabase.storage.from(f.bucket).remove([f.key])));
      setNotice(e instanceof Error ? e.message : "Не удалось сохранить работу.");
    } finally { setBusy(false); }
  }

  async function toggle(track: Track, field: "is_published" | "is_featured") {
    const supabase = createClient();
    const { data, error } = await supabase.from("portfolio_tracks").update({ [field]: !track[field], updated_at: new Date().toISOString() }).eq("id", track.id).select().single();
    if (error) setNotice(error.message);
    else setTracks(old => old.map(t => t.id === track.id ? data as Track : t));
  }

  async function remove(track: Track) {
    if (!window.confirm(`Удалить «${track.title}»? Это действие нельзя отменить.`)) return;
    const supabase = createClient();
    const { error } = await supabase.from("portfolio_tracks").delete().eq("id", track.id);
    if (error) { setNotice(error.message); return; }
    await supabase.storage.from("portfolio-audio").remove([track.audio_key]);
    if (track.cover_key) await supabase.storage.from("portfolio-covers").remove([track.cover_key]);
    setTracks(old => old.filter(t => t.id !== track.id));
    setNotice("Работа удалена.");
  }

  return <div className="manager">
    <form className="track-form" onSubmit={save}>
      <div className="form-heading"><span className="section-index">[ {editing ? "EDIT TRACK" : "NEW TRACK"} ]</span><button type="button" className="text-button" onClick={reset}>Сбросить ↗</button></div>
      <div className="field-grid">
        <label>НАЗВАНИЕ<input required maxLength={120} value={title} onChange={e=>setTitle(e.target.value)} placeholder="Название трека"/></label>
        <label>ИСПОЛНИТЕЛЬ<input required maxLength={120} value={artist} onChange={e=>setArtist(e.target.value)}/></label>
        <label>ЖАНР<input maxLength={80} value={genre} onChange={e=>setGenre(e.target.value)} placeholder="Rage, trap, pop..."/></label>
        <label>ТИП РАБОТЫ<select value={workType} onChange={e=>setWorkType(e.target.value)}>{types.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label>
      </div>
      <label>ОПИСАНИЕ<textarea maxLength={1000} rows={3} value={description} onChange={e=>setDescription(e.target.value)} placeholder="Коротко о работе и особенностях звучания."/></label>
      <div className="field-grid file-grid"><label>АУДИО / MP3, WAV, FLAC — ДО 50 МБ<input id="audio-file" type="file" accept="audio/*" onChange={e=>setAudio(e.target.files?.[0] ?? null)}/>{editing && <small>Если не выбирать новый файл, текущий останется.</small>}</label><label>ОБЛОЖКА / JPG, PNG, WEBP — ДО 10 МБ<input id="cover-file" type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setCover(e.target.files?.[0] ?? null)}/></label></div>
      <button className="admin-submit" disabled={busy}>{busy ? "СОХРАНЯЮ..." : editing ? "СОХРАНИТЬ ИЗМЕНЕНИЯ ↗" : "ДОБАВИТЬ ЧЕРНОВИК ↗"}</button>
      {notice && <p className="admin-notice" role="status">{notice}</p>}
    </form>
    <div className="track-list-head"><span className="section-index">[ LIBRARY / {tracks.length} ]</span><span className="admin-muted">Публично отображаются только опубликованные</span></div>
    {tracks.length === 0 ? <div className="admin-empty">Пока нет работ. Добавь первый трек выше.</div> : <div className="admin-track-list">{tracks.map(track=><article className="admin-track" key={track.id}>
      <div><h3>{track.title}</h3><p>{track.artist} · {track.genre || "Жанр не указан"}</p><span className="track-status">{track.is_published ? "ОПУБЛИКОВАНО" : "ЧЕРНОВИК"}{track.is_featured ? " · В ИЗБРАННОМ" : ""}</span></div>
      <div className="track-actions"><button onClick={()=>startEdit(track)}>Изменить</button><button onClick={()=>toggle(track,"is_published")}>{track.is_published ? "Снять" : "Опубликовать"}</button><button onClick={()=>toggle(track,"is_featured")}>{track.is_featured ? "Открепить" : "Закрепить"}</button><button className="danger-button" onClick={()=>remove(track)}>Удалить</button></div>
    </article>)}</div>}
  </div>;
}
