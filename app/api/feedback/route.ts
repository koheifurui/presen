import { askClaude, extractJson } from "@/lib/claude";

export type Feedback = {
  prep: { point: boolean; reason: boolean; example: boolean; pointAgain: boolean };
  scores: { clarity: number; logic: number; understandability: number };
  good: string;
  improve: string;
  betterVersion: string;
};

export async function POST(req: Request) {
  try {
    const { topic, transcript } = (await req.json()) as { topic: string; transcript: string };
    const system =
      "あなたはビジネスプレゼンのコーチです。1分間の口頭説明の文字起こしを、PREP法（結論→理由→具体例→結論）を基準に評価します。" +
      "厳しすぎず、毎日続けたくなる口調で、具体的に。出力はJSONのみ:\n" +
      '{"prep":{"point":true/false,"reason":true/false,"example":true/false,"pointAgain":true/false},' +
      '"scores":{"clarity":0-10,"logic":0-10,"understandability":0-10},' +
      '"good":"良かった点1つ","improve":"改善点1つ","betterVersion":"同じ内容をPREP法で言い直した例（200字程度）"}\n' +
      "clarity=結論の明確さ、logic=論理構成、understandability=分かりやすさ。";
    const user = `お題: ${topic}\n\n文字起こし:\n${transcript}`;
    const text = await askClaude(system, user, 1200);
    return Response.json(extractJson<Feedback>(text));
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 500 });
  }
}
