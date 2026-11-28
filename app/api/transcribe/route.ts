export async function POST(req: Request) {
  try {
    const key = process.env.OPENAI_API_KEY;
    if (!key) throw new Error("OPENAI_API_KEY が設定されていません");
    const form = await req.formData();
    const audio = form.get("audio");
    if (!(audio instanceof Blob)) throw new Error("音声がありません");

    const body = new FormData();
    body.append("file", audio, "speech.webm");
    body.append("model", process.env.TRANSCRIBE_MODEL || "whisper-1");
    body.append("language", "ja");
    // フィラーを消さずに残してもらうためのヒント
    body.append("prompt", "えー、あのー、えっと、まあ、なんか、といった言いよどみもそのまま書き起こしてください。");

    const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}` },
      body,
    });
    if (!res.ok) throw new Error(`文字起こしエラー: ${res.status} ${await res.text()}`);
    const data = await res.json();
    return Response.json({ text: data.text as string });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
