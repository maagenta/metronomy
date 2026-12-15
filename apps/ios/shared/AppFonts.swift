// The app's type (ADR-0051): Rubik for everything, Lobster for the wordmark, at the app's own
// sizes, in the app and in its widget alike. The fonts are registered from the bundle, so no
// Info.plist key is needed and the widget has them too.

import CoreText
import Foundation
import SwiftUI
import UIKit

enum AppFonts {
    private static let names: (rubik: String?, rubikItalic: String?, lobster: String?) = {
        func postScriptName(_ file: String, _ ext: String) -> String? {
            guard let url = Bundle.main.url(forResource: file, withExtension: ext),
                  let data = try? Data(contentsOf: url) as CFData,
                  let provider = CGDataProvider(data: data),
                  let font = CGFont(provider) else { return nil }
            return font.postScriptName as String?
        }
        return (postScriptName("Rubik-VariableFont_wght", "ttf"),
                postScriptName("Rubik-Italic-VariableFont_wght", "ttf"),
                postScriptName("lobster", "otf"))
    }()

    private static var registered = false

    /// Registers the three files once. Call from the main thread when the app or the widget starts.
    static func register() {
        guard !registered else { return }
        registered = true
        for (file, ext) in [("Rubik-VariableFont_wght", "ttf"), ("Rubik-Italic-VariableFont_wght", "ttf"),
                            ("lobster", "otf")] {
            guard let url = Bundle.main.url(forResource: file, withExtension: ext) else { continue }
            CTFontManagerRegisterFontsForURL(url as CFURL, .process, nil)
        }
    }

    /// Rubik at a weight of the variable font's axis (400 regular … 700 bold).
    static func rubik(_ size: CGFloat, _ weight: Double = 400, italic: Bool = false) -> Font {
        Font(rubikFont(size, weight, italic: italic))
    }

    static func rubikFont(_ size: CGFloat, _ weight: Double = 400, italic: Bool = false) -> UIFont {
        register()
        let name = (italic ? names.rubikItalic : names.rubik) ?? ""
        guard !name.isEmpty, let base = UIFont(name: name, size: size) else {
            return .systemFont(ofSize: size, weight: weight >= 600 ? .semibold : .regular)
        }
        // The variable font's weight axis, asked for by name: 'wght'.
        let variation: [UIFontDescriptor.AttributeName: Any] = [
            UIFontDescriptor.AttributeName(rawValue: kCTFontVariationAttribute as String): [0x77676874: weight]
        ]
        let descriptor = base.fontDescriptor.addingAttributes(variation)
        return UIFont(descriptor: descriptor, size: size)
    }

    static func lobster(_ size: CGFloat) -> Font {
        register()
        guard let name = names.lobster, let font = UIFont(name: name, size: size) else {
            return .system(size: size, design: .serif)
        }
        return Font(font)
    }
}
