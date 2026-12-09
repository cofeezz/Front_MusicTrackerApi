package expo.modules.musiccapture

import android.content.Intent
import android.provider.Settings
import androidx.core.app.NotificationManagerCompat
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class MusicCaptureModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("MusicCapture")

    Function("isAccessGranted") {
      val context = appContext.reactContext
      context != null && NotificationManagerCompat.getEnabledListenerPackages(context).contains(context.packageName)
    }

    Function("openAccessSettings") {
      val context = appContext.reactContext
      if (context != null) {
        val intent = Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(intent)
      }
    }

    Function("peekListens") {
      val context = appContext.reactContext
      if (context != null) CaptureStore(context).peek() else emptyList<Map<String, Any>>()
    }

    Function("ackListens") { ids: List<String> ->
      val context = appContext.reactContext
      if (context != null) {
        CaptureStore(context).ack(ids)
      }
    }
  }
}
