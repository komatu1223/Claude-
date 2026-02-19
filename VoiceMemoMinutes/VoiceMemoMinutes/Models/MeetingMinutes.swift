import Foundation

struct MeetingMinutes: Identifiable, Codable {
    let id: UUID
    var title: String
    var date: Date
    var audioFileName: String
    var transcription: String
    var summary: String
    var bulletPoints: [String]
    var actionItems: [ActionItem]
    var rawMinutesText: String

    init(
        id: UUID = UUID(),
        title: String = "",
        date: Date = Date(),
        audioFileName: String = "",
        transcription: String = "",
        summary: String = "",
        bulletPoints: [String] = [],
        actionItems: [ActionItem] = [],
        rawMinutesText: String = ""
    ) {
        self.id = id
        self.title = title
        self.date = date
        self.audioFileName = audioFileName
        self.transcription = transcription
        self.summary = summary
        self.bulletPoints = bulletPoints
        self.actionItems = actionItems
        self.rawMinutesText = rawMinutesText
    }

    var formattedText: String {
        var text = ""
        text += "# \(title)\n"
        text += "日時: \(DateFormatter.displayFormatter.string(from: date))\n\n"

        text += "## 要約\n\(summary)\n\n"

        if !bulletPoints.isEmpty {
            text += "## 主要ポイント\n"
            for point in bulletPoints {
                text += "- \(point)\n"
            }
            text += "\n"
        }

        if !actionItems.isEmpty {
            text += "## アクションアイテム\n"
            for item in actionItems {
                let dueStr = item.dueDate.map { " (期限: \(DateFormatter.displayFormatter.string(from: $0)))" } ?? ""
                let assigneeStr = item.assignee.map { " [\($0)]" } ?? ""
                text += "- [ ] \(item.task)\(assigneeStr)\(dueStr)\n"
            }
            text += "\n"
        }

        text += "## 文字起こし\n\(transcription)\n"
        return text
    }
}

struct ActionItem: Identifiable, Codable {
    let id: UUID
    var task: String
    var assignee: String?
    var dueDate: Date?
    var isCompleted: Bool

    init(
        id: UUID = UUID(),
        task: String,
        assignee: String? = nil,
        dueDate: Date? = nil,
        isCompleted: Bool = false
    ) {
        self.id = id
        self.task = task
        self.assignee = assignee
        self.dueDate = dueDate
        self.isCompleted = isCompleted
    }
}

extension DateFormatter {
    static let displayFormatter: DateFormatter = {
        let formatter = DateFormatter()
        formatter.locale = Locale(identifier: "ja_JP")
        formatter.dateStyle = .medium
        formatter.timeStyle = .short
        return formatter
    }()
}
