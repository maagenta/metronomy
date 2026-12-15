// The app's icons, drawn from the same SVG paths as the view mockups, the Android app and the web
// app (docs/UI/views, apps/android/.../ui/Icons.kt). Each is one colour, tinted where it is used.

import SwiftUI

// MARK: - SVG path data

/// Reads the `d` of an SVG path (M L H V C S Q T A Z, absolute and relative) into a Path.
enum SVGPath {
    static func parse(_ d: String) -> Path {
        var path = Path()
        var scanner = Scanner(Array(d.unicodeScalars))
        var current = CGPoint.zero
        var start = CGPoint.zero
        var lastControl: CGPoint?
        var lastQuad: CGPoint?
        var command: Character = "M"

        while scanner.skipSeparators() {
            if let c = scanner.command() {
                command = c
            }
            let relative = command.isLowercase
            func point(_ x: CGFloat, _ y: CGFloat) -> CGPoint {
                relative ? CGPoint(x: current.x + x, y: current.y + y) : CGPoint(x: x, y: y)
            }
            switch command.uppercased().first! {
            case "M":
                guard let x = scanner.number(), let y = scanner.number() else { return path }
                current = point(x, y)
                start = current
                path.move(to: current)
                // Further pairs after a moveto are linetos.
                command = relative ? "l" : "L"
                lastControl = nil; lastQuad = nil
            case "L":
                guard let x = scanner.number(), let y = scanner.number() else { return path }
                current = point(x, y)
                path.addLine(to: current)
                lastControl = nil; lastQuad = nil
            case "H":
                guard let x = scanner.number() else { return path }
                current = CGPoint(x: relative ? current.x + x : x, y: current.y)
                path.addLine(to: current)
                lastControl = nil; lastQuad = nil
            case "V":
                guard let y = scanner.number() else { return path }
                current = CGPoint(x: current.x, y: relative ? current.y + y : y)
                path.addLine(to: current)
                lastControl = nil; lastQuad = nil
            case "C":
                guard let x1 = scanner.number(), let y1 = scanner.number(), let x2 = scanner.number(),
                      let y2 = scanner.number(), let x = scanner.number(), let y = scanner.number() else { return path }
                let c1 = point(x1, y1), c2 = point(x2, y2), end = point(x, y)
                path.addCurve(to: end, control1: c1, control2: c2)
                lastControl = c2; lastQuad = nil
                current = end
            case "S":
                guard let x2 = scanner.number(), let y2 = scanner.number(), let x = scanner.number(),
                      let y = scanner.number() else { return path }
                let c1 = lastControl.map { CGPoint(x: 2 * current.x - $0.x, y: 2 * current.y - $0.y) } ?? current
                let c2 = point(x2, y2), end = point(x, y)
                path.addCurve(to: end, control1: c1, control2: c2)
                lastControl = c2; lastQuad = nil
                current = end
            case "Q":
                guard let x1 = scanner.number(), let y1 = scanner.number(), let x = scanner.number(),
                      let y = scanner.number() else { return path }
                let c = point(x1, y1), end = point(x, y)
                path.addQuadCurve(to: end, control: c)
                lastQuad = c; lastControl = nil
                current = end
            case "T":
                guard let x = scanner.number(), let y = scanner.number() else { return path }
                let c = lastQuad.map { CGPoint(x: 2 * current.x - $0.x, y: 2 * current.y - $0.y) } ?? current
                let end = point(x, y)
                path.addQuadCurve(to: end, control: c)
                lastQuad = c; lastControl = nil
                current = end
            case "A":
                guard let rx = scanner.number(), let ry = scanner.number(), let rotation = scanner.number(),
                      let large = scanner.flag(), let sweep = scanner.flag(),
                      let x = scanner.number(), let y = scanner.number() else { return path }
                let end = point(x, y)
                addArc(&path, from: current, to: end, rx: rx, ry: ry, rotation: rotation, large: large, sweep: sweep)
                current = end
                lastControl = nil; lastQuad = nil
            case "Z":
                path.closeSubpath()
                current = start
                lastControl = nil; lastQuad = nil
                // A closepath takes no numbers: numbers right after it are malformed.
                if scanner.peekNumber() { return path }
            default:
                return path
            }
        }
        return path
    }

    /// An SVG elliptical arc, as cubic Béziers (SVG 1.1 implementation notes F.6).
    private static func addArc(_ path: inout Path, from p0: CGPoint, to p1: CGPoint, rx rx0: CGFloat, ry ry0: CGFloat,
                               rotation: CGFloat, large: Bool, sweep: Bool) {
        var rx = abs(rx0), ry = abs(ry0)
        guard rx > 0, ry > 0, p0 != p1 else {
            path.addLine(to: p1)
            return
        }
        let phi = rotation * .pi / 180
        let cosPhi = cos(phi), sinPhi = sin(phi)
        let dx = (p0.x - p1.x) / 2, dy = (p0.y - p1.y) / 2
        let x1p = cosPhi * dx + sinPhi * dy
        let y1p = -sinPhi * dx + cosPhi * dy
        let lambda = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry)
        if lambda > 1 {
            rx *= sqrt(lambda); ry *= sqrt(lambda)
        }
        let num = rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p
        let den = rx * rx * y1p * y1p + ry * ry * x1p * x1p
        var coef = sqrt(max(0, num / den))
        if large == sweep { coef = -coef }
        let cxp = coef * rx * y1p / ry
        let cyp = -coef * ry * x1p / rx
        let cx = cosPhi * cxp - sinPhi * cyp + (p0.x + p1.x) / 2
        let cy = sinPhi * cxp + cosPhi * cyp + (p0.y + p1.y) / 2

        func angle(_ ux: CGFloat, _ uy: CGFloat, _ vx: CGFloat, _ vy: CGFloat) -> CGFloat {
            let dot = ux * vx + uy * vy
            let len = sqrt(ux * ux + uy * uy) * sqrt(vx * vx + vy * vy)
            var a = acos(max(-1, min(1, dot / len)))
            if ux * vy - uy * vx < 0 { a = -a }
            return a
        }
        let theta1 = angle(1, 0, (x1p - cxp) / rx, (y1p - cyp) / ry)
        var delta = angle((x1p - cxp) / rx, (y1p - cyp) / ry, (-x1p - cxp) / rx, (-y1p - cyp) / ry)
        if !sweep, delta > 0 { delta -= 2 * .pi }
        if sweep, delta < 0 { delta += 2 * .pi }

        let segments = max(1, Int(ceil(abs(delta) / (.pi / 2))))
        let step = delta / CGFloat(segments)
        let t = 4.0 / 3.0 * tan(step / 4)
        var a = theta1
        for _ in 0 ..< segments {
            let cosA = cos(a), sinA = sin(a)
            let cosB = cos(a + step), sinB = sin(a + step)
            func map(_ x: CGFloat, _ y: CGFloat) -> CGPoint {
                CGPoint(x: cx + rx * x * cosPhi - ry * y * sinPhi, y: cy + rx * x * sinPhi + ry * y * cosPhi)
            }
            let c1 = map(cosA - t * sinA, sinA + t * cosA)
            let c2 = map(cosB + t * sinB, sinB - t * cosB)
            let end = map(cosB, sinB)
            path.addCurve(to: end, control1: c1, control2: c2)
            a += step
        }
    }

    private struct Scanner {
        let chars: [Unicode.Scalar]
        var i = 0

        init(_ chars: [Unicode.Scalar]) { self.chars = chars }

        /// Skips spaces and commas; false at the end.
        mutating func skipSeparators() -> Bool {
            while i < chars.count, chars[i] == " " || chars[i] == "," || chars[i] == "\n" || chars[i] == "\t" { i += 1 }
            return i < chars.count
        }

        mutating func command() -> Character? {
            _ = skipSeparators()
            guard i < chars.count else { return nil }
            let c = Character(chars[i])
            if "MmLlHhVvCcSsQqTtAaZz".contains(c) {
                i += 1
                return c
            }
            return nil
        }

        func peekNumber() -> Bool {
            var j = i
            while j < chars.count, chars[j] == " " || chars[j] == "," { j += 1 }
            guard j < chars.count else { return false }
            return "0123456789.-+".contains(Character(chars[j]))
        }

        mutating func flag() -> Bool? {
            _ = skipSeparators()
            guard i < chars.count else { return nil }
            let c = chars[i]
            guard c == "0" || c == "1" else { return nil }
            i += 1
            return c == "1"
        }

        mutating func number() -> CGFloat? {
            _ = skipSeparators()
            var s = ""
            if i < chars.count, chars[i] == "-" || chars[i] == "+" {
                s.unicodeScalars.append(chars[i]); i += 1
            }
            var dot = false
            var exp = false
            while i < chars.count {
                let c = chars[i]
                if ("0" ... "9").contains(c) {
                    s.unicodeScalars.append(c)
                } else if c == ".", !dot, !exp {
                    dot = true
                    s.unicodeScalars.append(c)
                } else if (c == "e" || c == "E"), !exp {
                    exp = true
                    s.unicodeScalars.append(c)
                    if i + 1 < chars.count, chars[i + 1] == "-" || chars[i + 1] == "+" {
                        i += 1
                        s.unicodeScalars.append(chars[i])
                    }
                } else {
                    break
                }
                i += 1
            }
            return Double(s).map { CGFloat($0) }
        }
    }
}

// MARK: - The icons

/// One icon: its viewBox and the paths drawn in it, stroked or filled in one colour.
struct AppIcon: Sendable {
    enum Op: Sendable {
        case stroke(String, CGFloat, round: Bool, roundJoin: Bool)
        case fill(String, evenOdd: Bool)
        case fillStroke(String, CGFloat)
    }

    let width: CGFloat
    let height: CGFloat
    let ops: [Op]

    init(_ width: CGFloat, _ height: CGFloat, _ ops: [Op]) {
        self.width = width
        self.height = height
        self.ops = ops
    }
}

private func stroke(_ d: String, _ w: CGFloat, round: Bool = true, roundJoin: Bool = true) -> AppIcon.Op {
    .stroke(d, w, round: round, roundJoin: roundJoin)
}

private func fill(_ d: String, evenOdd: Bool = false) -> AppIcon.Op { .fill(d, evenOdd: evenOdd) }
private func fillStroke(_ d: String, _ w: CGFloat) -> AppIcon.Op { .fillStroke(d, w) }

private func f(_ v: CGFloat) -> String {
    v == v.rounded() ? String(Int(v)) : String(Double(v))
}

private func rect(_ x: CGFloat, _ y: CGFloat, _ w: CGFloat, _ h: CGFloat, _ r: CGFloat = 0) -> String {
    if r == 0 { return "M\(f(x)) \(f(y))h\(f(w))v\(f(h))h\(f(-w))z" }
    return "M\(f(x + r)) \(f(y))h\(f(w - 2 * r))a\(f(r)) \(f(r)) 0 0 1 \(f(r)) \(f(r))v\(f(h - 2 * r))"
        + "a\(f(r)) \(f(r)) 0 0 1 \(f(-r)) \(f(r))h\(f(-(w - 2 * r)))a\(f(r)) \(f(r)) 0 0 1 \(f(-r)) \(f(-r))"
        + "v\(f(-(h - 2 * r)))a\(f(r)) \(f(r)) 0 0 1 \(f(r)) \(f(-r))z"
}

private func circle(_ cx: CGFloat, _ cy: CGFloat, _ r: CGFloat) -> String {
    "M\(f(cx - r)) \(f(cy))a\(f(r)) \(f(r)) 0 1 0 \(f(2 * r)) 0a\(f(r)) \(f(r)) 0 1 0 \(f(-2 * r)) 0z"
}

private func ellipse(_ cx: CGFloat, _ cy: CGFloat, _ rx: CGFloat, _ ry: CGFloat) -> String {
    "M\(f(cx - rx)) \(f(cy))a\(f(rx)) \(f(ry)) 0 1 0 \(f(2 * rx)) 0a\(f(rx)) \(f(ry)) 0 1 0 \(f(-2 * rx)) 0z"
}

enum Icons {
    static let metronome = AppIcon(24, 24, [stroke("M9 3h6l4 18H5z", 1.8, round: false), stroke("M12 16l5-11", 1.8, round: false)])
    static let pattern = AppIcon(24, 24, [
        fill(rect(3, 4, 5, 4)), fill(rect(10, 4, 5, 4)), stroke(rect(17.5, 4.5, 3, 3), 1, round: false, roundJoin: false),
        stroke(rect(3.5, 10.5, 4, 3), 1, round: false, roundJoin: false), fill(rect(10, 10, 5, 4)), fill(rect(17, 10, 4, 4)),
        fill(rect(3, 16, 5, 4)), stroke(rect(10.5, 16.5, 4, 3), 1, round: false, roundJoin: false), fill(rect(17, 16, 4, 4)),
    ])
    static let library = AppIcon(24, 24, [
        stroke(rect(3, 4, 4, 16), 1.8, round: false), stroke(rect(9, 4, 4, 16), 1.8, round: false),
        stroke("M16 5l4-1 2.5 15-4 1z", 1.8, round: false),
    ])
    static let menu = AppIcon(24, 24, [stroke("M3 6h18M3 12h18M3 18h18", 2, round: false)])
    static let previous = AppIcon(24, 24, [fill(rect(4, 4.5, 2.6, 15, 0.8)), fillStroke("M19.5 5v14L9 12z", 1.5)])
    static let next = AppIcon(24, 24, [fillStroke("M4.5 5v14L15 12z", 1.5), fill(rect(17.4, 4.5, 2.6, 15, 0.8))])
    static let stopSetlist = AppIcon(24, 24, [fill(rect(3, 4.5, 2.6, 15, 0.8)), fill(rect(8.5, 5.5, 13, 13, 1.5))])
    static let setlist = AppIcon(24, 24, [
        stroke("M3 6h13M3 11h13M3 16h7", 1.8), stroke("M19 17.5V7l3-1", 1.8), fill(circle(16.5, 17.5, 2.5)),
    ])
    static let play = AppIcon(22, 22, [fillStroke("M4 1l17 10-17 10z", 2)])
    static let stop = AppIcon(22, 22, [fill(rect(0, 0, 22, 22, 2))])
    static let pause = AppIcon(36, 36, [fill(rect(8, 5, 7, 26, 1.5)), fill(rect(21, 5, 7, 26, 1.5))])
    static let chevronRight = AppIcon(24, 24, [stroke("M9 6l6 6-6 6", 2)])
    static let back = AppIcon(24, 24, [stroke("M20 12H4M10 6l-6 6 6 6", 2)])
    static let close = AppIcon(24, 24, [stroke("M6 6l12 12M18 6L6 18", 2)])
    static let mute = AppIcon(24, 24, [stroke("M4 9h4l5-4v14l-5-4H4z", 2), stroke("M16 9l5 6M21 9l-5 6", 2)])
    static let more = AppIcon(24, 24, [fill(circle(12, 5, 2)), fill(circle(12, 12, 2)), fill(circle(12, 19, 2))])
    static let reset = AppIcon(24, 24, [stroke("M3 12a9 9 0 1 0 3-6.7", 1.6), stroke("M3 4v5h5", 1.6)])
    static let trainer = AppIcon(40, 40, [
        stroke(circle(20, 20, 17), 2),
        stroke("M20 9V6M25.5 10.5L27 7.9M29.5 14.5L32.1 13M31 20H34M29.5 25.5L32.1 27M25.5 29.5L27 32.1M20 31V34M14.5 29.5L13 32.1M10.5 25.5L7.9 27M9 20H6M10.5 14.5L7.9 13M14.5 10.5L13 7.9", 2),
        stroke("M20 20L28.7 15", 2),
        fill(circle(20, 20, 2)),
    ])
    static let timer = AppIcon(36, 40, [
        stroke("M7 4h22L18 20z", 2.4, round: false), stroke("M7 36h22L18 20z", 2.4, round: false), fill("M11.8 29h12.4L29 36H7z"),
    ])
    static let save = AppIcon(24, 24, [
        stroke("M5 3h11l3 3v15H5z", 1.6, round: false, roundJoin: false), stroke("M8 3v5h7V3", 1.6, round: false, roundJoin: false),
        stroke(circle(12, 15, 2.5), 1.6),
    ])
    static let polyrhythm = AppIcon(24, 24, [
        stroke(circle(12, 12, 11), 1.3), stroke(circle(12, 12, 7.5), 1.3), stroke(circle(12, 12, 4), 1.3),
        fill("M10.47 1.11A11 11 0 0 1 13.53 1.11L13.04 4.57A7.5 7.5 0 0 0 10.96 4.57ZM22.89 10.47A11 11 0 0 1 22.89 13.53L19.43 13.04A7.5 7.5 0 0 0 19.43 10.96ZM13.53 22.89A11 11 0 0 1 10.47 22.89L10.96 19.43A7.5 7.5 0 0 0 13.04 19.43ZM1.11 13.53A11 11 0 0 1 1.11 10.47L4.57 10.96A7.5 7.5 0 0 0 4.57 13.04ZM12.91 4.56A7.5 7.5 0 0 1 14.93 5.10L13.56 8.32A4 4 0 0 0 12.49 8.03ZM17.99 16.51A7.5 7.5 0 0 1 16.51 17.99L14.41 15.19A4 4 0 0 0 15.19 14.41ZM5.10 14.93A7.5 7.5 0 0 1 4.56 12.91L8.03 12.49A4 4 0 0 0 8.32 13.56Z"),
    ])
    static let volume = AppIcon(24, 24, [stroke("M4 9h4l5-4v14l-5-4H4z", 1.6), stroke("M16 9a4 4 0 010 6M18.5 6.5a7.5 7.5 0 010 11", 1.6)])
    static let volumeOff = AppIcon(24, 24, [stroke("M4 9h4l5-4v14l-5-4H4z", 1.6), stroke("M16 9l5 6M21 9l-5 6", 1.6)])
    static let vibration = AppIcon(24, 24, [stroke(rect(8, 4, 8, 16, 1.5), 1.6), stroke("M5 8v8M2.5 10v4M19 8v8M21.5 10v4", 1.6)])
    static let tap = AppIcon(40, 32, [
        stroke(ellipse(18, 14, 15, 7), 2, round: false, roundJoin: false),
        stroke("M3 14v10c0 4 7 7 15 7s15-3 15-7V14", 2, round: false, roundJoin: false),
        stroke("M8 13l30-10M10 15l28-9", 2, round: false, roundJoin: false),
    ])
    static let mixer = AppIcon(24, 24, [
        stroke("M6 3v4M6 11v10M12 3v11M12 18v3M18 3v6M18 13v8", 1.8),
        stroke(rect(4, 7, 4, 4), 1.8), stroke(rect(10, 14, 4, 4), 1.8), stroke(rect(16, 9, 4, 4), 1.8),
    ])
    static let chevronDown = AppIcon(24, 24, [stroke("M6 9l6 6 6-6", 2)])
    static let chevronUp = AppIcon(18, 12, [stroke("M16 9L9 2 2 9", 2.33)])
    static let fullScreen = AppIcon(24, 24, [stroke("M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5", 2)])
    static let exitFullScreen = AppIcon(24, 24, [stroke("M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5", 2)])
    static let importFile = AppIcon(24, 24, [stroke("M12 3v12M7 10l5 5 5-5M4 19h16", 1.8)])
    static let exportFile = AppIcon(24, 24, [stroke("M12 15V3M7 8l5-5 5 5M4 19h16", 1.8)])
    static let help = AppIcon(24, 24, [stroke(circle(12, 12, 9), 1.8), stroke("M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17h.01", 1.8)])
    static let keyboard = AppIcon(24, 24, [stroke(rect(2, 6, 20, 12, 2), 1.8), stroke("M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10", 1.8)])
    static let about = AppIcon(24, 24, [stroke(circle(12, 12, 9), 1.8), stroke("M12 11v6M12 7.5h.01", 1.8)])
    static let donate = AppIcon(24, 24, [stroke("M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z", 1.8)])
    static let guide = AppIcon(24, 24, [stroke("M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2z", 1.8), stroke("M4 19V5", 1.8)])
    static let feedback = AppIcon(24, 24, [stroke(rect(3, 5, 18, 14, 2), 1.8), stroke("M3 7l9 6 9-6", 1.8)])
    static let privacy = AppIcon(24, 24, [stroke("M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z", 1.8)])
    static let code = AppIcon(24, 24, [stroke("M8 8l-4 4 4 4M16 8l4 4-4 4M14 5l-4 14", 1.8)])
    static let licences = AppIcon(24, 24, [stroke("M6 3h9l3 3v15H6z", 1.8), stroke("M9 11h6M9 15h6", 1.8)])
    static let search = AppIcon(24, 24, [stroke(circle(10.5, 10.5, 6.5), 2), stroke("M15.5 15.5L21 21", 2)])
    static let selectAll = AppIcon(24, 24, [stroke(rect(3, 3, 18, 18, 2), 1.8), stroke("M7.5 12.5l3 3 6-7", 1.8)])
    static let selectList = AppIcon(24, 24, [stroke("M3 6.5l2 2 3.5-4M3 15.5l2 2 3.5-4M12 7h9M12 16h9", 2)])
    static let warning = AppIcon(24, 24, [stroke("M12 3.5L2.5 20h19z", 2), stroke("M12 10v4.5M12 17.5h.01", 2)])
    static let trash = AppIcon(24, 24, [stroke("M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v6M14 11v6", 1.8)])
    static let add = AppIcon(24, 24, [stroke("M12 5v14M5 12h14", 2)])
    static let external = AppIcon(24, 24, [stroke("M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5", 2)])
    static let sliders = AppIcon(24, 24, [stroke("M4 8h16M4 16h16", 1.8), stroke(circle(9, 8, 2.2), 1.8), stroke(circle(15, 16, 2.2), 1.8)])
    static let check = AppIcon(16, 16, [stroke("M3 8.5l3.2 3.2L13 4.8", 2.2, round: false, roundJoin: false)])
    static let dragHandle = AppIcon(24, 24, [stroke("M5 9h14M5 15h14", 2)])
    static let playSmall = AppIcon(24, 24, [fill("M6 3.5v17L21 12z")])
    static let presetsEmpty = AppIcon(24, 24, [stroke("M9 3h6l4 18H5z", 1.3), stroke("M12 16l5-11", 1.3), stroke("M7.2 15h9.6", 1.3)])
    static let setlistsEmpty = AppIcon(24, 24, [
        stroke("M3 6h13M3 11h13M3 16h7", 1.3), stroke("M19 17.5V7l3-1", 1.3), stroke(circle(16.5, 17.5, 2.5), 1.3),
    ])
    static let searchEmpty = AppIcon(24, 24, [stroke(circle(10.5, 10.5, 6.5), 1.3), stroke("M15.5 15.5L21 21", 1.3), stroke("M8 8.5l5 4M13 8.5l-5 4", 1.3)])
    static let soundsEmpty = AppIcon(24, 24, [stroke("M3 12h2M7 8v8M11 5v14M15 9v6M19 11v2", 1.3)])
    static let rest = AppIcon(480, 1190, [
        fill("M212 19 C200 20 189 28 186 36 C183 46 189 62 195 75 L272 249 C280 270 285 284 282 296 C279 306 270 314 261 324 L54 523 C45 533 41 542 42 544 C42 551 45 555 245 822 C206 814 169 811 139 817 C101 824 69 841 45 870 C23 896 13 924 13 947 C13 975 24 1003 47 1032 C81 1077 131 1128 167 1160 C179 1170 190 1174 200 1170 C211 1166 216 1156 213 1145 C208 1125 186 1084 167 1044 C155 1017 150 993 153 970 C156 947 167 930 185 919 C202 909 224 907 249 911 C291 918 335 929 363 938 C381 944 394 953 407 949 C417 946 420 936 417 924 C414 911 402 888 390 863 L270 622 C263 604 260 588 265 572 C269 559 279 549 290 537 L455 375 C462 368 467 362 466 357 C465 350 460 344 454 337 L224 27 C219 21 215 19 212 19 Z"),
    ])
}

// MARK: - Drawing

/// An icon at a size, in one colour. The viewBox is fitted into the frame, keeping its proportions.
struct IconView: View {
    let icon: AppIcon
    var size: CGFloat = 24
    var height: CGFloat?
    var color: Color = AppPalette.text

    var body: some View {
        let h = height ?? size * icon.height / icon.width
        Canvas { context, canvas in
            let scale = min(canvas.width / icon.width, canvas.height / icon.height)
            let dx = (canvas.width - icon.width * scale) / 2
            let dy = (canvas.height - icon.height * scale) / 2
            context.translateBy(x: dx, y: dy)
            context.scaleBy(x: scale, y: scale)
            for op in icon.ops {
                switch op {
                case let .stroke(d, w, round, roundJoin):
                    context.stroke(IconCache.path(d), with: .color(color),
                                   style: StrokeStyle(lineWidth: w, lineCap: round ? .round : .butt,
                                                      lineJoin: roundJoin ? .round : .miter))
                case let .fill(d, evenOdd):
                    context.fill(IconCache.path(d), with: .color(color), style: FillStyle(eoFill: evenOdd))
                case let .fillStroke(d, w):
                    let path = IconCache.path(d)
                    context.fill(path, with: .color(color))
                    context.stroke(path, with: .color(color), style: StrokeStyle(lineWidth: w, lineJoin: .round))
                }
            }
        }
        .frame(width: size, height: h)
        .accessibilityHidden(true)
    }
}

/// Parsed paths, kept: an icon is drawn on every frame of the screen it is on.
enum IconCache {
    private static let lock = NSLock()
    nonisolated(unsafe) private static var paths: [String: Path] = [:]

    static func path(_ d: String) -> Path {
        lock.lock()
        defer { lock.unlock() }
        if let path = paths[d] { return path }
        let path = SVGPath.parse(d)
        paths[d] = path
        return path
    }
}
