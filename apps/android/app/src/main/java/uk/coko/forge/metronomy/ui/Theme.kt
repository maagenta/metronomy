package uk.coko.forge.metronomy.ui

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontVariation
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.sp
import uk.coko.forge.metronomy.R
import uk.coko.forge.metronomy.model.ColourName

// The app's palette, dark only (VI-6, ADR-0035), with the values of the view mockups
// (docs/UI/views) and the contrast UI-SPEC §8 measured.
object C {
    val ink = Color(0xFF282725)
    val inkDeep = Color(0xFF1C1B1A)
    val surface = Color(0xFF33322F)
    val surface2 = Color(0xFF2F2E2C)
    val menu = Color(0xFF3A3936)
    val line = Color(0xFF45433F)
    val outline = Color(0xFF5A5853)
    val text = Color(0xFFF2F2F2)
    val text2 = Color(0xFF9A9A9A)
    val text3 = Color(0xFFBDBDBD)
    val icon = Color(0xFFB8B8B8)
    val neighbour = Color(0xFF787875)
    val disabled = Color(0xFF5E5D5A)
    val blue = Color(0xFF6BB7D9)
    val blueTint = Color(0x246BB7D9)
    val play = Color(0xFFFF5722)
    val yellow = Color(0xFFE3CF1A)
    val error = Color(0xFFE57373)
    val switchOff = Color(0xFF4A4845)
    val current = Color(0xFF3A3A38)
}

fun ColourName.color(): Color = Color(hex)
fun ColourName.ringColor(): Color = Color(ring)

@OptIn(androidx.compose.ui.text.ExperimentalTextApi::class)
val Rubik = FontFamily(
    Font(R.font.rubik, FontWeight.Light, variationSettings = FontVariation.Settings(FontVariation.weight(300))),
    Font(R.font.rubik, FontWeight.Normal, variationSettings = FontVariation.Settings(FontVariation.weight(400))),
    Font(R.font.rubik, FontWeight.Medium, variationSettings = FontVariation.Settings(FontVariation.weight(500))),
    Font(R.font.rubik, FontWeight.SemiBold, variationSettings = FontVariation.Settings(FontVariation.weight(600))),
    Font(R.font.rubik, FontWeight.Bold, variationSettings = FontVariation.Settings(FontVariation.weight(700))),
)

/** The script of the headings and the tempo marking (0.0.10). */
val Lobster = FontFamily(Font(R.font.lobster))

private val scheme = darkColorScheme(
    primary = C.blue,
    onPrimary = C.inkDeep,
    background = C.ink,
    onBackground = C.text,
    surface = C.ink,
    onSurface = C.text,
    surfaceVariant = C.surface,
    onSurfaceVariant = C.text2,
    surfaceContainer = C.surface,
    surfaceContainerHigh = C.menu,
    surfaceContainerLow = C.surface2,
    outline = C.outline,
    error = C.error,
)

@Composable
fun MetronomyTheme(content: @Composable () -> Unit) {
    // The text keeps the app's own sizes: the system's text size is not followed (ADR-0051). The
    // display size still scales the whole screen.
    val density = LocalDensity.current
    CompositionLocalProvider(LocalDensity provides Density(density.density, fontScale = 1f)) {
        MaterialTheme(
            colorScheme = scheme,
            typography = MaterialTheme.typography.let { t ->
                t.copy(
                    bodyLarge = t.bodyLarge.copy(fontFamily = Rubik),
                    bodyMedium = t.bodyMedium.copy(fontFamily = Rubik),
                    bodySmall = t.bodySmall.copy(fontFamily = Rubik),
                    labelLarge = t.labelLarge.copy(fontFamily = Rubik),
                    labelMedium = t.labelMedium.copy(fontFamily = Rubik),
                    labelSmall = t.labelSmall.copy(fontFamily = Rubik),
                    titleLarge = t.titleLarge.copy(fontFamily = Rubik),
                    titleMedium = t.titleMedium.copy(fontFamily = Rubik),
                    titleSmall = t.titleSmall.copy(fontFamily = Rubik),
                    headlineSmall = t.headlineSmall.copy(fontFamily = Rubik),
                    headlineMedium = t.headlineMedium.copy(fontFamily = Rubik),
                    headlineLarge = t.headlineLarge.copy(fontFamily = Rubik),
                    displaySmall = t.displaySmall.copy(fontFamily = Rubik),
                    displayMedium = t.displayMedium.copy(fontFamily = Rubik),
                    displayLarge = t.displayLarge.copy(fontFamily = Rubik),
                )
            },
            content = content,
        )
    }
}

/** A text style in Rubik with the mockups' size and weight. */
fun rubik(size: Int, weight: FontWeight = FontWeight.Normal, color: Color = C.text) =
    TextStyle(fontFamily = Rubik, fontSize = size.sp, fontWeight = weight, color = color)

fun lobster(size: Int, color: Color = C.blue) = TextStyle(fontFamily = Lobster, fontSize = size.sp, color = color)
