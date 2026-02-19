import SwiftUI

struct SettingsView: View {
    @EnvironmentObject var appState: AppState
    @State private var whisperKey: String = ""
    @State private var claudeKey: String = ""
    @State private var showWhisperKey = false
    @State private var showClaudeKey = false
    @State private var showSavedAlert = false

    var body: some View {
        NavigationStack {
            List {
                // API Keys Section
                Section {
                    // Whisper API Key
                    VStack(alignment: .leading, spacing: 8) {
                        HStack {
                            Image(systemName: "waveform.circle.fill")
                                .foregroundStyle(.green)
                            Text("OpenAI Whisper APIキー")
                                .font(.subheadline)
                                .fontWeight(.medium)
                        }

                        HStack {
                            Group {
                                if showWhisperKey {
                                    TextField("sk-...", text: $whisperKey)
                                        .textInputAutocapitalization(.never)
                                        .autocorrectionDisabled()
                                } else {
                                    SecureField("sk-...", text: $whisperKey)
                                }
                            }
                            .font(.system(.body, design: .monospaced))

                            Button {
                                showWhisperKey.toggle()
                            } label: {
                                Image(systemName: showWhisperKey ? "eye.slash" : "eye")
                                    .foregroundStyle(.secondary)
                            }
                        }
                        .padding(10)
                        .background(Color(.systemGray6))
                        .clipShape(RoundedRectangle(cornerRadius: 8))

                        if !whisperKey.isEmpty && !whisperKey.hasPrefix("sk-") {
                            Label("OpenAI APIキーは通常 'sk-' から始まります", systemImage: "exclamationmark.triangle")
                                .font(.caption)
                                .foregroundStyle(.orange)
                        }
                    }
                    .padding(.vertical, 4)

                    // Claude API Key
                    VStack(alignment: .leading, spacing: 8) {
                        HStack {
                            Image(systemName: "brain.head.profile")
                                .foregroundStyle(.purple)
                            Text("Claude APIキー")
                                .font(.subheadline)
                                .fontWeight(.medium)
                        }

                        HStack {
                            Group {
                                if showClaudeKey {
                                    TextField("sk-ant-...", text: $claudeKey)
                                        .textInputAutocapitalization(.never)
                                        .autocorrectionDisabled()
                                } else {
                                    SecureField("sk-ant-...", text: $claudeKey)
                                }
                            }
                            .font(.system(.body, design: .monospaced))

                            Button {
                                showClaudeKey.toggle()
                            } label: {
                                Image(systemName: showClaudeKey ? "eye.slash" : "eye")
                                    .foregroundStyle(.secondary)
                            }
                        }
                        .padding(10)
                        .background(Color(.systemGray6))
                        .clipShape(RoundedRectangle(cornerRadius: 8))

                        if !claudeKey.isEmpty && !claudeKey.hasPrefix("sk-ant-") {
                            Label("Claude APIキーは通常 'sk-ant-' から始まります", systemImage: "exclamationmark.triangle")
                                .font(.caption)
                                .foregroundStyle(.orange)
                        }
                    }
                    .padding(.vertical, 4)

                    // Save button
                    Button {
                        appState.whisperAPIKey = whisperKey
                        appState.claudeAPIKey = claudeKey
                        appState.saveAPIKeys()
                        showSavedAlert = true
                    } label: {
                        HStack {
                            Spacer()
                            Label("APIキーを保存", systemImage: "checkmark.circle.fill")
                                .fontWeight(.semibold)
                                .foregroundColor(.white)
                            Spacer()
                        }
                        .padding(.vertical, 10)
                        .background(Color.blue)
                        .clipShape(RoundedRectangle(cornerRadius: 10))
                    }
                    .disabled(whisperKey.isEmpty && claudeKey.isEmpty)
                } header: {
                    Label("APIキー設定", systemImage: "key.fill")
                } footer: {
                    Text("APIキーはこのデバイスにのみ保存され、外部に送信されることはありません。")
                }

                // How to get API keys
                Section {
                    Link(destination: URL(string: "https://platform.openai.com/api-keys")!) {
                        HStack {
                            Image(systemName: "arrow.up.right.square")
                                .foregroundStyle(.green)
                            Text("OpenAI APIキーを取得")
                        }
                    }

                    Link(destination: URL(string: "https://console.anthropic.com/")!) {
                        HStack {
                            Image(systemName: "arrow.up.right.square")
                                .foregroundStyle(.purple)
                            Text("Claude APIキーを取得")
                        }
                    }
                } header: {
                    Label("APIキーの取得", systemImage: "link")
                }

                // App Info
                Section {
                    HStack {
                        Text("対応フォーマット")
                        Spacer()
                        Text("m4a, mp3, wav, aac")
                            .foregroundStyle(.secondary)
                            .font(.subheadline)
                    }

                    HStack {
                        Text("最大ファイルサイズ")
                        Spacer()
                        Text("25MB (Whisper制限)")
                            .foregroundStyle(.secondary)
                            .font(.subheadline)
                    }

                    HStack {
                        Text("文字起こしエンジン")
                        Spacer()
                        Text("OpenAI Whisper")
                            .foregroundStyle(.secondary)
                            .font(.subheadline)
                    }

                    HStack {
                        Text("議事録生成エンジン")
                        Spacer()
                        Text("Claude claude-opus-4-6")
                            .foregroundStyle(.secondary)
                            .font(.subheadline)
                    }
                } header: {
                    Label("アプリ情報", systemImage: "info.circle")
                }

                // Data management
                Section {
                    Button(role: .destructive) {
                        appState.minutes.removeAll()
                    } label: {
                        HStack {
                            Image(systemName: "trash")
                            Text("すべての議事録を削除")
                        }
                    }
                    .disabled(appState.minutes.isEmpty)
                } header: {
                    Label("データ管理", systemImage: "internaldrive")
                }
            }
            .navigationTitle("設定")
            .onAppear {
                whisperKey = appState.whisperAPIKey
                claudeKey = appState.claudeAPIKey
            }
            .alert("保存しました", isPresented: $showSavedAlert) {
                Button("OK") {}
            } message: {
                Text("APIキーが保存されました。")
            }
        }
    }
}
