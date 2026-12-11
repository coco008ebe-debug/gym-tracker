import SwiftUI
import WidgetKit
import ActivityKit

@main struct GymLive: Widget {
    func clock(_ s: WorkoutAttributes.ContentState) -> some View {
        Group {
            if s.mode == "rest" && s.end > s.start {
                Text(timerInterval: s.start...s.end, countsDown: true)
            } else if s.mode == "series" {
                Text(s.start, style: .timer)
            } else { Text("00:00") }
        }.monospacedDigit()
    }
    func tint(_ s: WorkoutAttributes.ContentState) -> Color {
        let v = UInt64(s.accent.trimmingCharacters(in: CharacterSet(charactersIn: "#")), radix: 16) ?? 0xff8736
        return Color(red: Double((v >> 16) & 255)/255, green: Double((v >> 8) & 255)/255, blue: Double(v & 255)/255)
    }
    func label(_ s: WorkoutAttributes.ContentState) -> String {
        s.mode == "rest" ? "Récupération" : s.mode == "series" ? "Série en cours" : "Prêt"
    }
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: WorkoutAttributes.self) { c in
            VStack(alignment: .leading, spacing: 10) {
                HStack { Image(systemName: "dumbbell.fill"); Text(label(c.state)); Spacer(); clock(c.state).font(.title2.bold()) }
                    .foregroundStyle(tint(c.state))
                Text(c.state.exercise).font(.headline)
                ProgressView(value: Double(c.state.done), total: Double(max(1,c.state.total))).tint(tint(c.state))
                Text("\(c.state.done)/\(c.state.total) séries").font(.caption)
            }.padding().activityBackgroundTint(.black).activitySystemActionForegroundColor(.white)
        } dynamicIsland: { c in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) { Image(systemName: "dumbbell.fill").foregroundStyle(tint(c.state)) }
                DynamicIslandExpandedRegion(.trailing) { clock(c.state).font(.title2.bold()).foregroundStyle(tint(c.state)) }
                DynamicIslandExpandedRegion(.bottom) {
                    VStack(alignment: .leading) {
                        Text(label(c.state)).font(.caption)
                        Text(c.state.exercise).font(.headline).lineLimit(1)
                        ProgressView(value: Double(c.state.done), total: Double(max(1,c.state.total))).tint(tint(c.state))
                    }
                }
            } compactLeading: {
                Image(systemName: c.state.mode == "rest" ? "timer" : "dumbbell.fill").foregroundStyle(tint(c.state))
            } compactTrailing: {
                clock(c.state).font(.caption.bold()).foregroundStyle(tint(c.state)).frame(maxWidth: 65)
            } minimal: {
                Image(systemName: "dumbbell.fill").foregroundStyle(tint(c.state))
            }.keylineTint(tint(c.state))
        }
    }
}
