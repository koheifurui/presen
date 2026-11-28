import { askClaude, extractJson } from "@/lib/claude";

export async function POST(req: Request) {
  try {
    const { interests, recent } = (await req.json()) as { interests: string[]; recent?: string[] };
    const system = [
      "あなたはプレゼン練習のコーチです。ユーザーの興味・仕事領域に関わる、実在するテーマや概念について、1分で口頭説明する練習用のお題を1つ出します。",
      "ルール:",
      "- 架空の会社・商品・状況を想定させない。ユーザー自身の知識と考えで話せるものにする",
      "- 形式は「〇〇とは何かを説明してください」「〇〇を現代の生き方や仕事に生かす利点を教えてください」「〇〇についてあなたの考えを述べてください」など",
      "- 結論を一言で言える具体的な問いにする",
      '出力はJSONのみ: {"topic":"お題","hint":"話す観点のヒント1文"}',
    ].join("\n");
    const user = [
      `興味・仕事領域: ${interests.join("、") || "ビジネス全般"}`,
      `最近出たお題（重複させない）: ${(recent || []).join(" / ") || "なし"}`,
    ].join("\n");
    const text = await askClaude(system, user, 300);
    return Response.json(extractJson<{ topic: string; hint: string }>(text));
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
    }
  }
