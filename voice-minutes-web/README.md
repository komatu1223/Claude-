# ボイスメモ議事録 Web App

マイクで録音するだけで、ブラウザ内蔵の **Web Speech API** がリアルタイムに文字起こしし、**Claude API** が議事録を自動生成する Next.js アプリ。
**OpenAI APIキー不要。** Anthropic APIキーだけで動作します。

![Next.js](https://img.shields.io/badge/Next.js-14-black?logo=next.js)
![Vercel](https://img.shields.io/badge/Deploy-Vercel-000?logo=vercel)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue?logo=typescript)

## 機能

| 機能 | 詳細 |
|------|------|
| **マイク録音** | ブラウザ上でワンタップ録音開始 |
| **リアルタイム文字起こし** | Web Speech API（`webkitSpeechRecognition`）で話しながら即時表示 |
| **文字起こし編集** | 停止後に誤認識を手動修正してから生成へ |
| **議事録生成** | Claude API（要約・主要ポイント・アクションアイテム抽出） |
| **コピー** | Markdown形式でクリップボードにコピー |
| **ダウンロード** | `.md` ファイルとしてダウンロード |

## ブラウザ対応

| ブラウザ | 対応状況 |
|---------|---------|
| Safari (iOS 14.5+) | ✅ `webkitSpeechRecognition` |
| Safari (macOS) | ✅ `webkitSpeechRecognition` |
| Chrome / Edge | ✅ `SpeechRecognition` |
| Firefox | ❌ 非対応 |

> **注意**: Web Speech API は HTTPS 接続が必須です。ローカル開発は `localhost` で可能です。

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

`.env.local` を編集：

```env
ANTHROPIC_API_KEY=sk-ant-...
```

OpenAI APIキーは不要です。

### 3. 開発サーバーの起動

```bash
npm run dev
```

`http://localhost:3000` にアクセス。

## Vercelへのデプロイ

```bash
vercel
```

Vercelダッシュボードの **Settings → Environment Variables** に以下を設定：

| Key | Value |
|-----|-------|
| `ANTHROPIC_API_KEY` | AnthropicのAPIキー |

## ファイル構成

```
voice-minutes-web/
├── app/
│   ├── layout.tsx                    # HTMLレイアウト・メタデータ
│   ├── page.tsx                      # メインページ（状態管理・UI制御）
│   ├── globals.css                   # グローバルスタイル (Tailwind)
│   └── api/
│       └── generate-minutes/route.ts # POST /api/generate-minutes (Claude API)
├── components/
│   ├── VoiceRecorder.tsx             # 録音UI・リアルタイム文字起こし表示
│   ├── ProcessingStatus.tsx          # Claude API処理中プログレス表示
│   └── MinutesViewer.tsx             # 議事録表示・コピー・ダウンロード
├── hooks/
│   └── useSpeechRecognition.ts       # Web Speech API カスタムフック
├── lib/
│   └── claude.ts                     # Claude APIクライアント・JSONパーサー
├── types/
│   └── index.ts                      # 共有型定義
├── vercel.json                        # Vercel関数タイムアウト設定
└── .env.local.example                # 環境変数テンプレート
```

## 処理フロー

```
[録音開始ボタン]
    ↓
Web Speech API（webkitSpeechRecognition）
    ↓ リアルタイム文字起こし（画面に表示）
[録音停止ボタン]
    ↓ 文字起こし結果を確認・編集
[議事録を生成する]
    ↓
POST /api/generate-minutes（サーバーサイド）
    ↓ Claude API呼び出し
議事録表示（要約・ポイント・アクションアイテム）
    ↓
コピー / .mdダウンロード
```

## Web Speech API の Safari 対応ポイント

Safari (iOS) の `webkitSpeechRecognition` は無音・一定時間経過で自動停止するため、
`useSpeechRecognition` フックでは `onend` イベントを検知し、録音中であれば自動的に再開します。

```typescript
rec.onend = () => {
  if (shouldRestartRef.current) {
    rec.start(); // Safari対応: 自動停止後に再起動
  }
};
```

## API仕様

### `POST /api/generate-minutes`

文字起こしテキストから Claude で議事録を生成。

- **Request**: `{ "transcription": "..." }`
- **Response**: `{ "minutes": { title, summary, bulletPoints, actionItems, transcription } }`
- **制限**: 100,000文字、タイムアウト300秒

## 技術スタック

- **フレームワーク**: Next.js 14 (App Router)
- **言語**: TypeScript
- **スタイリング**: Tailwind CSS
- **文字起こし**: Web Speech API (`webkitSpeechRecognition` / `SpeechRecognition`)
- **議事録生成**: Anthropic Claude API (`claude-opus-4-6`)
- **デプロイ**: Vercel

## APIキーの取得

- **Anthropic**: [console.anthropic.com](https://console.anthropic.com/)
