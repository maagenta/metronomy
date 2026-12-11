package uk.coko.forge.metronomy.model

import kotlin.math.pow
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlinx.serialization.json.JsonObject

class PatternTest {
    @Test fun formatsInTheOneForm() {
        assertEquals("[a, [b,c,c], b, s]", normalise(" [A,[b, c ,c],B, s ] "))
    }

    @Test fun refusesWhatTickwaveRefuses() {
        assertNull(tryParse("[]"))
        assertNull(tryParse("[aa]"))
        assertNull(tryParse("[as]"))
        assertNull(tryParse("[a, b"))
        assertNull(tryParse("[" + List(17) { "b" }.joinToString(", ") + "]"))
    }

    @Test fun beatLightsCycle() {
        var p = standardPattern(4, 1)
        p = cycleBeat(p, 0)
        assertEquals(BeatState.Normal, beatState(p[0]))
        p = cycleBeat(p, 0)
        assertEquals(BeatState.Muted, beatState(p[0]))
        p = cycleBeat(p, 0)
        assertEquals(BeatState.Accent, beatState(p[0]))
    }

    @Test fun clicksKeepTheCellsThatRemain() {
        val p = parsePattern("[[a,b,c], b]")
        assertEquals("[[a,b], [b,c]]", formatPattern(setClicks(p, 2, Mode.Advanced)))
        assertEquals("[[a,b,c,c], [b,c,c,c]]", formatPattern(setClicks(p, 4, Mode.Advanced)))
    }

    @Test fun polyrhythmThreeOverFour() {
        assertEquals(3, polyClicks(4, 3, null))
        assertEquals("[[ab,s,s], [a,b,s], [a,s,b], [a,s,s]]", formatPattern(polyrhythm(4, 3, null)))
    }
}

class CodecTest {
    @Test fun clampsAndCountsOnImport() {
        val adj = Adjustments()
        val o = json.parseToJsonElement(
            """{"mode":"Standard","tempo":950000000,"pattern":"[a, b]","countIn":{"enabled":true,"unit":"Beats","n":120},
               "mute":{"randomBars":{"percent":23,"increaseOverSeconds":45}}}""",
        ) as JsonObject
        val p = validatePreset(o, "x", "n", adj)
        assertEquals(TEMPO_ABSOLUTE_MAX, p.tempo)
        assertEquals(99, p.countIn.n)
        assertEquals(25, p.mute.randomBars.percent)
        assertEquals(0, p.mute.randomBars.increaseOverSeconds)
        assertEquals(4, adj.count)
    }

    @Test fun prefsRoundTrip() {
        val prefs = Prefs(maxBpm = 450, accentColor = ColourName.BLUE, notificationRationaleShown = true, keyMapping = mapOf(Action.MUTE to listOf(KeyInput(40, true))))
        assertEquals(prefs, readPrefs(prefs.toJson(), Sounds.SET_IDS))
    }

    @Test fun unknownValuesFallBack() {
        val raw = json.parseToJsonElement("""{"sound_set":"set.nothing","pan":"UP","max_bpm":1234,"tempo_percent_values":[50,100,75,85]}""")
        val prefs = readPrefs(raw, Sounds.SET_IDS)
        assertEquals("woodblock", prefs.soundSet)
        assertEquals(Pan.CENTER, prefs.pan)
        assertEquals(900, prefs.maxBpm)
        assertEquals(listOf(50, 75, 85, 95), prefs.tempoPercentValues)
    }

    @Test fun woodblockIsTheDefaultAndSetsPlayAFifthUpAndAFourthDown() {
        val spec = Sounds.spec(Prefs())
        assertEquals("metronome.woodblock", spec.beat.sound)
        assertEquals(A5_HZ, spec.beat.base, 0.0)
        assertEquals(spec.beat.base, spec.beat.hz, 0.0)
        assertEquals(2.0.pow(7.0 / 12), spec.accent.hz / spec.beat.hz, 1e-4)
        assertEquals(2.0.pow(5.0 / 12), spec.beat.hz / spec.subdivision.hz, 1e-4)
    }

    @Test fun stateRoundTrip() {
        val st = CurrentState(mode = Mode.Advanced, advanced = "[ab, [c,c]]", tempo = 74 * MICRO, loadedPresetId = "id")
        assertEquals(st, readState(st.toJson()))
    }
}

class TapTempoTest {
    private fun steady(t: TapTempo): Double {
        var now = 0.0
        t.tap(now, 300)
        repeat(4) { now += 500; t.tap(now, 300) }
        return now
    }

    @Test fun averagesTheLastIntervals() {
        val t = TapTempo()
        val now = steady(t)
        assertEquals(120, t.tap(now + 500, 300)!!.bpm)
    }

    @Test fun setsAsideOneTapOutOfTime() {
        val t = TapTempo()
        val now = steady(t)
        assertNull(t.tap(now + 700, 300))
        assertEquals(120, t.tap(now + 1200, 300)!!.bpm)
    }

    @Test fun twoTapsThatAgreeStartOver() {
        val t = TapTempo()
        val now = steady(t)
        assertNull(t.tap(now + 300, 300))
        assertEquals(200, t.tap(now + 600, 300)!!.bpm)
    }

    @Test fun aLongGapStartsOver() {
        val t = TapTempo()
        val now = steady(t)
        assertNull(t.tap(now + 2500, 300))
        assertTrue(t.tap(now + 3000, 300)!!.first)
    }
}

class FileTest {
    private val id1 = "3f2a5b1c-0000-4000-8000-000000000001"
    private val id2 = "3f2a5b1c-0000-4000-8000-000000000002"

    @Test fun refusesABrokenReference() {
        val text = """{"format":"metronomy.export","formatVersion":1,"presets":[],"setlists":[{"id":"$id2","name":"S","items":[{"presetId":"$id1"}]}]}"""
        assertEquals(MetronomyFile.Error.Reference, MetronomyFile.stage(text.toByteArray()))
    }

    @Test fun copiesGetNewIdsAndNumberedNames() {
        val text = """{"format":"metronomy.export","formatVersion":1,"presets":[{"id":"$id1","name":"Funk","mode":"Standard","tempo":96000000,"pattern":"[a, b]"}],
            "setlists":[{"id":"$id2","name":"Gig","items":[{"presetId":"$id1"}]}]}"""
        val staged = MetronomyFile.stage(text.toByteArray()) as MetronomyFile.Staged
        val existing = Preset(id1, "Funk", Mode.Standard, 96 * MICRO, "[a, b]")
        val plan = MetronomyFile.plan(staged, listOf(existing), emptyList(), merge = false)
        val p = plan.presets.single()
        assertTrue(p.id != id1)
        assertEquals("Funk (2)", p.name)
        assertEquals(listOf(p.id), plan.setlists.single().presetIds)
    }
}
