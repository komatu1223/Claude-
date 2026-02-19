import SwiftUI

struct MinutesListView: View {
    @EnvironmentObject var appState: AppState
    @State private var searchText = ""

    var filteredMinutes: [MeetingMinutes] {
        if searchText.isEmpty {
            return appState.minutes
        }
        return appState.minutes.filter {
            $0.title.localizedCaseInsensitiveContains(searchText) ||
            $0.summary.localizedCaseInsensitiveContains(searchText)
        }
    }

    var body: some View {
        NavigationStack {
            Group {
                if appState.minutes.isEmpty {
                    EmptyMinutesView()
                } else {
                    List {
                        ForEach(filteredMinutes) { minutes in
                            NavigationLink {
                                MinutesDetailView(minutes: minutes)
                            } label: {
                                MinutesRowView(minutes: minutes)
                            }
                        }
                        .onDelete { indexSet in
                            for index in indexSet {
                                appState.deleteMinutes(filteredMinutes[index])
                            }
                        }
                    }
                    .searchable(text: $searchText, prompt: "議事録を検索")
                    .listStyle(.plain)
                }
            }
            .navigationTitle("議事録一覧")
        }
    }
}

struct MinutesRowView: View {
    let minutes: MeetingMinutes

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            HStack {
                Text(minutes.title)
                    .font(.headline)
                    .lineLimit(1)
                Spacer()
                Text(DateFormatter.displayFormatter.string(from: minutes.date))
                    .font(.caption)
                    .foregroundStyle(.secondary)
            }

            Text(minutes.summary)
                .font(.subheadline)
                .foregroundStyle(.secondary)
                .lineLimit(2)

            if !minutes.actionItems.isEmpty {
                HStack(spacing: 4) {
                    Image(systemName: "checkmark.square")
                        .font(.caption)
                        .foregroundStyle(.blue)
                    Text("\(minutes.actionItems.count)件のアクションアイテム")
                        .font(.caption)
                        .foregroundStyle(.blue)
                }
            }
        }
        .padding(.vertical, 4)
    }
}

struct EmptyMinutesView: View {
    var body: some View {
        VStack(spacing: 20) {
            Image(systemName: "doc.text.magnifyingglass")
                .font(.system(size: 56))
                .foregroundStyle(.tertiary)

            Text("議事録がありません")
                .font(.title3)
                .fontWeight(.semibold)
                .foregroundStyle(.secondary)

            Text("ホーム画面から音声ファイルをインポートして、\n議事録を生成しましょう。")
                .font(.subheadline)
                .foregroundStyle(.tertiary)
                .multilineTextAlignment(.center)
        }
        .padding()
    }
}
