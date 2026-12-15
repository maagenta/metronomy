// The colours of the dark theme (ADR-0035, UI-SPEC §8), the same in the app and in its widget.

import SwiftUI

extension Color {
    init(_ red: Int, _ green: Int, _ blue: Int) {
        self.init(.sRGB, red: Double(red) / 255.0, green: Double(green) / 255.0, blue: Double(blue) / 255.0, opacity: 1)
    }
}

enum AppPalette {
    // The values of the view mockups (docs/UI/views) and of the Android app's C (ui/Theme.kt).

    /// The screen (ink).
    static let background = Color(0x28, 0x27, 0x25)
    /// Text on the blue, the knob of a switch that is on (inkDeep).
    static let inkDeep = Color(0x1c, 0x1b, 0x1a)
    /// Cards, step buttons' ground, the empty state's disc (surface).
    static let card = Color(0x33, 0x32, 0x2f)
    /// Sheets and dialogs (surface2).
    static let surface = Color(0x2f, 0x2e, 0x2c)
    /// Menus that drop down (menu).
    static let menu = Color(0x3a, 0x39, 0x36)
    /// Hairlines between rows (line).
    static let line = Color(0x45, 0x43, 0x3f)
    /// Borders of fields and segmented buttons (outline).
    static let outline = Color(0x5a, 0x58, 0x53)
    /// The bottom bar.
    static let bar = Color(0x23, 0x22, 0x21)
    /// The app's blue: the selected control, values, links.
    static let primary = Color(0x6b, 0xb7, 0xd9)
    /// The blue's tint: the ground of the step buttons.
    static let primaryTint = Color(.sRGB, red: 0x6b / 255.0, green: 0xb7 / 255.0, blue: 0xd9 / 255.0, opacity: 0x24 / 255.0)
    /// Play and Stop.
    static let play = Color(0xff, 0x57, 0x22)
    /// Secondary text and placeholders: 4.5:1 on the dark ground (text2).
    static let dim = Color(0x9a, 0x9a, 0x9a)
    /// Labels of fields (text3).
    /// The text of a dialog (0.6.5).
    static let dialogText = Color(0xcf, 0xcf, 0xcf)
    static let text3 = Color(0xbd, 0xbd, 0xbd)
    /// Icons with a name under them (icon).
    static let icon = Color(0xb8, 0xb8, 0xb8)
    /// What cannot be used now.
    static let disabled = Color(0x5e, 0x5d, 0x5a)
    /// Text on the blue of a selected control.
    static let onPrimary = Color(0x1c, 0x1b, 0x1a)
    static let text = Color(0xf2, 0xf2, 0xf2)
    /// The count-in's yellow.
    static let yellow = Color(0xe3, 0xcf, 0x1a)
    static let error = Color(0xe5, 0x73, 0x73)
    /// The track of a switch that is off.
    static let switchOff = Color(0x4a, 0x48, 0x45)
    /// The current row of a list.
    static let current = Color(0x3a, 0x3a, 0x38)
    /// The light ground of the snackbar and the help card, and its action's blue.
    static let snack = Color(0xe6, 0xe3, 0xde)
    static let snackAction = Color(0x1c, 0x6c, 0x91)
}
