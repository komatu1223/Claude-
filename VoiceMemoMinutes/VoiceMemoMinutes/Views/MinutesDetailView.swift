import SwiftUI

struct MinutesDetailView: View {
    let minutes: MeetingMinutes
    @State private var showCopiedAlert = false
    @State private var selectedTab = 0

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 20) {
                // Header
                VStack(alignment: .leading, spacing: 6) {
                    Text(minutes.title)
                        .font(.title2)
                        .fontWeight(.bold)

                    HStack {
                        Image(systemName: "calendar")
                            .font(.caption)
                            .foregroundStyle(.secondary)
                        Text(DateFormatter.displayFormatter.string(from: minutes.date))
                            .font(.caption)
                            .foregroundStyle(.secondary)

                        Spacer()

                        Image(systemName: "waveform")
                            .font(.caption)
                            .foregroundStyle(.secondary)
                        Text(minutes.audioFileName)
                            .font(.caption)
                            .foregroundStyle(.secondary)
                            .lineLimit(1)
                            .truncationMode(.middle)
                            .frame(maxWidth: 150)
                    }
                }
                .padding(.horizontal)

                Divider()

                // Tab selector
                Picker("表示", selection: $selectedTab) {
                    Text("議事録").tag(0)
                    Text("文字起こし").tag(1)
                }
                .pickerStyle(.segmented)
                .padding(.horizontal)

                if selectedTab == 0 {
                    MinutesContentView(minutes: minutes)
                } else {
                    TranscriptionContentView(transcription: minutes.transcription)
                }
            }
            .padding(.top, 16)
            .padding(.bottom, 32)
        }
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItemGroup(placement: .navigationBarTrailing) {
                // Copy button
                Button {
                    UIPasteboard.general.string = minutes.formattedText
                    showCopiedAlert = true
                } label: {
                    Image(systemName: "doc.on.doc")
                }

                // Share button
                ShareLink(
                    item: minutes.formattedText,
                    subject: Text(minutes.title),
                    message: Text("議事録を共有します")
                ) {
                    Image(systemName: "square.and.arrow.up")
                }
            }
        }
        .overlay {
            if showCopiedAlert {
                CopiedToast()
                    .onAppear {
                        DispatchQueue.main.asyncAfter(deadline: .now() + 2) {
                            withAnimation { showCopiedAlert = false }
                        }
                    }
            }
        }
    }
}

// MARK: - Minutes Content

struct MinutesContentView: View {
    let minutes: MeetingMinutes

    var body: some View {
        VStack(alignment: .leading, spacing: 20) {
            // Summary
            SectionCard(title: "要約", icon: "text.quote") {
                Text(minutes.summary)
                    .font(.body)
                    .lineSpacing(6)
            }

            // Bullet points
            if !minutes.bulletPoints.isEmpty {
                SectionCard(title: "主要ポイント", icon: "list.bullet.circle.fill") {
                    VStack(alignment: .leading, spacing: 10) {
                        ForEach(Array(minutes.bulletPoints.enumerated()), id: \.offset) { index, point in
                            HStack(alignment: .top, spacing: 10) {
                                Text("\(index + 1)")
                                    .font(.caption)
                                    .fontWeight(.bold)
                                    .foregroundColor(.white)
                                    .frame(width: 20, height: 20)
                                    .background(Color.blue)
                                    .clipShape(Circle())

                                Text(point)
                                    .font(.subheadline)
                                    .lineSpacing(4)
                                    .fixedSize(horizontal: false, vertical: true)
                            }
                        }
                    }
                }
            }

            // Action items
            if !minutes.actionItems.isEmpty {
                SectionCard(title: "アクションアイテム", icon: "checkmark.square.fill") {
                    VStack(alignment: .leading, spacing: 12) {
                        ForEach(minutes.actionItems) { item in
                            ActionItemRow(item: item)
                        }
                    }
                }
            }
        }
        .padding(.horizontal)
    }
}

struct ActionItemRow: View {
    let item: ActionItem

    var body: some View {
        HStack(alignment: .top, spacing: 10) {
            Image(systemName: item.isCompleted ? "checkmark.square.fill" : "square")
                .font(.system(size: 18))
                .foregroundColor(item.isCompleted ? .green : .secondary)
                .frame(width: 24)

            VStack(alignment: .leading, spacing: 4) {
                Text(item.task)
                    .font(.subheadline)
                    .lineSpacing(3)
                    .fixedSize(horizontal: false, vertical: true)

                HStack(spacing: 12) {
                    if let assignee = item.assignee {
                        HStack(spacing: 3) {
                            Image(systemName: "person")
                                .font(.caption2)
                            Text(assignee)
                                .font(.caption)
                        }
                        .foregroundStyle(.blue)
                    }

                    if let due = item.dueDate {
                        HStack(spacing: 3) {
                            Image(systemName: "calendar")
                                .font(.caption2)
                            Text(DateFormatter.displayFormatter.string(from: due))
                                .font(.caption)
                        }
                        .foregroundStyle(.orange)
                    }
                }
            }
        }
        .padding(.vertical, 4)
    }
}

// MARK: - Transcription Content

struct TranscriptionContentView: View {
    let transcription: String
    @State private var showCopied = false

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Text("文字起こし全文")
                    .font(.headline)
                Spacer()
                Button {
                    UIPasteboard.general.string = transcription
                    showCopied = true
                    DispatchQueue.main.asyncAfter(deadline: .now() + 2) {
                        showCopied = false
                    }
                } label: {
                    Label(showCopied ? "コピー済み" : "コピー", systemImage: showCopied ? "checkmark" : "doc.on.doc")
                        .font(.caption)
                        .foregroundColor(showCopied ? .green : .blue)
                }
            }
            .padding(.horizontal)

            Text(transcription)
                .font(.body)
                .lineSpacing(8)
                .padding()
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(Color(.systemGray6))
                .clipShape(RoundedRectangle(cornerRadius: 12))
                .padding(.horizontal)
        }
    }
}

// MARK: - Shared Components

struct SectionCard<Content: View>: View {
    let title: String
    let icon: String
    @ViewBuilder let content: Content

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack(spacing: 8) {
                Image(systemName: icon)
                    .foregroundStyle(.blue)
                Text(title)
                    .font(.headline)
            }

            content
        }
        .padding()
        .background(Color(.systemBackground))
        .clipShape(RoundedRectangle(cornerRadius: 14))
        .shadow(color: .black.opacity(0.05), radius: 8, x: 0, y: 2)
    }
}

struct MinutesCard: View {
    let minutes: MeetingMinutes

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack {
                VStack(alignment: .leading, spacing: 4) {
                    Text(minutes.title)
                        .font(.headline)
                        .lineLimit(1)
                    Text(DateFormatter.displayFormatter.string(from: minutes.date))
                        .font(.caption)
                        .foregroundStyle(.secondary)
                }
                Spacer()
                Image(systemName: "doc.text.fill")
                    .foregroundStyle(.blue)
            }

            Text(minutes.summary)
                .font(.subheadline)
                .foregroundStyle(.secondary)
                .lineLimit(3)
                .lineSpacing(4)

            if !minutes.bulletPoints.isEmpty {
                VStack(alignment: .leading, spacing: 6) {
                    ForEach(minutes.bulletPoints.prefix(3), id: \.self) { point in
                        HStack(alignment: .top, spacing: 6) {
                            Image(systemName: "circle.fill")
                                .font(.system(size: 5))
                                .foregroundStyle(.blue)
                                .padding(.top, 5)
                            Text(point)
                                .font(.caption)
                                .foregroundStyle(.secondary)
                                .lineLimit(2)
                        }
                    }
                }
            }

            if !minutes.actionItems.isEmpty {
                HStack(spacing: 4) {
                    Image(systemName: "checkmark.square")
                        .font(.caption)
                        .foregroundStyle(.orange)
                    Text("\(minutes.actionItems.count)件のアクションアイテム")
                        .font(.caption)
                        .foregroundStyle(.orange)
                }
            }
        }
        .padding()
        .background(Color(.systemBackground))
        .clipShape(RoundedRectangle(cornerRadius: 14))
        .shadow(color: .black.opacity(0.06), radius: 10, x: 0, y: 3)
    }
}

struct CopiedToast: View {
    var body: some View {
        VStack {
            Spacer()
            HStack(spacing: 8) {
                Image(systemName: "checkmark.circle.fill")
                    .foregroundColor(.green)
                Text("クリップボードにコピーしました")
                    .font(.subheadline)
                    .fontWeight(.medium)
            }
            .padding(.horizontal, 20)
            .padding(.vertical, 12)
            .background(.regularMaterial)
            .clipShape(Capsule())
            .shadow(radius: 8)
            .padding(.bottom, 40)
        }
        .transition(.move(edge: .bottom).combined(with: .opacity))
    }
}
