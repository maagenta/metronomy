package uk.coko.forge.metronomy.ui

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PathFillType
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.unit.dp

// The app's icons, drawn from the same SVG paths as the view mockups and the web app
// (docs/UI/views, apps/web/src/page/ui). Each is one colour, tinted where it is used.

private class IconScope(val b: ImageVector.Builder) {
    fun stroke(d: String, width: Float, round: Boolean = true, roundJoin: Boolean = true) {
        b.addPath(
            PathParser().parsePathString(d).toNodes(),
            stroke = SolidColor(Color.Black), strokeLineWidth = width,
            strokeLineCap = if (round) StrokeCap.Round else StrokeCap.Butt,
            strokeLineJoin = if (roundJoin) StrokeJoin.Round else StrokeJoin.Miter,
        )
    }

    fun fill(d: String, evenOdd: Boolean = false) {
        b.addPath(
            PathParser().parsePathString(d).toNodes(), fill = SolidColor(Color.Black),
            pathFillType = if (evenOdd) PathFillType.EvenOdd else PathFillType.NonZero,
        )
    }

    fun fillStroke(d: String, width: Float) {
        b.addPath(
            PathParser().parsePathString(d).toNodes(), fill = SolidColor(Color.Black), stroke = SolidColor(Color.Black),
            strokeLineWidth = width, strokeLineJoin = StrokeJoin.Round,
        )
    }
}

private fun icon(name: String, vw: Float, vh: Float, w: Float = vw, h: Float = vh, block: IconScope.() -> Unit): ImageVector {
    val b = ImageVector.Builder(name, w.dp, h.dp, vw, vh)
    IconScope(b).block()
    return b.build()
}

private fun rect(x: Float, y: Float, w: Float, h: Float, r: Float = 0f): String =
    if (r == 0f) "M$x ${y}h${w}v${h}h${-w}z"
    else "M${x + r} ${y}h${w - 2 * r}a$r $r 0 0 1 $r ${r}v${h - 2 * r}a$r $r 0 0 1 ${-r} ${r}h${-(w - 2 * r)}a$r $r 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a$r $r 0 0 1 $r ${-r}z"

private fun circle(cx: Float, cy: Float, r: Float) = "M${cx - r} ${cy}a$r $r 0 1 0 ${2 * r} 0a$r $r 0 1 0 ${-2 * r} 0z"
private fun ellipse(cx: Float, cy: Float, rx: Float, ry: Float) = "M${cx - rx} ${cy}a$rx $ry 0 1 0 ${2 * rx} 0a$rx $ry 0 1 0 ${-2 * rx} 0z"

object Icons {
    val metronome = icon("metronome", 24f, 24f) { stroke("M9 3h6l4 18H5z", 1.8f, round = false); stroke("M12 16l5-11", 1.8f, round = false) }
    val pattern = icon("pattern", 24f, 24f) {
        fill(rect(3f, 4f, 5f, 4f)); fill(rect(10f, 4f, 5f, 4f)); stroke(rect(17.5f, 4.5f, 3f, 3f), 1f, false, false)
        stroke(rect(3.5f, 10.5f, 4f, 3f), 1f, false, false); fill(rect(10f, 10f, 5f, 4f)); fill(rect(17f, 10f, 4f, 4f))
        fill(rect(3f, 16f, 5f, 4f)); stroke(rect(10.5f, 16.5f, 4f, 3f), 1f, false, false); fill(rect(17f, 16f, 4f, 4f))
    }
    val library = icon("library", 24f, 24f) {
        stroke(rect(3f, 4f, 4f, 16f), 1.8f, false); stroke(rect(9f, 4f, 4f, 16f), 1.8f, false); stroke("M16 5l4-1 2.5 15-4 1z", 1.8f, false)
    }
    val menu = icon("menu", 24f, 24f) { stroke("M3 6h18M3 12h18M3 18h18", 2f, round = false) }
    val previous = icon("previous", 24f, 24f) { fill(rect(4f, 4.5f, 2.6f, 15f, 0.8f)); fillStroke("M19.5 5v14L9 12z", 1.5f) }
    val next = icon("next", 24f, 24f) { fillStroke("M4.5 5v14L15 12z", 1.5f); fill(rect(17.4f, 4.5f, 2.6f, 15f, 0.8f)) }
    val stopSetlist = icon("stopSetlist", 24f, 24f) { fill(rect(3f, 4.5f, 2.6f, 15f, 0.8f)); fill(rect(8.5f, 5.5f, 13f, 13f, 1.5f)) }
    val setlist = icon("setlist", 24f, 24f) {
        stroke("M3 6h13M3 11h13M3 16h7", 1.8f); stroke("M19 17.5V7l3-1", 1.8f); fill(circle(16.5f, 17.5f, 2.5f))
    }
    val play = icon("play", 22f, 22f) { fillStroke("M4 1l17 10-17 10z", 2f) }
    val stop = icon("stop", 22f, 22f) { fill(rect(0f, 0f, 22f, 22f, 2f)) }
    val pause = icon("pause", 36f, 36f) { fill(rect(8f, 5f, 7f, 26f, 1.5f)); fill(rect(21f, 5f, 7f, 26f, 1.5f)) }
    val chevronRight = icon("chevron", 24f, 24f, 18f, 18f) { stroke("M9 6l6 6-6 6", 2f) }
    val back = icon("back", 24f, 24f) { stroke("M20 12H4M10 6l-6 6 6 6", 2f) }
    val close = icon("close", 24f, 24f) { stroke("M6 6l12 12M18 6L6 18", 2f) }
    val mute = icon("mute", 24f, 24f) { stroke("M4 9h4l5-4v14l-5-4H4z", 2f); stroke("M16 9l5 6M21 9l-5 6", 2f) }
    val more = icon("more", 24f, 24f) { fill(circle(12f, 5f, 2f)); fill(circle(12f, 12f, 2f)); fill(circle(12f, 19f, 2f)) }
    val reset = icon("reset", 24f, 24f) { stroke("M3 12a9 9 0 1 0 3-6.7", 1.6f); stroke("M3 4v5h5", 1.6f) }
    val trainer = icon("trainer", 40f, 40f) {
        stroke(circle(20f, 20f, 17f), 2f)
        stroke("M20 9V6M25.5 10.5L27 7.9M29.5 14.5L32.1 13M31 20H34M29.5 25.5L32.1 27M25.5 29.5L27 32.1M20 31V34M14.5 29.5L13 32.1M10.5 25.5L7.9 27M9 20H6M10.5 14.5L7.9 13M14.5 10.5L13 7.9", 2f)
        stroke("M20 20L28.7 15", 2f)
        fill(circle(20f, 20f, 2f))
    }
    val timer = icon("timer", 36f, 40f) {
        stroke("M7 4h22L18 20z", 2.4f, false); stroke("M7 36h22L18 20z", 2.4f, false); fill("M11.8 29h12.4L29 36H7z")
    }
    val save = icon("save", 24f, 24f) { stroke("M5 3h11l3 3v15H5z", 1.6f, false, false); stroke("M8 3v5h7V3", 1.6f, false, false); stroke(circle(12f, 15f, 2.5f), 1.6f) }
    val polyrhythm = icon("polyrhythm", 24f, 24f) {
        stroke(circle(12f, 12f, 11f), 1.3f); stroke(circle(12f, 12f, 7.5f), 1.3f); stroke(circle(12f, 12f, 4f), 1.3f)
        fill("M10.47 1.11A11 11 0 0 1 13.53 1.11L13.04 4.57A7.5 7.5 0 0 0 10.96 4.57ZM22.89 10.47A11 11 0 0 1 22.89 13.53L19.43 13.04A7.5 7.5 0 0 0 19.43 10.96ZM13.53 22.89A11 11 0 0 1 10.47 22.89L10.96 19.43A7.5 7.5 0 0 0 13.04 19.43ZM1.11 13.53A11 11 0 0 1 1.11 10.47L4.57 10.96A7.5 7.5 0 0 0 4.57 13.04ZM12.91 4.56A7.5 7.5 0 0 1 14.93 5.10L13.56 8.32A4 4 0 0 0 12.49 8.03ZM17.99 16.51A7.5 7.5 0 0 1 16.51 17.99L14.41 15.19A4 4 0 0 0 15.19 14.41ZM5.10 14.93A7.5 7.5 0 0 1 4.56 12.91L8.03 12.49A4 4 0 0 0 8.32 13.56Z")
    }
    val volume = icon("volume", 24f, 24f) { stroke("M4 9h4l5-4v14l-5-4H4z", 1.6f); stroke("M16 9a4 4 0 010 6M18.5 6.5a7.5 7.5 0 010 11", 1.6f) }
    val volumeOff = icon("volumeOff", 24f, 24f) { stroke("M4 9h4l5-4v14l-5-4H4z", 1.6f); stroke("M16 9l5 6M21 9l-5 6", 1.6f) }
    val vibration = icon("vibration", 24f, 24f) { stroke(rect(8f, 4f, 8f, 16f, 1.5f), 1.6f); stroke("M5 8v8M2.5 10v4M19 8v8M21.5 10v4", 1.6f) }
    val tap = icon("tap", 40f, 32f) {
        stroke(ellipse(18f, 14f, 15f, 7f), 2f, false, false); stroke("M3 14v10c0 4 7 7 15 7s15-3 15-7V14", 2f, false, false)
        stroke("M8 13l30-10M10 15l28-9", 2f, false, false)
    }
    val mixer = icon("mixer", 24f, 24f) {
        stroke("M6 3v4M6 11v10M12 3v11M12 18v3M18 3v6M18 13v8", 1.8f)
        stroke(rect(4f, 7f, 4f, 4f), 1.8f); stroke(rect(10f, 14f, 4f, 4f), 1.8f); stroke(rect(16f, 9f, 4f, 4f), 1.8f)
    }
    val chevronDown = icon("chevronDown", 24f, 24f) { stroke("M6 9l6 6 6-6", 2f) }
    val chevronUp = icon("chevronUp", 18f, 12f) { stroke("M16 9L9 2 2 9", 2.33f) }
    val fullScreen = icon("fullScreen", 24f, 24f) { stroke("M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5", 2f) }
    val exitFullScreen = icon("exitFullScreen", 24f, 24f) { stroke("M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5", 2f) }
    val import = icon("import", 24f, 24f) { stroke("M12 3v12M7 10l5 5 5-5M4 19h16", 1.8f) }
    val export = icon("export", 24f, 24f) { stroke("M12 15V3M7 8l5-5 5 5M4 19h16", 1.8f) }
    val help = icon("help", 24f, 24f) { stroke(circle(12f, 12f, 9f), 1.8f); stroke("M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17h.01", 1.8f) }
    val keyboard = icon("keyboard", 24f, 24f) { stroke(rect(2f, 6f, 20f, 12f, 2f), 1.8f); stroke("M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10", 1.8f) }
    val about = icon("about", 24f, 24f) { stroke(circle(12f, 12f, 9f), 1.8f); stroke("M12 11v6M12 7.5h.01", 1.8f) }
    val donate = icon("donate", 24f, 24f) { stroke("M19 14c1.5-1.5 3-3.2 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.8 0-3 .5-4.5 2-1.5-1.5-2.7-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4 3 5.5l7 7z", 1.8f) }
    val guide = icon("guide", 24f, 24f) { stroke("M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2z", 1.8f); stroke("M4 19V5", 1.8f) }
    val feedback = icon("feedback", 24f, 24f) { stroke(rect(3f, 5f, 18f, 14f, 2f), 1.8f); stroke("M3 7l9 6 9-6", 1.8f) }
    val privacy = icon("privacy", 24f, 24f) { stroke("M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z", 1.8f) }
    val code = icon("code", 24f, 24f) { stroke("M8 8l-4 4 4 4M16 8l4 4-4 4M14 5l-4 14", 1.8f) }
    val licences = icon("licences", 24f, 24f) { stroke("M6 3h9l3 3v15H6z", 1.8f); stroke("M9 11h6M9 15h6", 1.8f) }
    val search = icon("search", 24f, 24f) { stroke(circle(10.5f, 10.5f, 6.5f), 2f); stroke("M15.5 15.5L21 21", 2f) }
    val selectAll = icon("selectAll", 24f, 24f) { stroke(rect(3f, 3f, 18f, 18f, 2f), 1.8f); stroke("M7.5 12.5l3 3 6-7", 1.8f) }
    val trash = icon("trash", 24f, 24f) { stroke("M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13M10 11v6M14 11v6", 1.8f) }
    val add = icon("add", 24f, 24f) { stroke("M12 5v14M5 12h14", 2f) }
    val external = icon("external", 24f, 24f, 18f, 18f) { stroke("M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5", 2f) }
    val sliders = icon("sliders", 24f, 24f) { stroke("M4 8h16M4 16h16", 1.8f); stroke(circle(9f, 8f, 2.2f), 1.8f); stroke(circle(15f, 16f, 2.2f), 1.8f) }
    val check = icon("check", 16f, 16f) { stroke("M3 8.5l3.2 3.2L13 4.8", 2.2f, false, false) }
    val dragHandle = icon("drag", 24f, 24f) { stroke("M5 9h14M5 15h14", 2f) }
    val playSmall = icon("playSmall", 24f, 24f) { fill("M6 3.5v17L21 12z") }
    val presetsEmpty = icon("presetsEmpty", 24f, 24f, 56f, 56f) { stroke("M9 3h6l4 18H5z", 1.3f); stroke("M12 16l5-11", 1.3f); stroke("M7.2 15h9.6", 1.3f) }
    val setlistsEmpty = icon("setlistsEmpty", 24f, 24f, 56f, 56f) { stroke("M3 6h13M3 11h13M3 16h7", 1.3f); stroke("M19 17.5V7l3-1", 1.3f); stroke(circle(16.5f, 17.5f, 2.5f), 1.3f) }
    val searchEmpty = icon("searchEmpty", 24f, 24f, 56f, 56f) { stroke(circle(10.5f, 10.5f, 6.5f), 1.3f); stroke("M15.5 15.5L21 21", 1.3f); stroke("M8 8.5l5 4M13 8.5l-5 4", 1.3f) }
    val rest = icon("rest", 480f, 1190f, 9.7f, 24f) {
        fill("M212 19 C200 20 189 28 186 36 C183 46 189 62 195 75 L272 249 C280 270 285 284 282 296 C279 306 270 314 261 324 L54 523 C45 533 41 542 42 544 C42 551 45 555 245 822 C206 814 169 811 139 817 C101 824 69 841 45 870 C23 896 13 924 13 947 C13 975 24 1003 47 1032 C81 1077 131 1128 167 1160 C179 1170 190 1174 200 1170 C211 1166 216 1156 213 1145 C208 1125 186 1084 167 1044 C155 1017 150 993 153 970 C156 947 167 930 185 919 C202 909 224 907 249 911 C291 918 335 929 363 938 C381 944 394 953 407 949 C417 946 420 936 417 924 C414 911 402 888 390 863 L270 622 C263 604 260 588 265 572 C269 559 279 549 290 537 L455 375 C462 368 467 362 466 357 C465 350 460 344 454 337 L224 27 C219 21 215 19 212 19 Z")
    }
}
