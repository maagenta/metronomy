# Releasing

How a version of Metronomy is numbered, tagged and published on each platform. The decision and
its reasons are in [ADR-0071](adr/0071-versions-per-platform-and-a-downloads-release.md).

---

## 1. Version numbers

Each platform has its own version and raises it only when it publishes something new. Each folder
has a file named `VERSION`, with one line that says the version and whether it is out:

- **`1.0.0-dev`**: 1.0.0 is being worked on and has not been published.
- **`1.0.0`**, with no `-dev`: 1.0.0 is published, and nothing new has been started.

In the apps, the same number, without `-dev`, is also written where each tool expects it, so
Android Studio and Xcode show it as usual and no build step has to read `VERSION`. tickwave's
CMake reads `VERSION` itself: CMake reads a file with no extra step, and tickwave is a repository
of its own, where a clone of it alone would have nothing to check that two copies agree.

| Folder | `VERSION` | Also in (no `-dev`) | Build number (only rises) |
|---|---|---|---|
| `apps/android` | `1.0.0-dev` | `versionName` in `app/build.gradle.kts` | `versionCode`, same file |
| `apps/ios` | `1.0.0-dev` | `MARKETING_VERSION` in `metronomy.xcodeproj`, **eight times**: Debug and Release of the app, the widget and the two test targets | `CURRENT_PROJECT_VERSION`, same file, also eight times |
| `apps/web` | `1.0.0-dev` | `version` in `package.json` (and `package-lock.json`) | — |
| `tickwave` | `1.0.0-dev` | nowhere: `CMakeLists.txt` reads `VERSION` and drops `-dev` | — |

Xcode's General tab changes the version of the selected target only: change all eight, for
example by replacing them in `project.pbxproj`. The App Store refuses a widget whose version or
build number differs from the app's.

`scripts/check-versions.sh` checks that the copies agree (§1.1).

A version's life, on iOS:

1. iOS 1.0.0 is published: `apps/ios/VERSION` says `1.0.0`, `CHANGELOG.md` has
   `## iOS 1.0.0 — <date>`, and that commit has the tag `ios-v1.0.0`.
2. Work on a fix starts: its first commit changes `VERSION` to `1.0.1-dev`, the eight
   `MARKETING_VERSION` to `1.0.1`, and opens `## iOS 1.0.1-dev` at the top of `CHANGELOG.md`, where
   the changes are written as they are made.
3. 1.0.1 is published: `VERSION` becomes `1.0.1`, the heading `## iOS 1.0.1 — <date>`, and that
   commit has the tag `ios-v1.0.1`.

The version is `MAJOR.MINOR.PATCH`:

- **PATCH** (1.2.0 → 1.2.1): fixes only.
- **MINOR** (1.2.1 → 1.3.0): something new for the user.
- **MAJOR** (1.3.0 → 2.0.0): a change users must adapt to, such as a file or a setting that no
  longer works the old way.

The build number goes up by one for **every upload to the store**, a test upload (TestFlight,
Play internal testing) included, even when the version stays the same.

A fix for one platform raises that platform only. A fix in tickwave is released on every platform
that ships it, each with its own PATCH.

tickwave is never published alone: it ships inside the apps. Its `VERSION` loses `-dev` when the
first app that carries that version of it is published, and that commit of the tickwave
repository has the tag `v1.0.0`. If tickwave changes after that, its line becomes the next version
with `-dev`, as for an app. It has no heading in `CHANGELOG.md`: a change in it is written under
each app that carries it.

### 1.1 Checking the versions

```sh
scripts/check-versions.sh
```

For each folder it checks:

| Check | If it fails |
|---|---|
| `VERSION` has the form `1.0.0` or `1.0.0-dev` | error |
| The apps' build files say the same number, without `-dev` (on iOS, all eight) | error |
| On iOS, the eight build numbers are equal | error |
| A published version has `## <Platform> <version> — <YYYY-MM-DD>` in `CHANGELOG.md` | error |
| A `-dev` heading in `CHANGELOG.md` has the number `VERSION` says | error |
| A published version has its tag (`ios-v1.0.1`; in tickwave, `v1.0.1`) | warning only: the tag is made after the first run (§3) |

It ends with status 1 on any error. It cannot tell whether the notes are well written.

---

## 2. Tags and releases on GitHub

| Tag | Release title | Carries | Latest |
|---|---|---|---|
| `android-v1.0.0` | Android 1.0.0 | notes, `metronomy-android-1.0.0.apk` | no |
| `ios-v1.0.1` | iOS 1.0.1 | notes, App Store link (no binary) | no |
| `web-v1.0.0` | Web 1.0.0 | notes, link to the web app | no |
| `downloads` | Downloads | the table below, `metronomy-android.apk` | **always** |

The platform releases are the history. **Downloads** is what users see: it is always the release
marked Latest, so `https://github.com/maagenta/metronomy/releases/latest` always opens it, and
`https://github.com/maagenta/metronomy/releases/latest/download/metronomy-android.apk` always
downloads the current APK. The README links to these two, never to a numbered release.

Downloads' notes:

```markdown
| Platform | Version | Get it |
|---|---|---|
| Android | 1.0.0 | Google Play (link) · `metronomy-android.apk` below |
| iOS | 1.0.1 | App Store (link) |
| Web | 1.0.0 | (link to the web app) |

What changed: see each platform's release, or CHANGELOG.md.
```

---

## 3. Releasing a platform

Example: iOS 1.0.1, while Android stays at 1.0.0.

1. **Take `-dev` off the platform's version** (`1.0.1-dev` → `1.0.1`): in its `VERSION`, and in
   its build files if they still say an older number (§1). Raise its build number. Nothing else
   changes version.
2. **Finish the notes** in `CHANGELOG.md`: the heading `## iOS 1.0.1-dev` becomes
   `## iOS 1.0.1 — 2026-12-20`, and under it what changed for the user, in plain words.
3. **Run the checks**: `scripts/check-versions.sh` (§1.1), with only the warning about the missing
   tag; then the tests and the manual list of [TESTING.md §7](TESTING.md).
4. **Commit, tag and push**:

   ```sh
   git tag ios-v1.0.1
   git push origin main ios-v1.0.1
   ```

5. **Send the build to its store** (App Store Connect, Google Play Console) or publish the web.
6. **Create the platform's release, not marked Latest**:

   ```sh
   gh release create ios-v1.0.1 --title "iOS 1.0.1" --notes-file notes.md --latest=false
   ```

   For Android, add the APK: `metronomy-android-1.0.0.apk`.
7. **Update Downloads**:

   ```sh
   # move its tag to this release's commit
   git tag -f downloads ios-v1.0.1
   git push -f origin downloads

   # change this platform's row in the table, and keep it the Latest
   gh release edit downloads --notes-file downloads.md --latest

   # Android only: replace the APK, under its fixed name
   gh release upload downloads metronomy-android.apk --clobber
   ```

8. **Check** that `releases/latest` opens Downloads and shows the new version, and run
   `scripts/check-versions.sh` again: now with no warning.
9. **When work on that platform starts again**, its first commit puts the next version in
   `VERSION` with `-dev` (`1.0.1` → `1.0.2-dev`, or `1.1.0-dev` if something new for the user is
   coming), the same number without `-dev` in the build files, and opens `## iOS 1.0.2-dev` in
   `CHANGELOG.md`.

The first time, create Downloads once:

```sh
git tag downloads && git push origin downloads
gh release create downloads --title "Downloads" --notes-file downloads.md --latest
```

---

## 4. Signing and store accounts

To be written with the first release of each platform: where the Android upload key is kept, the
App Store Connect and Play Console steps, and how the web is published.
