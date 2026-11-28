# 1分プレゼン筋トレ（最小版）

お題が出る → 1分話す → 文字起こし → PREP法でAIが採点、の最小Webアプリです。
履歴はブラウザ内に保存されます（ログイン・DBなし）。

## 必要なもの
- OpenAI の APIキー（文字起こし用） https://platform.openai.com/api-keys
- Anthropic の APIキー（お題とフィードバック用） https://console.anthropic.com/

## いちばん簡単な公開方法（Vercel）
1. このフォルダを GitHub にアップロード（新しいリポジトリを作って、ファイルをドラッグ＆ドロップでOK）
2. https://vercel.com に GitHub でログインし「Add New → Project」でそのリポジトリを選ぶ
3. 「Environment Variables」に `OPENAI_API_KEY` と `ANTHROPIC_API_KEY` を入れて Deploy
4. 出てきたURLをスマホで開けば使えます（マイクの許可を求められたら「許可」）

## パソコンで試す場合
```
cp .env.example .env.local   # 中にAPIキーを書く
npm install
npm run dev                  # http://localhost:3000
```

## 中身
- `app/page.tsx` 画面（お題・録音・結果・履歴）
- `app/api/topic` お題を作る（Claude）
- `app/api/transcribe` 文字起こし（OpenAI）
- `app/api/feedback` PREP法での採点（Claude）
- 話す速さ（文字/分）とフィラー回数は画面側で計算
