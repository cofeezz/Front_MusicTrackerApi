package expo.modules.musiccapture

import android.content.ComponentName
import android.media.MediaMetadata
import android.media.session.MediaController
import android.media.session.MediaSessionManager
import android.media.session.PlaybackState
import android.service.notification.NotificationListenerService

class CaptureListenerService : NotificationListenerService() {
  private var manager: MediaSessionManager? = null
  private val controllers = HashMap<String, MediaController>()
  private val callbacks = HashMap<String, MediaController.Callback>()
  private val trackers = HashMap<String, PlayTracker>()
  private lateinit var store: CaptureStore

  private val sessionsListener = MediaSessionManager.OnActiveSessionsChangedListener { list ->
    syncControllers(list ?: emptyList())
  }

  override fun onCreate() {
    super.onCreate()
    store = CaptureStore(this)
  }

  override fun onListenerConnected() {
    super.onListenerConnected()
    val component = ComponentName(this, CaptureListenerService::class.java)
    try {
      val sessionManager = getSystemService(MEDIA_SESSION_SERVICE) as MediaSessionManager
      manager = sessionManager
      sessionManager.addOnActiveSessionsChangedListener(sessionsListener, component)
      syncControllers(sessionManager.getActiveSessions(component))
    } catch (error: SecurityException) {
      manager = null
    }
  }

  override fun onListenerDisconnected() {
    release()
    super.onListenerDisconnected()
  }

  override fun onDestroy() {
    release()
    super.onDestroy()
  }

  private fun syncControllers(list: List<MediaController>) {
    val active = list.map { it.packageName }.toSet()
    for (pkg in controllers.keys.toList()) {
      if (pkg !in active) {
        detach(pkg)
      }
    }
    for (controller in list) {
      val pkg = controller.packageName
      if (pkg == packageName || pkg in IGNORED) {
        continue
      }
      val existing = controllers[pkg]
      if (existing != null && existing.sessionToken == controller.sessionToken) {
        continue
      }
      if (existing != null) {
        detach(pkg)
      }
      val callback = object : MediaController.Callback() {
        override fun onMetadataChanged(metadata: MediaMetadata?) {
          update(pkg, controller)
        }

        override fun onPlaybackStateChanged(state: PlaybackState?) {
          update(pkg, controller)
        }

        override fun onSessionDestroyed() {
          detach(pkg)
        }
      }
      controllers[pkg] = controller
      callbacks[pkg] = callback
      controller.registerCallback(callback)
      update(pkg, controller)
    }
  }

  private fun update(pkg: String, controller: MediaController) {
    val metadata = controller.metadata
    val title = metadata?.getString(MediaMetadata.METADATA_KEY_TITLE)
    val artist = metadata?.getString(MediaMetadata.METADATA_KEY_ARTIST)
      ?: metadata?.getString(MediaMetadata.METADATA_KEY_ALBUM_ARTIST)
    val duration = metadata?.getLong(MediaMetadata.METADATA_KEY_DURATION) ?: 0L
    val playing = controller.playbackState?.state == PlaybackState.STATE_PLAYING
    val tracker = trackers.getOrPut(pkg) { PlayTracker { capture -> store.add(capture) } }
    tracker.update(title, artist, duration, playing, System.currentTimeMillis())
  }

  private fun detach(pkg: String) {
    val controller = controllers.remove(pkg)
    val callback = callbacks.remove(pkg)
    if (controller != null && callback != null) {
      controller.unregisterCallback(callback)
    }
    trackers.remove(pkg)?.finish(System.currentTimeMillis())
  }

  private fun release() {
    manager?.removeOnActiveSessionsChangedListener(sessionsListener)
    manager = null
    for (pkg in controllers.keys.toList()) {
      detach(pkg)
    }
  }

  companion object {
    private val IGNORED = setOf(
      "com.google.android.youtube",
      "com.google.android.apps.youtube.kids",
      "com.netflix.mediaclient",
      "com.amazon.avod.thirdpartyclient",
      "com.disney.disneyplus",
      "tv.twitch.android.app"
    )
  }
}
