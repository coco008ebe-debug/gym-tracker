import ActivityKit
import Foundation

struct WorkoutAttributes: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        var exercise: String
        var mode: String
        var start: Date
        var end: Date
        var done: Int
        var total: Int
        var accent: String
    }
    var session: String
}
