import Foundation

struct WhisperResponse: Codable {
    let text: String
}

class WhisperService {
    private let endpoint = "https://api.openai.com/v1/audio/transcriptions"
    private let maxFileSizeBytes = 25 * 1024 * 1024 // 25MB (Whisper API limit)

    func transcribe(audioURL: URL, apiKey: String) async -> Result<String, Error> {
        // Check file access
        let accessing = audioURL.startAccessingSecurityScopedResource()
        defer {
            if accessing { audioURL.stopAccessingSecurityScopedResource() }
        }

        // Check file size
        do {
            let attributes = try FileManager.default.attributesOfItem(atPath: audioURL.path)
            let fileSize = attributes[.size] as? Int ?? 0
            if fileSize > maxFileSizeBytes {
                return .failure(WhisperError.fileTooLarge)
            }
        } catch {
            return .failure(error)
        }

        // Read audio data
        let audioData: Data
        do {
            audioData = try Data(contentsOf: audioURL)
        } catch {
            return .failure(error)
        }

        // Build multipart request
        let boundary = UUID().uuidString
        var request = URLRequest(url: URL(string: endpoint)!)
        request.httpMethod = "POST"
        request.setValue("Bearer \(apiKey)", forHTTPHeaderField: "Authorization")
        request.setValue("multipart/form-data; boundary=\(boundary)", forHTTPHeaderField: "Content-Type")
        request.timeoutInterval = 120

        let mimeType = audioURL.pathExtension.lowercased() == "mp3" ? "audio/mpeg" : "audio/m4a"
        request.httpBody = buildMultipartBody(
            audioData: audioData,
            fileName: audioURL.lastPathComponent,
            mimeType: mimeType,
            boundary: boundary
        )

        do {
            let (data, response) = try await URLSession.shared.data(for: request)

            guard let httpResponse = response as? HTTPURLResponse else {
                return .failure(WhisperError.invalidResponse)
            }

            if httpResponse.statusCode == 401 {
                return .failure(WhisperError.unauthorized)
            }

            if !(200...299).contains(httpResponse.statusCode) {
                let errorBody = String(data: data, encoding: .utf8) ?? "Unknown error"
                return .failure(WhisperError.apiError(httpResponse.statusCode, errorBody))
            }

            let whisperResponse = try JSONDecoder().decode(WhisperResponse.self, from: data)
            return .success(whisperResponse.text)

        } catch let error as WhisperError {
            return .failure(error)
        } catch {
            return .failure(error)
        }
    }

    private func buildMultipartBody(
        audioData: Data,
        fileName: String,
        mimeType: String,
        boundary: String
    ) -> Data {
        var body = Data()
        let crlf = "\r\n"

        // Audio file field
        body.append("--\(boundary)\(crlf)".data(using: .utf8)!)
        body.append("Content-Disposition: form-data; name=\"file\"; filename=\"\(fileName)\"\(crlf)".data(using: .utf8)!)
        body.append("Content-Type: \(mimeType)\(crlf)\(crlf)".data(using: .utf8)!)
        body.append(audioData)
        body.append(crlf.data(using: .utf8)!)

        // Model field
        body.append("--\(boundary)\(crlf)".data(using: .utf8)!)
        body.append("Content-Disposition: form-data; name=\"model\"\(crlf)\(crlf)".data(using: .utf8)!)
        body.append("whisper-1\(crlf)".data(using: .utf8)!)

        // Language field (Japanese)
        body.append("--\(boundary)\(crlf)".data(using: .utf8)!)
        body.append("Content-Disposition: form-data; name=\"language\"\(crlf)\(crlf)".data(using: .utf8)!)
        body.append("ja\(crlf)".data(using: .utf8)!)

        // Response format
        body.append("--\(boundary)\(crlf)".data(using: .utf8)!)
        body.append("Content-Disposition: form-data; name=\"response_format\"\(crlf)\(crlf)".data(using: .utf8)!)
        body.append("json\(crlf)".data(using: .utf8)!)

        // Closing boundary
        body.append("--\(boundary)--\(crlf)".data(using: .utf8)!)

        return body
    }
}

enum WhisperError: LocalizedError {
    case fileTooLarge
    case invalidResponse
    case unauthorized
    case apiError(Int, String)

    var errorDescription: String? {
        switch self {
        case .fileTooLarge:
            return "ファイルサイズが25MBを超えています。より短い音声ファイルを使用してください。"
        case .invalidResponse:
            return "サーバーからの応答が無効です。"
        case .unauthorized:
            return "APIキーが無効です。設定を確認してください。"
        case .apiError(let code, let body):
            return "APIエラー (\(code)): \(body)"
        }
    }
}
