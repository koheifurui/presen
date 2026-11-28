"use client";

import { useEffect, useRef, useState } from "react";
import type { Feedback } from "./api/feedback/route";

type Topic = { topic: string; hint: string; explain?: string };
type Record = {
  date: string;
  topic: string;
  transcript: string;
  seconds: number;
  charsPerMin: number;
  fillers: number;
  feedback: Feedback;
};

const LIMIT = 60;
const FILLERS = ["えーっと", "えっと", "えー", "あのー", "あの", "えーと", "まあ", "なんか", "そのー", "うーん"];

function countFillers(text: string): number {
  let rest = text;
  let count = 0;
  // 長いものから数えて、二重カウントを防ぐ
  for (const f of [...FILLERS].sort((a, b) => b.length - a.length)) {
    const parts = rest.split(f);
    count += parts.length - 1;
    rest = parts.join("／");
  }
  return count;
}

function load<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}
function save(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

export default function Home() {
  const [interests, setInterests] = useState("");
  const [topic, setTopic] = useState<Topic | null>(null);
  const [phase, setPhase] = useState<"idle" | "loadingTopic" | "ready" | "recording" | "analyzing" | "done">("idle");
  const [remain, setRemain] = useState(LIMIT);
  const [result, setResult] = useState<Record | null>(null);
  const [history, setHistory] = useState<Record[]>([]);
  const [error, setError] = useState("");

  const recorder = useRef<MediaRecorder | null>(null);
  const chunks = useRef<Blob[]>([]);
  const startedAt = useRef(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    setInterests(load("interests", ""));
    setHistory(load<Record[]>("history", []));
  }, []);

  async function newTopic() {
    setError("");
    setResult(null);
    setPhase("loadingTopic");
    save("interests", interests);
    try {
      const res = await fetch("/api/topic", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          interests: interests.split(/[、,\n]/).map((s) => s.trim()).filter(Boolean),
          recent: history.slice(0, 10).map((h) => h.topic),
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setTopic(data);
      setPhase("ready");
    } catch (e) {
      setError((e as Error).message);
      setPhase("idle");
    }
  }

  async function startRecording() {
    setError("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      chunks.current = [];
      rec.ondataavailable = (e) => e.data.size && chunks.current.push(e.data);
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const seconds = Math.max(1, Math.round((Date.now() - startedAt.current) / 1000));
        analyze(new Blob(chunks.current, { type: rec.mimeType }), seconds);
      };
      recorder.current = rec;
      startedAt.current = Date.now();
      rec.start();
      setRemain(LIMIT);
      setPhase("recording");
      timer.current = setInterval(() => {
        const left = LIMIT - Math.floor((Date.now() - startedAt.current) / 1000);
        setRemain(Math.max(0, left));
        if (left <= 0) stopRecording();
      }, 200);
    } catch {
      setError("マイクを使えませんでした。ブラウザのマイク許可を確認してください。");
    }
  }

  function stopRecording() {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    if (recorder.current && recorder.current.state !== "inactive") recorder.current.stop();
  }

  async function analyze(audio: Blob, seconds: number) {
    if (!topic) return;
    setPhase("analyzing");
    try {
      const form = new FormData();
      form.append("audio", audio, "speech.webm");
      const t = await (await fetch("/api/transcribe", { method: "POST", body: form })).json();
      if (t.error) throw new Error(t.error);
      const transcript: string = t.text || "";

      const f = await (
        await fetch("/api/feedback", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ topic: topic.topic, transcript }),
        })
      ).json();
      if (f.error) throw new Error(f.error);

      const chars = transcript.replace(/[\s、。，．,.!?！？]/g, "").length;
      const rec: Record = {
        date: new Date().toISOString(),
        topic: topic.topic,
        transcript,
        seconds,
        charsPerMin: Math.round((chars / seconds) * 60),
        fillers: countFillers(transcript),
        feedback: f,
      };
      const next = [rec, ...history].slice(0, 200);
      setHistory(next);
      save("history", next);
      setResult(rec);
      setPhase("done");
    } catch (e) {
      setError((e as Error).message);
      setPhase("ready");
    }
  }

  const total = (r: Record) =>
    r.feedback.scores.clarity + r.feedback.scores.logic + r.feedback.scores.understandability;

  return (
    <main>
      <h1>1分プレゼン筋トレ</h1>
      <p className="sub">毎日1分、言葉にする力を鍛える</p>

      <section className="card">
        <h2>あなたの興味・仕事領域</h2>
        <textarea
          rows={2}
          placeholder="例：広告、生成AI、マーケティング、組織づくり"
          value={interests}
          onChange={(e) => setInterests(e.target.value)}
        />
      </section>

      <section className="card">
        <h2>今日のお題</h2>
        {topic ? (
          <>
            <p className="topic">{topic.topic}</p>
                        <div style={{ display: "grid", gap: 8, margin: "8px 0" }}>{topic.hint.split(" ／ ").map((s) => { const [k, ...v] = s.split("："); return (<div key={k} style={{ background: "#f6f5f2", borderRadius: 10, padding: "10px 12px" }}><div style={{ fontSize: 12, color: "#888" }}>{k}</div><div style={{ fontSize: 15, fontWeight: 600 }}>{v.join("：")}</div></div>); })}</div>
            {topic.explain && (<details><summary>解説を見る</summary><p className="hint">{topic.explain}</p></details>)}
          </>
        ) : (
          <p className="hint">ボタンを押すとお題が出ます。</p>
        )}

        {phase === "recording" && <div className="timer">{remain}</div>}

        <div className="row" style={{ marginTop: 12 }}>
          {phase === "recording" ? (
            <button onClick={stopRecording}>話し終えた（停止）</button>
          ) : (
            <>
              <button className="secondary" onClick={newTopic} disabled={phase === "loadingTopic" || phase === "analyzing"}>
                {phase === "loadingTopic" ? "考え中…" : topic ? "別のお題" : "今日のお題を出す"}
              </button>
              {topic && (
                <button onClick={startRecording} disabled={phase === "analyzing" || phase === "loadingTopic"}>
                  {phase === "analyzing" ? "分析中…" : "1分間話す"}
                </button>
              )}
            </>
          )}
        </div>
        {error && <p className="error">{error}</p>}
      </section>

      {result && (
        <section className="card">
          <h2>フィードバック</h2>
          <div className="stats">
            <div className="stat"><b>{total(result)}</b><span>/30 点</span></div>
            <div className="stat"><b>{result.charsPerMin}</b><span>文字/分（目安300）</span></div>
            <div className="stat"><b>{result.fillers}</b><span>フィラー回数</span></div>
          </div>
          <div className="prep">
            {([
              ["結論", result.feedback.prep.point],
              ["理由", result.feedback.prep.reason],
              ["具体例", result.feedback.prep.example],
              ["結論（再）", result.feedback.prep.pointAgain],
            ] as const).map(([k, v]) => (
              <span key={k} className={`pill ${v ? "ok" : "ng"}`}>{v ? "✓" : "×"} {k}</span>
            ))}
          </div>
          <p className="label">結論の明確さ / 論理構成 / 分かりやすさ</p>
          <p>
            {result.feedback.scores.clarity} / {result.feedback.scores.logic} / {result.feedback.scores.understandability}
          </p>
          <p className="label">良かった点</p>
          <p>{result.feedback.good}</p>
          <p className="label">次に意識すること</p>
          <p>{result.feedback.improve}</p>
          <p className="label">PREP法での言い直し例</p>
          <p>{result.feedback.betterVersion}</p>
          <p className="label">あなたの話（文字起こし）</p>
          <p className="transcript">{result.transcript}</p>
        </section>
      )}

      {history.length > 0 && (
        <section className="card history">
          <h2>履歴（{history.length}回）</h2>
          <ul>
            {history.slice(0, 30).map((h) => (
              <li key={h.date}>
                {new Date(h.date).toLocaleDateString("ja-JP")}　<b>{total(h)}点</b>　{h.topic}
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
