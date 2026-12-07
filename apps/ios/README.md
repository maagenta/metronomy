# iOS app

The Xcode project of the iOS app: Swift and SwiftUI, all native
([ADR-0041](../../docs/adr/0041-ios-app-swiftui-all-native.md)). For iPhone only in this version;
the iPad uses the web app ([ADR-0042](../../docs/adr/0042-tablets-use-the-web-app-native-apps-for-phones.md)).
iOS 17 or later. Built last, after Android and the web.

It reaches tickwave through the C functions in [`../shared/tickwave-c/`](../shared/tickwave-c/),
built with tickwave into an XCFramework, and plays through a RemoteIO render callback in C++.

Two targets: the app, and a widget extension that draws the Live Activity on the lock screen and
in the Dynamic Island. Its buttons are `LiveActivityIntent`s, which iOS runs in the app's
process, where the sound is
([ADR-0064](../../docs/adr/0064-play-over-music-normal-notification-live-activity.md)).

The texts are not written here: `Metronomy/Localizable.xcstrings`, in the folder of the app's
target, is generated from `../shared/strings/` and never edited by hand; it belongs
to both targets, so the Live Activity's words are the app's
([ADR-0050](../../docs/adr/0050-one-source-of-strings-for-the-three-apps.md)).

The built-in sounds are not copied here: the Xcode project adds `tickwave/sounds/` as a folder
of resources ([ADR-0046](../../docs/adr/0046-apps-folder-one-per-platform-shared-c-bridge-esbuild.md) item 5).
