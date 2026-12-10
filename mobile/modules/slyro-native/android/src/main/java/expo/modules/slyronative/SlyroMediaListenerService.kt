package expo.modules.slyronative

import android.content.ComponentName
import android.content.Context
import android.media.MediaMetadata
import android.media.session.MediaSessionManager
import android.media.session.PlaybackState
import android.provider.Settings
import android.service.notification.NotificationListenerService

class SlyroMediaListenerService : NotificationListenerService() {
  companion object {
    fun hasPermission(context: Context): Boolean {
      val enabled = Settings.Secure.getString(
        context.contentResolver,
        "enabled_notification_listeners"
      ) ?: return false
      val component = ComponentName(context, SlyroMediaListenerService::class.java)
      return enabled.contains(component.flattenToString())
    }

    fun getActivePlaybackSnapshot(context: Context): Map<String, Any?>? {
      if (!hasPermission(context)) return null
      val manager = context.getSystemService(Context.MEDIA_SESSION_SERVICE) as? MediaSessionManager
        ?: return null
      val component = ComponentName(context, SlyroMediaListenerService::class.java)
      val controllers = try {
        manager.getActiveSessions(component)
      } catch (_: SecurityException) {
        return null
      }

      val activeController = controllers.firstOrNull { controller ->
        controller.playbackState?.state == PlaybackState.STATE_PLAYING
      } ?: controllers.firstOrNull() ?: return null

      val meta = activeController.metadata
      val isPlaying = activeController.playbackState?.state == PlaybackState.STATE_PLAYING
      return mapOf(
        "isPlaying" to isPlaying,
        "trackTitle" to (meta?.getString(MediaMetadata.METADATA_KEY_TITLE) ?: "Unknown Track"),
        "artist" to (meta?.getString(MediaMetadata.METADATA_KEY_ARTIST) ?: "Unknown Artist"),
        "packageName" to activeController.packageName
      )
    }
  }
}
