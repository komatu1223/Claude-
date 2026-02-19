# VoiceMemoMinutes

ボイスメモの音声ファイル（m4a/mp3）をアップロードすると、AIが文字起こしして議事録を自動生成するiOSアプリ。

## 機能

- **音声ファイルのインポート** — ボイスメモアプリの共有シートや、Files appからm4a/mp3/wav/aacファイルを読み込み
- **OpenAI Whisper APIで文字起こし** — 高精度の日本語音声認識（最大25MB）
- **Claude APIで議事録生成** — 要約・主要ポイント・アクションアイテムを自動抽出
- **テキストコピー・共有** — 生成した議事録をコピーしたりShareシートで共有
- **履歴管理** — 生成した議事録をアプリ内に保存・検索・削除

## 必要な環境

| 項目 | 要件 |
|------|------|
| iOS | 17.0以上 |
| Xcode | 15.0以上 |
| OpenAI APIキー | [platform.openai.com](https://platform.openai.com/api-keys) |
| Claude APIキー | [console.anthropic.com](https://console.anthropic.com/) |

## セットアップ

### 1. プロジェクトを開く

```bash
git clone <このリポジトリのURL>
cd VoiceMemoMinutes
open VoiceMemoMinutes.xcodeproj
```

### 2. Bundle Identifier を変更

`VoiceMemoMinutes.xcodeproj` を開き、ターゲット設定から Bundle Identifier を変更してください：
```
com.yourcompany.VoiceMemoMinutes
```

### 3. APIキーの設定

アプリを起動し、「設定」タブからAPIキーを入力してください：

- **OpenAI Whisper APIキー**: `sk-...` 形式
- **Claude APIキー**: `sk-ant-...` 形式

APIキーはデバイスの `UserDefaults` にのみ保存され、外部には送信されません。

### 4. ビルドと実行

実機またはシミュレーターでビルドして実行してください。

## 使い方

### 音声ファイルのインポート方法

**方法1: アプリ内からインポート**
1. ホーム画面の「音声ファイルをインポート」ボタンをタップ
2. ファイルアプリやボイスメモから音声ファイルを選択

**方法2: ボイスメモアプリから共有**
1. ボイスメモアプリで録音を長押し
2. 「共有」→「その他」→「VoiceMemoMinutes」を選択

### 処理フロー

```
音声ファイル選択
    ↓
Whisper API (文字起こし)
    ↓
Claude API (議事録生成)
    ↓
議事録表示・共有
```

## ファイル構成

```
VoiceMemoMinutes/
├── VoiceMemoMinutesApp.swift        # アプリエントリーポイント
├── ContentView.swift                 # ルートビュー（タブ管理）
├── Info.plist                        # 設定・権限
│
├── Models/
│   ├── AppState.swift               # アプリ全体の状態管理 (@MainActor)
│   └── MeetingMinutes.swift         # データモデル
│
├── Views/
│   ├── HomeView.swift               # ホーム・インポート・処理進捗
│   ├── MinutesListView.swift        # 議事録一覧・検索
│   ├── MinutesDetailView.swift      # 議事録詳細・コピー・共有
│   └── SettingsView.swift           # APIキー設定
│
└── Services/
    ├── WhisperService.swift         # OpenAI Whisper API クライアント
    └── ClaudeService.swift          # Anthropic Claude API クライアント
```

## API 仕様

### Whisper API
- エンドポイント: `https://api.openai.com/v1/audio/transcriptions`
- モデル: `whisper-1`
- 言語: `ja` (日本語固定)
- 最大ファイルサイズ: 25MB

### Claude API
- エンドポイント: `https://api.anthropic.com/v1/messages`
- モデル: `claude-opus-4-6`
- 出力: JSON形式（タイトル・要約・箇条書き・アクションアイテム）

## 注意事項

- APIキーの利用にはOpenAI・Anthropic各社の料金が発生します
- 音声ファイルはWhisper APIのサーバーに送信されます
- 文字起こし結果はClaude APIのサーバーに送信されます
- 機密情報を含む会議録音は各社のプライバシーポリシーをご確認ください

## ライセンス

MIT License
