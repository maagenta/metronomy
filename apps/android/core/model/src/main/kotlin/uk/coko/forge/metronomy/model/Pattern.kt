package uk.coko.forge.metronomy.model

// The Pattern of DOMAIN §3 and §5, as the app edits it: 1 to 16 beats, each of 1 to 16 cells, each
// cell a set of the three sounds (bits A = 1, B = 2, C = 4; 0 is silence). Written and read in
// tickwave's notation (PROPERTIES §4.1), in the one form of DATA-FORMAT §2.1:
//   [a, [b,c,c], b, b]
// lower case, the letters of a cell in the order a, b, c, ", " between beats, "," inside a sublist,
// "s" alone for silence. The web app's src/shared/pattern.ts is the same code.

const val A = 1
const val B = 2
const val C = 4
const val MAX_BEATS = 16
const val MAX_CELLS = 16

/** Ticks in a beat (ADR-0003): tickwave's kTicksPerBeat. */
const val TICKS_PER_BEAT = 720720L

typealias Beat = List<Int>
typealias Pattern = List<Beat>

enum class BeatState { Accent, Normal, Muted }

class PatternException(message: String) : IllegalArgumentException(message)

private fun cellText(cell: Int): String {
    if (cell == 0) return "s"
    return (if (cell and A != 0) "a" else "") + (if (cell and B != 0) "b" else "") + (if (cell and C != 0) "c" else "")
}

fun formatPattern(p: Pattern): String =
    "[" + p.joinToString(", ") { beat -> if (beat.size == 1) cellText(beat[0]) else "[" + beat.joinToString(",") { cellText(it) } + "]" } + "]"

/** Reads the notation whole, or throws: a pattern is read whole or not at all (METRONOMY-FILE §6). */
fun parsePattern(text: String): Pattern {
    var i = 0
    val s = text
    fun ws() { while (i < s.length && s[i].isWhitespace()) i++ }
    fun expect(ch: Char) {
        ws()
        if (i >= s.length || s[i] != ch) throw PatternException("Expected \"$ch\" at $i")
        i++
    }
    fun group(): Int {
        ws()
        var cell = 0
        var letters = 0
        var silence = false
        while (i < s.length && s[i].lowercaseChar() in "abcs") {
            when (val ch = s[i].lowercaseChar()) {
                's' -> silence = true
                else -> {
                    val bit = if (ch == 'a') A else if (ch == 'b') B else C
                    if (cell and bit != 0) throw PatternException("\"$ch\" twice in one click at $i")
                    cell = cell or bit
                }
            }
            letters++
            i++
        }
        if (letters == 0) throw PatternException("Expected a click at $i")
        if (silence && letters > 1) throw PatternException("\"s\" mixed with other letters at $i")
        return cell
    }
    fun beat(): Beat {
        ws()
        if (i < s.length && s[i] == '[') {
            i++
            val cells = mutableListOf(group())
            ws()
            while (i < s.length && s[i] == ',') {
                i++
                cells.add(group())
                ws()
            }
            expect(']')
            if (cells.size > MAX_CELLS) throw PatternException("More than 16 clicks in a beat")
            return cells
        }
        return listOf(group())
    }
    expect('[')
    val beats = mutableListOf(beat())
    ws()
    while (i < s.length && s[i] == ',') {
        i++
        beats.add(beat())
        ws()
    }
    expect(']')
    ws()
    if (i != s.length) throw PatternException("Unexpected \"${s[i]}\" at $i")
    if (beats.size > MAX_BEATS) throw PatternException("More than 16 beats")
    return beats
}

fun tryParse(text: String?): Pattern? = if (text == null) null else try { parsePattern(text) } catch (_: PatternException) { null }

/** Writes the notation again in its one form, so that two equal patterns are the same string. */
fun normalise(text: String): String = formatPattern(parsePattern(text))

val Pattern.beatsPerBar: Int get() = size
/** The main screen's Clicks/beat: every beat the same number; the first beat's when they differ. */
val Pattern.clicksPerBeat: Int get() = firstOrNull()?.size ?: 1
val Pattern.columns: Int get() = sumOf { it.size }

private fun standardBeat(state: BeatState, clicks: Int): Beat {
    if (state == BeatState.Muted) return List(clicks) { 0 }
    return listOf(if (state == BeatState.Accent) A else B) + List(clicks - 1) { C }
}

/** The standard pattern: beat 1 accented, the rest normal, every beat `clicks` cells. */
fun standardPattern(beats: Int = 4, clicks: Int = 1, states: List<BeatState>? = null): Pattern =
    List(beats) { b -> standardBeat(states?.getOrNull(b) ?: if (b == 0) BeatState.Accent else BeatState.Normal, clicks) }

/** A beat's state as the beat lights show it (ME-5): every cell silent is muted; an accent in its
 *  first cell is accented; otherwise normal. */
fun beatState(beat: Beat): BeatState = when {
    beat.all { it == 0 } -> BeatState.Muted
    beat[0] and A != 0 -> BeatState.Accent
    else -> BeatState.Normal
}

fun beatStates(p: Pattern): List<BeatState> = p.map(::beatState)

/** Taps a beat light: accented → normal → muted → accented (ME-5). */
fun cycleBeat(p: Pattern, index: Int): Pattern = p.mapIndexed { b, beat ->
    if (b != index) beat else {
        val next = when (beatState(beat)) {
            BeatState.Accent -> BeatState.Normal
            BeatState.Normal -> BeatState.Muted
            BeatState.Muted -> BeatState.Accent
        }
        standardBeat(next, beat.size)
    }
}

/** Beats per bar: the beats that remain keep their cells, new ones come in normal, with the clicks
 *  of the first beat (ME-5, UI-SPEC §4.1). */
fun setBeats(p: Pattern, n: Int): Pattern {
    val k = p.clicksPerBeat
    return List(n) { b -> if (b < p.size) p[b] else standardBeat(BeatState.Normal, k) }
}

/** Clicks per beat for every beat (ADR-0019): cells whose position still exists keep their sounds,
 *  new cells play the subdivision sound; a muted beat stays silent (standard mode). */
fun setClicks(p: Pattern, k: Int, mode: Mode): Pattern = p.map { beat ->
    if (mode == Mode.Standard) standardBeat(beatState(beat), k)
    else List(k) { s -> if (s < beat.size) beat[s] else C }
}

/** A cell of the rhythm editor: that row's sound on or off in that slot. */
fun toggleCell(p: Pattern, beat: Int, cell: Int, bit: Int): Pattern =
    p.mapIndexed { i, b -> if (i != beat) b else b.mapIndexed { j, c -> if (j == cell) c xor bit else c } }

/** Reset (MO-5): the standard pattern with the same beats and clicks. */
fun resetPattern(p: Pattern): Pattern = standardPattern(p.size, p.clicksPerBeat)

/** The mini-grid's column of a cell: the cells of the beats before it, then its own. */
fun columnOf(pattern: Pattern, beat: Int, cell: Int): Int {
    if (beat < 0 || beat >= pattern.size) return -1
    var n = 0
    for (b in 0 until beat) n += pattern[b].size
    return n + minOf(cell, pattern[beat].size - 1)
}

// ---- Polyrhythm generator (DOMAIN §5.3) ----

private tailrec fun gcd(a: Int, b: Int): Int = if (b == 0) a else gcd(b, a % b)
private fun lcm(a: Int, b: Int): Int = a / gcd(a, b) * b

/** Clicks per beat of a polyrhythm: lcm(A, B, C) ÷ A. */
fun polyClicks(a: Int, b: Int, c: Int?): Int {
    val l = if (c == null) lcm(a, b) else lcm(lcm(a, b), c)
    return l / a
}

fun polyFits(a: Int, b: Int, c: Int?): Boolean = polyClicks(a, b, c) <= MAX_CELLS

fun polyrhythm(a: Int, b: Int, c: Int?): Pattern {
    val k = polyClicks(a, b, c)
    if (k > MAX_CELLS) throw PatternException("Does not fit the grid")
    val total = a * k
    val cells = IntArray(total)
    fun voice(n: Int, bit: Int) { for (i in 0 until n) cells[i * total / n] = cells[i * total / n] or bit }
    voice(a, A)
    voice(b, B)
    if (c != null) voice(c, C)
    return List(a) { beat -> cells.copyOfRange(beat * k, beat * k + k).toList() }
}
