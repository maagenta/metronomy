# ADR-0071 — Each platform has its own version, and one Downloads release on GitHub shows the latest of each

- **Status:** Accepted; not implemented (no version published yet)
- **Date:** 2026-12-15
- **Platform:** Common (Android, iOS and the web)
- **Builds on:** [ADR-0039](0039-android-ios-and-web-on-one-engine.md) (three apps on one engine)

## Context

Metronomy ships three apps, each through its own channel: Google Play (and an APK on GitHub), the
App Store and the web. A fix is often for one platform only.

If every platform shared one version number, a fix for iOS would raise Android and the web too:
each would be built, sent to its store and reviewed again, and its users would get an update that
changes nothing. If each platform has its own number, the numbers drift apart (iOS 1.2.1, Android
1.2.0), and a user looking at GitHub's releases could be confused: GitHub marks one release only as
**Latest**, and a new iOS release would push the Android APK out of sight.

The owner's main worry is not to confuse users.

## Decision

1. **Each platform has its own version**, `MAJOR.MINOR.PATCH`, raised only when that platform
   publishes something new. A fix for one platform does not raise the others.

2. **Each platform also has a build number**, which only rises: `versionCode` on Android,
   `CURRENT_PROJECT_VERSION` on iOS. It goes up by one for every upload to the store, a test
   upload included. It is not compared across platforms.

3. **Tags name the platform**: `android-v1.2.0`, `ios-v1.2.1`, `web-v0.1.0`. Each tag has a GitHub
   release titled `Android 1.2.0`, `iOS 1.2.1`, `Web 0.1.0`, with that platform's notes and
   binary only. These releases are the history, and none of them is marked Latest.

4. **One release, Downloads, is always the Latest.** Its tag is `downloads`. Its notes are a table
   with the current version of each platform and where to get it, and it carries the current APK
   under a name that never changes, `metronomy-android.apk`. Every platform release updates it, so
   `github.com/maagenta/metronomy/releases/latest` always shows the latest of every platform.

5. **iOS releases carry no binary**: an `.ipa` cannot be installed on an ordinary iPhone from
   GitHub. They carry the notes and the App Store link.

6. **A fix in tickwave is released on every platform that ships it**, each with its own PATCH.

7. **What changed for users is written in `CHANGELOG.md`**, one entry per platform release. The
   steps are in [RELEASING.md](../RELEASING.md).

## Consequences

- A fix reaches only the users who need it; the other stores are not touched.
- The README's download button points at `releases/latest` and at
  `releases/latest/download/metronomy-android.apk`, which never change.
- Downloads is edited by hand, or by a script, at every platform release. If it is forgotten, it
  shows an old version; RELEASING.md lists it as a step of every release.
- The `downloads` tag is moved to the commit of each new platform release, so the source archive
  GitHub attaches to Downloads is never older than the newest app.
- GitHub lists releases newest first: in the list, a platform release can sit above Downloads. The
  Latest mark, the repository's front page and `releases/latest` still lead to Downloads.
- "Version 1.2" alone does not say which app: a bug report names the platform and the version.
- A `.metronomy` file's `app.versionCode` (METRONOMY-FILE §2) is a build number of one platform and
  does not say which. It is for information only; readers rely on `formatVersion`.

## Alternatives considered

| Option | Rejected because |
|---|---|
| One version for every platform, all raised together | Every fix sends every app to its store and gives most users an empty update |
| Platform tags with no Downloads release | The Latest mark moves to whichever platform published last; a user looking for the APK can land on an iOS release |
| Plain tags (`v1.2.1`) | They do not say the platform, and two platforms could not both have 1.2.1 |
| Downloads pinned at the top of the list | GitHub cannot pin a release; the Latest mark is what stays |
