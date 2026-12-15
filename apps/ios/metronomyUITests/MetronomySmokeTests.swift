//
//  MetronomySmokeTests.swift
//  metronomyUITests
//
//  Walks the app on a phone: the introduction, the four tabs, playing and stopping, and the MIDI
//  screen with its Learn. The screenshots stay in the result bundle.
//

import XCTest

final class MetronomySmokeTests: XCTestCase {
    private var app: XCUIApplication!

    override func setUpWithError() throws {
        continueAfterFailure = false
        app = XCUIApplication()
        app.launch()
    }

    /// A screenshot that stays in the result bundle.
    private func shot(_ name: String) {
        let attachment = XCTAttachment(screenshot: app.screenshot())
        attachment.name = name
        attachment.lifetime = .keepAlways
        add(attachment)
    }

    /// One of the tabs of the bottom bar.
    private func tab(_ name: String) -> XCUIElement {
        let button = app.buttons[name]
        XCTAssertTrue(button.waitForExistence(timeout: 10), "no \(name) tab\n\(app.debugDescription)")
        return button
    }

    @MainActor
    func testWalkThroughTheApp() throws {
        // A first launch shows the introduction; Skip leaves it.
        let skip = app.buttons["Skip"]
        if skip.waitForExistence(timeout: 10) { skip.tap() }

        // The metronome: Play starts, Stop stops.
        let play = app.buttons["Play"]
        XCTAssertTrue(play.waitForExistence(timeout: 10), app.debugDescription)
        shot("01-metronome")
        play.tap()
        XCTAssertTrue(app.buttons["Stop"].waitForExistence(timeout: 5), "Play did not start")
        shot("02-playing")
        app.buttons["Stop"].tap()
        XCTAssertTrue(app.buttons["Play"].waitForExistence(timeout: 5), "Stop did not stop")

        // The other tabs open.
        tab("Pattern").tap()
        shot("03-pattern")
        tab("Library").tap()
        shot("04-library")
        tab("Menu").tap()
        XCTAssertTrue(app.buttons["Preferences"].waitForExistence(timeout: 10), app.debugDescription)
        shot("05-menu")

        // Preferences, down to the MIDI row, and the screen it opens.
        app.buttons["Preferences"].tap()
        let midi = app.buttons["MIDI"]
        for _ in 0 ..< 12 where !midi.exists { app.swipeUp() }
        XCTAssertTrue(midi.waitForExistence(timeout: 5), app.debugDescription)
        midi.tap()
        // The app's switches are drawn, not UISwitch: they say they are toggles (iOS 17).
        let useMidi = app.toggles["Use MIDI"]
        XCTAssertTrue(useMidi.waitForExistence(timeout: 10), app.debugDescription)
        // An earlier run may have left MIDI on: the walk starts from off.
        if ["1", "on"].contains((useMidi.value as? String)?.lowercased()) { useMidi.tap() }
        let learn = app.buttons["Learn"].firstMatch
        XCTAssertTrue(learn.waitForExistence(timeout: 5), app.debugDescription)
        shot("06-midi-off")

        // Use MIDI on: no device is connected here, and Learn waits for an input.
        useMidi.tap()
        XCTAssertTrue(app.staticTexts["No MIDI device is connected."].waitForExistence(timeout: 5), app.debugDescription)
        for _ in 0 ..< 6 where !learn.isHittable { app.swipeUp() }
        XCTAssertTrue(learn.isHittable, app.debugDescription)
        learn.tap()
        // The button itself reads Listening… (5.2.7.1); pressing it again stops with nothing assigned.
        let listening = app.buttons["Listening…"]
        XCTAssertTrue(listening.waitForExistence(timeout: 5), "Learn did not wait")
        shot("07-midi-learning")
        listening.tap()
        XCTAssertTrue(learn.waitForExistence(timeout: 5), "Learn did not stop")
        XCTAssertFalse(listening.exists)
        shot("08-midi-on")
    }
}
