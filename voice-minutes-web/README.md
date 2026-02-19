# ボイスメモ議事録 Web App

音声ファイルをアップロードするだけで、OpenAI Whisper + Claude APIが文字起こし・議事録を自動生成するNext.jsアプリ。

![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=next.js)
![Vercel](https://img.shields.io/badge/Deploy-Vercel-000?logo=vercel)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)

## 機能

| 機能 | 詳細 |
|------|------|
| **音声アップロード** | ドラッグ＆ドロップ または クリックで選択 |
| **対応フォーマット** | m4a / mp3 / wav / aac / ogg / webm |
| **文字起こし** | OpenAI Whisper API（日本語対応・最大25MB） |
| **議事録生成** | Claude API（要約・主要ポイント・アクションアイテム） |
| **コピー** | Markdown形式でクリップボードにコピー |
| **ダウンロード** | `.md` ファイルとしてダウンロード |

## セットアップ

### 1. リポジトリのクローン

```bash
git clone <リポジトリURL>
cd voice-minutes-web
npm install
```

### 2. 環境変数の設定

```bash
cp .env.local.example .env.local
```

`.env.local` を編集してAPIキーを設定：

```env
OPENAI_API_KEY=sk-...         # OpenAI (Whisper)
ANTHROPIC_API_KEY=sk-ant-...  # Anthropic (Claude)
```

### 3. 開発サーバーの起動

```bash
npm run dev
```

`http://localhost:3000` にアクセス。

## Vercelへのデプロイ

### ワンクリックデプロイ

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new)

### 手動デプロイ手順

```bash
npm install -g vercel
vercel
```

デプロイ後、Vercelダッシュボードの **Settings → Environment Variables** から以下を設定：

| Key | Value |
|-----|-------|
| `OPENAI_API_KEY` | OpenAIのAPIキー |
| `ANTHROPIC_API_KEY` | AnthropicのAPIキー |

## ファイル構成

```
voice-minutes-web/
├── app/
│   ├── layout.tsx                    # HTMLレイアウト・メタデータ
│   ├── page.tsx                      # メインページ（状態管理・UI制御）
│   ├── globals.css                   # グローバルスタイル (Tailwind)
│   └── api/
│       ├── transcribe/route.ts       # POST /api/transcribe (Whisper API)
│       └── generate-minutes/route.ts # POST /api/generate-minutes (Claude API)
├── components/
│   ├── AudioUploader.tsx             # ドラッグ&ドロップ音声アップローダー
│   ├── ProcessingStatus.tsx          # 処理ステップ・プログレスバー
│   └── MinutesViewer.tsx             # 議事録表示・コピー・ダウンロード
├── lib/
│   ├── whisper.ts                    # Whisper APIクライアント
│   └── claude.ts                    # Claude APIクライアント・JSONパーサー
├── types/
│   └── index.ts                     # 共有型定義
├── vercel.json                       # Vercel関数タイムアウト設定
└── .env.local.example               # 環境変数テンプレート
```

## API仕様

### `POST /api/transcribe`

音声ファイルを受け取りWhisperで文字起こし。

- **Request**: `multipart/form-data`、フィールド名 `audio`
- **Response**: `{ "transcription": "..." }`
- **制限**: 25MB、タイムアウト300秒

### `POST /api/generate-minutes`

文字起こしテキストからClaudeで議事録を生成。

- **Request**: `{ "transcription": "..." }`
- **Response**: `{ "minutes": { title, summary, bulletPoints, actionItems, transcription } }`
- **制限**: 100,000文字、タイムアウト300秒

## 技術スタック

- **フレームワーク**: Next.js 14 (App Router)
- **言語**: TypeScript
- **スタイリング**: Tailwind CSS
- **文字起こし**: OpenAI Whisper API (`whisper-1`)
- **議事録生成**: Anthropic Claude API (`claude-opus-4-6`)
- **デプロイ**: Vercel

## APIキーの取得

- **OpenAI**: [platform.openai.com/api-keys](https://platform.openai.com/api-keys)
- **Anthropic**: [console.anthropic.com](https://console.anthropic.com/)

## 注意事項

- 音声ファイルはOpenAIのサーバーに送信されます
- 文字起こし結果はAnthropicのサーバーに送信されます
- APIキーはサーバーサイド（`.env.local`）で管理され、ブラウザには公開されません
- 機密性の高い会議録音は各社のプライバシーポリシーをご確認ください
