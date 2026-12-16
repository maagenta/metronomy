# Releasing

How a version of Metronomy is numbered, tagged and published on each platform. The decision and
its reasons are in [ADR-0071](adr/0071-versions-per-platform-and-a-downloads-release.md).

---

## 1. Version numbers

Each platform has its own version and raises it only when it publishes something new.

| | Version users see | Build number (only rises) |
|---|---|---|
| Android | `versionName` in `apps/android/app/build.gradle.kts` | `versionCode`, same file |
| iOS | `MARKETING_VERSION` in `apps/ios/metronomy.xcodeproj` | `CURRENT_PROJECT_VERSION`, same file |
| Web | `version` in `apps/web/package.json` | — |

The version is `MAJOR.MINOR.PATCH`:

- **PATCH** (1.2.0 → 1.2.1): fixes only.
- **MINOR** (1.2.1 → 1.3.0): something new for the user.
- **MAJOR** (1.3.0 → 2.0.0): a change users must adapt to, such as a file or a setting that no
  longer works the old way.

The build number goes up by one for **every upload to the store**, a test upload (TestFlight,
Play internal testing) included, even when the version stays the same.

A fix for one platform raises that platform only. A fix in tickwave is released on every platform
that ships it, each with its own PATCH.

---

## 2. Tags and releases on GitHub

| Tag | Release title | Carries | Latest |
|---|---|---|---|
| `android-v1.2.0` | Android 1.2.0 | notes, `metronomy-android-1.2.0.apk` | no |
| `ios-v1.2.1` | iOS 1.2.1 | notes, App Store link (no binary) | no |
| `web-v0.1.0` | Web 0.1.0 | notes, link to the web app | no |
| `downloads` | Downloads | the table below, `metronomy-android.apk` | **always** |

The platform releases are the history. **Downloads** is what users see: it is always the release
marked Latest, so `https://github.com/maagenta/metronomy/releases/latest` always opens it, and
`https://github.com/maagenta/metronomy/releases/latest/download/metronomy-android.apk` always
downloads the current APK. The README links to these two, never to a numbered release.

Downloads' notes:

```markdown
| Platform | Version | Get it |
|---|---|---|
| Android | 1.2.0 | Google Play (link) · `metronomy-android.apk` below |
| iOS | 1.2.1 | App Store (link) |
| Web | 0.1.0 | (link to the web app) |

What changed: see each platform's release, or CHANGELOG.md.
```

---

## 3. Releasing a platform

Example: iOS 1.2.1, while Android stays at 1.2.0.

1. **Raise the version and the build number** of that platform only (§1).
2. **Run the checks**: the tests and the manual list of [TESTING.md §7](TESTING.md).
3. **Write the notes** in `CHANGELOG.md`, under a heading `## iOS 1.2.1 — 2026-12-15`: what changed
   for the user, in plain words.
4. **Commit, tag and push**:

   ```sh
   git tag ios-v1.2.1
   git push origin main ios-v1.2.1
   ```

5. **Send the build to its store** (App Store Connect, Google Play Console) or publish the web.
6. **Create the platform's release, not marked Latest**:

   ```sh
   gh release create ios-v1.2.1 --title "iOS 1.2.1" --notes-file notes.md --latest=false
   ```

   For Android, add the APK: `metronomy-android-1.2.0.apk`.
7. **Update Downloads**:

   ```sh
   # move its tag to this release's commit
   git tag -f downloads ios-v1.2.1
   git push -f origin downloads

   # change this platform's row in the table, and keep it the Latest
   gh release edit downloads --notes-file downloads.md --latest

   # Android only: replace the APK, under its fixed name
   gh release upload downloads metronomy-android.apk --clobber
   ```

8. **Check** that `releases/latest` opens Downloads and shows the new version.

The first time, create Downloads once:

```sh
git tag downloads && git push origin downloads
gh release create downloads --title "Downloads" --notes-file downloads.md --latest
```

---

## 4. Signing and store accounts

To be written with the first release of each platform: where the Android upload key is kept, the
App Store Connect and Play Console steps, and how the web is published.
