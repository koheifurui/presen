import { askClaude, extractJson } from "@/lib/claude";

type Out = {
  topic: string;
  point: string;
  reason: string;
  example: string;
  summary: string;
  explain: string; 
  };
  export async function POST(req: Request) {
  try {
    const { interests, recent } = (await req.json()) as { interests: string[]; recent?: string[] };
    const system = [
      "あなたはプレゼン練習のコーチです。ユーザーの興味・仕事領域から、学びながら1分で人に説明する練習用のお題を1つ出します。",
      "ユーザーは事前知識がなくてもよい。話の材料となるPREP法の4要素を、キーワードや短いフレーズ（各30字以内）で渡し、それを見ながら自分の言葉で話を組み立てられるようにする。",
      "あわせて、お題の中心となる概念を初めて聞く人向けに200字程度でやさしく解説する。",
      "ルール:",
      "- 架空の会社・商品・状況は使わない。実在するテーマや概念にする",
      "- 内容は正確に。学びになる具体的な事実や例を入れる",
      '出力はJSONのみ: {"topic":"お題","point":"結論のキーワード","reason":"理由のキーワード","example":"具体例のキーワード","summary":"まとめのキーワード","explain":"200字程度の解説"}',
    ].join("\n");
    const user = [
      `興味・仕事領域: ${interests.join("、") || "ビジネス全般"}`,
      `最近出たお題（重複させない）: ${(recent || []).join(" / ") || "なし"}`,
    ].join("\n");
    const text = await askClaude(system, user, 2000);
    const o = extractJson<Out>(text);
    const hint = `結論：${o.point} ／ 理由：${o.reason} ／ 具体例：${o.example} ／ まとめ：${o.summary}`;
    return Response.json({ topic: o.topic, hint, explain: o.explain });
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 }); 一番下が「}」2行で終わっているか確認してくださいね。できたら2つ目に進みます。
}
}
