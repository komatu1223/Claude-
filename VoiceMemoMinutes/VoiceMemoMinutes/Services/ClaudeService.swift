import Foundation

struct ParsedMinutes {
    let title: String
    let summary: String
    let bulletPoints: [String]
    let actionItems: [ActionItem]
    let rawText: String
}

// MARK: - Claude API Models

struct ClaudeRequest: Codable {
    let model: String
    let maxTokens: Int
    let messages: [ClaudeMessage]

    enum CodingKeys: String, CodingKey {
        case model
        case maxTokens = "max_tokens"
        case messages
    }
}

struct ClaudeMessage: Codable {
    let role: String
    let content: String
}

struct ClaudeResponse: Codable {
    let content: [ClaudeContent]
}

struct ClaudeContent: Codable {
    let type: String
    let text: String?
}

class ClaudeService {
    private let endpoint = "https://api.anthropic.com/v1/messages"
    private let model = "claude-opus-4-6"

    func generateMinutes(transcription: String, apiKey: String) async -> Result<ParsedMinutes, Error> {
        let prompt = buildPrompt(transcription: transcription)

        var request = URLRequest(url: URL(string: endpoint)!)
        request.httpMethod = "POST"
        request.setValue("application/json", forHTTPHeaderField: "Content-Type")
        request.setValue(apiKey, forHTTPHeaderField: "x-api-key")
        request.setValue("2023-06-01", forHTTPHeaderField: "anthropic-version")
        request.timeoutInterval = 120

        let claudeRequest = ClaudeRequest(
            model: model,
            maxTokens: 4096,
            messages: [ClaudeMessage(role: "user", content: prompt)]
        )

        do {
            request.httpBody = try JSONEncoder().encode(claudeRequest)
        } catch {
            return .failure(error)
        }

        do {
            let (data, response) = try await URLSession.shared.data(for: request)

            guard let httpResponse = response as? HTTPURLResponse else {
                return .failure(ClaudeError.invalidResponse)
            }

            if httpResponse.statusCode == 401 {
                return .failure(ClaudeError.unauthorized)
            }

            if !(200...299).contains(httpResponse.statusCode) {
                let errorBody = String(data: data, encoding: .utf8) ?? "Unknown error"
                return .failure(ClaudeError.apiError(httpResponse.statusCode, errorBody))
            }

            let claudeResponse = try JSONDecoder().decode(ClaudeResponse.self, from: data)
            guard let text = claudeResponse.content.first?.text else {
                return .failure(ClaudeError.emptyResponse)
            }

            let parsed = parseMinutesText(text)
            return .success(parsed)

        } catch let error as ClaudeError {
            return .failure(error)
        } catch {
            return .failure(error)
        }
    }

    // MARK: - Prompt

    private func buildPrompt(transcription: String) -> String {
        return """
        以下の会議の文字起こしを分析し、議事録を作成してください。

        文字起こし：
        \(transcription)

        以下のJSON形式で出力してください：

        ```json
        {
          "title": "会議タイトル（内容から推測）",
          "summary": "会議全体の要約（3〜5文）",
          "bullet_points": [
            "主要な議論ポイント1",
            "主要な議論ポイント2",
            "主要な議論ポイント3"
          ],
          "action_items": [
            {
              "task": "タスクの説明",
              "assignee": "担当者名（不明な場合はnull）",
              "due_date": "期限（YYYY-MM-DD形式、不明な場合はnull）"
            }
          ]
        }
        ```

        注意事項：
        - 日本語で出力すること
        - bullet_pointsは重要なポイントを3〜7個抽出すること
        - action_itemsは明確なタスクや宿題のみ抽出すること（なければ空配列）
        - JSONのみを出力し、他のテキストは含めないこと
        """
    }

    // MARK: - Parsing

    private func parseMinutesText(_ text: String) -> ParsedMinutes {
        // Extract JSON from code blocks or raw text
        let jsonText = extractJSON(from: text)

        struct MinutesJSON: Codable {
            let title: String
            let summary: String
            let bulletPoints: [String]
            let actionItems: [ActionItemJSON]

            enum CodingKeys: String, CodingKey {
                case title, summary
                case bulletPoints = "bullet_points"
                case actionItems = "action_items"
            }
        }

        struct ActionItemJSON: Codable {
            let task: String
            let assignee: String?
            let dueDate: String?

            enum CodingKeys: String, CodingKey {
                case task, assignee
                case dueDate = "due_date"
            }
        }

        guard let data = jsonText.data(using: .utf8),
              let parsed = try? JSONDecoder().decode(MinutesJSON.self, from: data) else {
            // Fallback: return raw text as summary
            return ParsedMinutes(
                title: "議事録",
                summary: text,
                bulletPoints: [],
                actionItems: [],
                rawText: text
            )
        }

        let dateFormatter = DateFormatter()
        dateFormatter.dateFormat = "yyyy-MM-dd"

        let actionItems = parsed.actionItems.map { item in
            ActionItem(
                task: item.task,
                assignee: item.assignee,
                dueDate: item.dueDate.flatMap { dateFormatter.date(from: $0) }
            )
        }

        return ParsedMinutes(
            title: parsed.title,
            summary: parsed.summary,
            bulletPoints: parsed.bulletPoints,
            actionItems: actionItems,
            rawText: text
        )
    }

    private func extractJSON(from text: String) -> String {
        // Try to extract from ```json ... ``` blocks
        if let range = text.range(of: "```json"),
           let endRange = text.range(of: "```", range: range.upperBound..<text.endIndex) {
            return String(text[range.upperBound..<endRange.lowerBound]).trimmingCharacters(in: .whitespacesAndNewlines)
        }

        // Try to extract from ``` ... ``` blocks
        if let range = text.range(of: "```"),
           let endRange = text.range(of: "```", range: range.upperBound..<text.endIndex) {
            return String(text[range.upperBound..<endRange.lowerBound]).trimmingCharacters(in: .whitespacesAndNewlines)
        }

        // Try to find raw JSON object
        if let start = text.firstIndex(of: "{"),
           let end = text.lastIndex(of: "}") {
            return String(text[start...end])
        }

        return text.trimmingCharacters(in: .whitespacesAndNewlines)
    }
}

enum ClaudeError: LocalizedError {
    case invalidResponse
    case unauthorized
    case emptyResponse
    case apiError(Int, String)

    var errorDescription: String? {
        switch self {
        case .invalidResponse:
            return "サーバーからの応答が無効です。"
        case .unauthorized:
            return "Claude APIキーが無効です。設定を確認してください。"
        case .emptyResponse:
            return "APIからの応答が空でした。"
        case .apiError(let code, let body):
            return "APIエラー (\(code)): \(body)"
        }
    }
}
