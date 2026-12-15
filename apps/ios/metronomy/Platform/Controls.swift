// What an action of the Controls group does (PREFERENCES §5): the keys and the MIDI inputs both
// come here. The Android Keys.run.

import MetronomyCore

@MainActor
func runControlAction(_ action: ControlAction, app: AppController) {
    switch action {
    case .playStop:
        if app.isLive { app.live.playStop() } else { app.playStop() }
    case .previousItem:
        if app.isLive { app.live.previous() }
    case .nextItem:
        if app.isLive { app.live.next() }
    case .tempoDown5: app.nudge(-5, announceIt: true)
    case .tempoDown1: app.nudge(-1, announceIt: true)
    case .tempoUp1: app.nudge(1, announceIt: true)
    case .tempoUp5: app.nudge(5, announceIt: true)
    case .tapTempo: app.tap()
    case .mute: app.setMuted(!app.s.state.muted)
    }
}
