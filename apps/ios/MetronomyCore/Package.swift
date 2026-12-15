// swift-tools-version:5.9
// MetronomyCore: the rules of Metronomy that do not touch the platform: the model (DOMAIN.md), the
// pattern and its notation, the validation of presets and preferences, the .metronomy file, the
// library in SQLite, and what the screen shows from the position of the music. SwiftUI, AVFoundation
// and tickwave are the app's; this package builds and is tested on the host, like tickwave's own
// tests (ADR-0041, ADR-0046).
import PackageDescription

let package = Package(
    name: "MetronomyCore",
    platforms: [.iOS(.v17), .macOS(.v13)],
    products: [
        .library(name: "MetronomyCore", targets: ["MetronomyCore"]),
    ],
    targets: [
        .target(name: "MetronomyCore"),
        .testTarget(name: "MetronomyCoreTests", dependencies: ["MetronomyCore"]),
    ]
)
