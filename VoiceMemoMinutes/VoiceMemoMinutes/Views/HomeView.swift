import SwiftUI
import UniformTypeIdentifiers

struct HomeView: View {
    @EnvironmentObject var appState: AppState
    @State private var showFilePicker = false
    @State private var showMinutesDetail = false

    var body: some View {
        NavigationStack {
            VStack(spacing: 0) {
                if appState.processingStep == .idle {
                    IdleView(showFilePicker: $showFilePicker)
                } else if appState.processingStep == .completed {
                    if let minutes = appState.currentMinutes {
                        CompletedView(minutes: minutes) {
                            appState.resetProcessing()
                        }
                    }
                } else if appState.processingStep == .failed {
                    FailedView {
                        appState.resetProcessing()
                    }
                } else {
                    ProcessingView()
                }
            }
            .navigationTitle("ボイスメモ議事録")
            .navigationBarTitleDisplayMode(.large)
            .fileImporter(
                isPresented: $showFilePicker,
                allowedContentTypes: [
                    UTType.audio,
                    UTType(filenameExtension: "m4a") ?? .audio,
                    UTType(filenameExtension: "mp3") ?? .audio,
                    UTType(filenameExtension: "wav") ?? .audio,
                    UTType(filenameExtension: "aac") ?? .audio,
                ],
                allowsMultipleSelection: false
            ) { result in
                handleFileImport(result: result)
            }
        }
    }

    private func handleFileImport(result: Result<[URL], Error>) {
        switch result {
        case .success(let urls):
            guard let url = urls.first else { return }
            Task {
                await appState.processAudioFile(url: url)
            }
        case .failure(let error):
            appState.showError = true
            appState.errorMessage = "ファイルの読み込みに失敗しました: \(error.localizedDescription)"
        }
    }
}

// MARK: - Idle View

struct IdleView: View {
    @Binding var showFilePicker: Bool

    var body: some View {
        VStack(spacing: 32) {
            Spacer()

            // Hero icon
            ZStack {
                Circle()
                    .fill(
                        LinearGradient(
                            colors: [Color.blue.opacity(0.15), Color.purple.opacity(0.15)],
                            startPoint: .topLeading,
                            endPoint: .bottomTrailing
                        )
                    )
                    .frame(width: 160, height: 160)

                Image(systemName: "waveform.circle.fill")
                    .font(.system(size: 72))
                    .foregroundStyle(
                        LinearGradient(
                            colors: [.blue, .purple],
                            startPoint: .topLeading,
                            endPoint: .bottomTrailing
                        )
                    )
            }

            // Title & Description
            VStack(spacing: 12) {
                Text("音声から議事録を自動生成")
                    .font(.title2)
                    .fontWeight(.bold)
                    .multilineTextAlignment(.center)

                Text("ボイスメモやm4a/mp3ファイルをインポートすると、\nWhisper AIで文字起こしし、Claudeが\n議事録として整形します。")
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
                    .multilineTextAlignment(.center)
                    .lineSpacing(4)
            }
            .padding(.horizontal, 32)

            // Import Button
            Button {
                showFilePicker = true
            } label: {
                HStack(spacing: 10) {
                    Image(systemName: "square.and.arrow.up")
                        .font(.system(size: 18, weight: .semibold))
                    Text("音声ファイルをインポート")
                        .font(.system(size: 17, weight: .semibold))
                }
                .foregroundColor(.white)
                .frame(maxWidth: .infinity)
                .padding(.vertical, 16)
                .background(
                    LinearGradient(
                        colors: [.blue, .purple],
                        startPoint: .leading,
                        endPoint: .trailing
                    )
                )
                .clipShape(RoundedRectangle(cornerRadius: 14))
            }
            .padding(.horizontal, 32)

            // Feature chips
            HStack(spacing: 12) {
                FeatureChip(icon: "checkmark.circle", text: "m4a/mp3対応")
                FeatureChip(icon: "globe", text: "日本語対応")
                FeatureChip(icon: "lock.shield", text: "安全な通信")
            }

            Spacer()
        }
        .padding()
    }
}

struct FeatureChip: View {
    let icon: String
    let text: String

    var body: some View {
        HStack(spacing: 4) {
            Image(systemName: icon)
                .font(.caption)
                .foregroundStyle(.blue)
            Text(text)
                .font(.caption)
                .foregroundStyle(.secondary)
        }
        .padding(.horizontal, 10)
        .padding(.vertical, 6)
        .background(Color(.systemGray6))
        .clipShape(Capsule())
    }
}

// MARK: - Processing View

struct ProcessingView: View {
    @EnvironmentObject var appState: AppState
    @State private var animating = false

    var body: some View {
        VStack(spacing: 40) {
            Spacer()

            // Animated icon
            ZStack {
                Circle()
                    .stroke(
                        LinearGradient(
                            colors: [.blue.opacity(0.3), .purple.opacity(0.3)],
                            startPoint: .topLeading,
                            endPoint: .bottomTrailing
                        ),
                        lineWidth: 4
                    )
                    .frame(width: 120, height: 120)
                    .scaleEffect(animating ? 1.1 : 0.95)

                Image(systemName: stepIcon)
                    .font(.system(size: 48))
                    .foregroundStyle(
                        LinearGradient(
                            colors: [.blue, .purple],
                            startPoint: .topLeading,
                            endPoint: .bottomTrailing
                        )
                    )
                    .rotationEffect(.degrees(animating ? 5 : -5))
            }
            .animation(.easeInOut(duration: 1.2).repeatForever(autoreverses: true), value: animating)
            .onAppear { animating = true }

            VStack(spacing: 8) {
                Text(appState.processingStep.rawValue)
                    .font(.title3)
                    .fontWeight(.semibold)

                if let fileName = appState.selectedAudioURL?.lastPathComponent {
                    Text(fileName)
                        .font(.caption)
                        .foregroundStyle(.secondary)
                        .lineLimit(1)
                        .truncationMode(.middle)
                }
            }

            // Progress bar
            VStack(spacing: 8) {
                ProgressView(value: appState.processingProgress)
                    .progressViewStyle(.linear)
                    .tint(
                        LinearGradient(
                            colors: [.blue, .purple],
                            startPoint: .leading,
                            endPoint: .trailing
                        ) as! Color
                    )
                    .scaleEffect(x: 1, y: 2, anchor: .center)
                    .clipShape(Capsule())
                    .padding(.horizontal, 40)

                Text("\(Int(appState.processingProgress * 100))%")
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }

            // Steps indicator
            ProcessingStepsView(currentStep: appState.processingStep)

            Spacer()
        }
        .padding()
    }

    var stepIcon: String {
        switch appState.processingStep {
        case .importing: return "arrow.down.circle"
        case .transcribing: return "waveform"
        case .generating: return "doc.text"
        default: return "clock"
        }
    }
}

struct ProcessingStepsView: View {
    let currentStep: ProcessingStep

    let steps: [(ProcessingStep, String, String)] = [
        (.importing, "ファイル読み込み", "arrow.down.circle.fill"),
        (.transcribing, "文字起こし", "waveform.circle.fill"),
        (.generating, "議事録生成", "doc.text.fill"),
    ]

    var body: some View {
        HStack(spacing: 0) {
            ForEach(Array(steps.enumerated()), id: \.offset) { index, step in
                let (stepType, label, icon) = step
                let isCompleted = isStepCompleted(stepType)
                let isCurrent = currentStep == stepType

                HStack(spacing: 0) {
                    VStack(spacing: 6) {
                        ZStack {
                            Circle()
                                .fill(isCompleted || isCurrent ? Color.blue : Color(.systemGray5))
                                .frame(width: 36, height: 36)
                            Image(systemName: icon)
                                .font(.system(size: 16))
                                .foregroundColor(isCompleted || isCurrent ? .white : .secondary)
                        }
                        Text(label)
                            .font(.caption2)
                            .foregroundStyle(isCurrent ? .primary : .secondary)
                            .multilineTextAlignment(.center)
                    }
                    .frame(width: 80)

                    if index < steps.count - 1 {
                        Rectangle()
                            .fill(isCompleted ? Color.blue : Color(.systemGray4))
                            .frame(height: 2)
                    }
                }
            }
        }
        .padding(.horizontal, 20)
    }

    func isStepCompleted(_ step: ProcessingStep) -> Bool {
        let order: [ProcessingStep] = [.importing, .transcribing, .generating, .completed]
        guard let currentIndex = order.firstIndex(of: currentStep),
              let stepIndex = order.firstIndex(of: step) else { return false }
        return stepIndex < currentIndex
    }
}

// MARK: - Completed View

struct CompletedView: View {
    let minutes: MeetingMinutes
    let onNew: () -> Void

    var body: some View {
        ScrollView {
            VStack(spacing: 20) {
                // Success banner
                HStack {
                    Image(systemName: "checkmark.circle.fill")
                        .font(.system(size: 24))
                        .foregroundColor(.green)
                    VStack(alignment: .leading, spacing: 2) {
                        Text("議事録の生成が完了しました")
                            .font(.subheadline)
                            .fontWeight(.semibold)
                        Text(minutes.audioFileName)
                            .font(.caption)
                            .foregroundStyle(.secondary)
                    }
                    Spacer()
                }
                .padding()
                .background(Color.green.opacity(0.1))
                .clipShape(RoundedRectangle(cornerRadius: 12))
                .padding(.horizontal)

                // Minutes preview card
                MinutesCard(minutes: minutes)
                    .padding(.horizontal)

                // Action buttons
                VStack(spacing: 12) {
                    NavigationLink {
                        MinutesDetailView(minutes: minutes)
                    } label: {
                        HStack {
                            Image(systemName: "doc.text.magnifyingglass")
                            Text("議事録の詳細を見る")
                        }
                        .font(.system(size: 16, weight: .semibold))
                        .foregroundColor(.white)
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 14)
                        .background(Color.blue)
                        .clipShape(RoundedRectangle(cornerRadius: 12))
                    }

                    ShareLink(
                        item: minutes.formattedText,
                        subject: Text(minutes.title),
                        message: Text("議事録を共有します")
                    ) {
                        HStack {
                            Image(systemName: "square.and.arrow.up")
                            Text("議事録を共有")
                        }
                        .font(.system(size: 16, weight: .semibold))
                        .foregroundColor(.blue)
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 14)
                        .background(Color.blue.opacity(0.1))
                        .clipShape(RoundedRectangle(cornerRadius: 12))
                    }

                    Button {
                        onNew()
                    } label: {
                        HStack {
                            Image(systemName: "plus.circle")
                            Text("新しい音声を処理")
                        }
                        .font(.system(size: 16, weight: .medium))
                        .foregroundStyle(.secondary)
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 14)
                        .background(Color(.systemGray6))
                        .clipShape(RoundedRectangle(cornerRadius: 12))
                    }
                }
                .padding(.horizontal)
                .padding(.bottom, 24)
            }
            .padding(.top, 16)
        }
    }
}

// MARK: - Failed View

struct FailedView: View {
    let onRetry: () -> Void

    var body: some View {
        VStack(spacing: 24) {
            Spacer()

            Image(systemName: "exclamationmark.triangle.fill")
                .font(.system(size: 64))
                .foregroundColor(.orange)

            Text("処理に失敗しました")
                .font(.title3)
                .fontWeight(.semibold)

            Text("APIキーを確認するか、\n別のファイルをお試しください。")
                .font(.subheadline)
                .foregroundStyle(.secondary)
                .multilineTextAlignment(.center)

            Button {
                onRetry()
            } label: {
                HStack {
                    Image(systemName: "arrow.clockwise")
                    Text("最初に戻る")
                }
                .font(.system(size: 16, weight: .semibold))
                .foregroundColor(.white)
                .frame(maxWidth: .infinity)
                .padding(.vertical, 14)
                .background(Color.blue)
                .clipShape(RoundedRectangle(cornerRadius: 12))
            }
            .padding(.horizontal, 40)

            Spacer()
        }
    }
}
