import { askClaude, extractJson } from "@/lib/claude";

export async function POST(req: Request) {
  try {
    const { interests, recent } = (await req.json()) as { interests: string[]; recent?: string[] };
    const system =
      "あなたはプレゼン練習のコーチです。ユーザーの興味・仕事領域から、1分で口頭説明する練習用のお題を1つ出します。" +
      "お題は具体的で、結論を一言で言えるもの。出力はJSONのみ: {\"topic\":\"お題\",\"hint\":\"話す観点のヒント1文\"}";
    const user =
      `興味・仕事領域: ${interests.join("、") || "ビジネス全般"}\n` +
      `最近出たお題（重複させない）: ${(recent || []).join(" / ") || "なし"}`;
    const text = await askClaude(system, user, 300);
    return Response.json(extractJson<{ topic: string; hint: string }>(text));
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
