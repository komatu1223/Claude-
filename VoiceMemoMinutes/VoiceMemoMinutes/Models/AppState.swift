import SwiftUI
import Combine

enum ProcessingStep: String, CaseIterable {
    case idle = "待機中"
    case importing = "ファイル読み込み中"
    case transcribing = "文字起こし中"
    case generating = "議事録生成中"
    case completed = "完了"
    case failed = "エラー"
}

@MainActor
class AppState: ObservableObject {
    @Published var minutes: [MeetingMinutes] = []
    @Published var currentMinutes: MeetingMinutes?
    @Published var processingStep: ProcessingStep = .idle
    @Published var processingProgress: Double = 0.0
    @Published var errorMessage: String?
    @Published var showError: Bool = false
    @Published var selectedAudioURL: URL?
    @Published var whisperAPIKey: String = ""
    @Published var claudeAPIKey: String = ""

    private let whisperService: WhisperService
    private let claudeService: ClaudeService
    private let storageKey = "savedMinutes"
    private let whisperKeyStorageKey = "whisperAPIKey"
    private let claudeKeyStorageKey = "claudeAPIKey"

    init() {
        self.whisperService = WhisperService()
        self.claudeService = ClaudeService()
        loadAPIKeys()
        loadSavedMinutes()
    }

    // MARK: - API Key Management

    func loadAPIKeys() {
        whisperAPIKey = UserDefaults.standard.string(forKey: whisperKeyStorageKey) ?? ""
        claudeAPIKey = UserDefaults.standard.string(forKey: claudeKeyStorageKey) ?? ""
    }

    func saveAPIKeys() {
        UserDefaults.standard.set(whisperAPIKey, forKey: whisperKeyStorageKey)
        UserDefaults.standard.set(claudeAPIKey, forKey: claudeKeyStorageKey)
    }

    // MARK: - Audio Processing

    func processAudioFile(url: URL) async {
        guard !whisperAPIKey.isEmpty else {
            showErrorMessage("OpenAI APIキーが設定されていません。設定画面から入力してください。")
            return
        }
        guard !claudeAPIKey.isEmpty else {
            showErrorMessage("Claude APIキーが設定されていません。設定画面から入力してください。")
            return
        }

        selectedAudioURL = url
        processingStep = .importing
        processingProgress = 0.1
        errorMessage = nil

        var newMinutes = MeetingMinutes(
            title: url.deletingPathExtension().lastPathComponent,
            audioFileName: url.lastPathComponent
        )

        // Step 1: Transcribe
        processingStep = .transcribing
        processingProgress = 0.3

        let transcriptionResult = await whisperService.transcribe(
            audioURL: url,
            apiKey: whisperAPIKey
        )

        switch transcriptionResult {
        case .success(let transcription):
            newMinutes.transcription = transcription
            processingProgress = 0.6

        case .failure(let error):
            processingStep = .failed
            showErrorMessage("文字起こしに失敗しました: \(error.localizedDescription)")
            return
        }

        // Step 2: Generate minutes
        processingStep = .generating
        processingProgress = 0.8

        let minutesResult = await claudeService.generateMinutes(
            transcription: newMinutes.transcription,
            apiKey: claudeAPIKey
        )

        switch minutesResult {
        case .success(let parsedMinutes):
            newMinutes.summary = parsedMinutes.summary
            newMinutes.bulletPoints = parsedMinutes.bulletPoints
            newMinutes.actionItems = parsedMinutes.actionItems
            newMinutes.rawMinutesText = parsedMinutes.rawText
            if newMinutes.title.isEmpty {
                newMinutes.title = parsedMinutes.title
            }

        case .failure(let error):
            processingStep = .failed
            showErrorMessage("議事録生成に失敗しました: \(error.localizedDescription)")
            return
        }

        processingProgress = 1.0
        processingStep = .completed
        currentMinutes = newMinutes
        minutes.insert(newMinutes, at: 0)
        saveMinutes()
    }

    func deleteMinutes(_ minutes: MeetingMinutes) {
        self.minutes.removeAll { $0.id == minutes.id }
        saveMinutes()
    }

    func resetProcessing() {
        processingStep = .idle
        processingProgress = 0.0
        selectedAudioURL = nil
        currentMinutes = nil
        errorMessage = nil
    }

    // MARK: - Persistence

    private func saveMinutes() {
        if let encoded = try? JSONEncoder().encode(minutes) {
            UserDefaults.standard.set(encoded, forKey: storageKey)
        }
    }

    private func loadSavedMinutes() {
        if let data = UserDefaults.standard.data(forKey: storageKey),
           let decoded = try? JSONDecoder().decode([MeetingMinutes].self, from: data) {
            minutes = decoded
        }
    }

    // MARK: - Error Handling

    private func showErrorMessage(_ message: String) {
        errorMessage = message
        showError = true
    }
}
