package expo.modules.musiccapture

class PlayTracker(private val sink: (Capture) -> Unit) {
  private var title: String? = null
  private var artist: String? = null
  private var durationMs = 0L
  private var startedAt = 0L
  private var playedMs = 0L
  private var playingSince = 0L

  @Synchronized
  fun update(newTitle: String?, newArtist: String?, newDuration: Long, playing: Boolean, now: Long) {
    val valid = !newTitle.isNullOrBlank() && !newArtist.isNullOrBlank()
    val same = valid && newTitle == title && newArtist == artist
    if (!same) {
      finish(now)
      if (valid) {
        title = newTitle
        artist = newArtist
      }
    }
    if (!valid) {
      return
    }
    if (newDuration > 0) {
      durationMs = newDuration
    }
    if (playing && playingSince == 0L) {
      playingSince = now
      if (startedAt == 0L) {
        startedAt = now
      }
    } else if (!playing && playingSince != 0L) {
      playedMs += now - playingSince
      playingSince = 0L
    }
  }

  @Synchronized
  fun finish(now: Long) {
    val currentTitle = title
    val currentArtist = artist
    if (currentTitle != null && currentArtist != null) {
      if (playingSince != 0L) {
        playedMs += now - playingSince
        playingSince = 0L
      }
      val seconds = playedMs / 1000
      val needed = if (durationMs > 0) minOf(MIN_SECONDS, durationMs / 1000) else MIN_SECONDS
      if (startedAt != 0L && seconds >= maxOf(1L, needed)) {
        sink(Capture(currentTitle, currentArtist, startedAt, seconds))
      }
    }
    title = null
    artist = null
    durationMs = 0L
    startedAt = 0L
    playedMs = 0L
    playingSince = 0L
  }

  companion object {
    const val MIN_SECONDS = 30L
  }
}
