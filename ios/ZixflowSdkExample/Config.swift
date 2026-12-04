import Foundation
import ZixflowMessagingInApp

/// Replace YOUR_API_KEY with a key from Zixflow → Settings → Developers → API Keys.
/// Do not commit real keys.
enum Config {
    static let apiKey = "YOUR_API_KEY"
    static let enableOptionalModules = true

    /// Which in-app service the In-app & Inbox demo talks to: `.development` (inapp-message.zixflow.in; needs an
    /// API key from a dev workspace), `.production` (inapp-message.zixflow.com) or `.local`
    /// (http://localhost:8080 with the dev renderer). Needs an SDK build that has this option.
    static let inAppEnvironment: GistEnvironment = .development
}
