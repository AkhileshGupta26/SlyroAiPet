package expo.modules.slyronative

import android.Manifest
import android.annotation.SuppressLint
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.ContentUris
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.location.LocationManager
import android.os.Build
import android.provider.AlarmClock
import android.provider.CalendarContract
import android.provider.Settings
import androidx.core.content.ContextCompat
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

class SlyroNativeModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw IllegalStateException("React context unavailable")

  override fun definition() = ModuleDefinition {
    Name("SlyroNative")

    Function("isNativeAvailable") {
      true
    }

    AsyncFunction("getInstalledApps") {
      val pm = context.packageManager
      val mainIntent = Intent(Intent.ACTION_MAIN, null).apply {
        addCategory(Intent.CATEGORY_LAUNCHER)
      }
      val resolved = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
        pm.queryIntentActivities(mainIntent, PackageManager.ResolveInfoFlags.of(0L))
      } else {
        @Suppress("DEPRECATION")
        pm.queryIntentActivities(mainIntent, 0)
      }

      resolved
        .mapNotNull { info ->
          val pkg = info.activityInfo?.packageName ?: return@mapNotNull null
          if (pkg == context.packageName) return@mapNotNull null
          val label = info.loadLabel(pm)?.toString() ?: pkg
          mapOf("packageName" to pkg, "label" to label)
        }
        .distinctBy { it["packageName"] }
        .sortedBy { it["label"]?.lowercase() }
    }

    Function("launchApp") { packageName: String ->
      val launchIntent = context.packageManager.getLaunchIntentForPackage(packageName)
        ?: return@Function false
      launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      context.startActivity(launchIntent)
      true
    }

    Function("setSystemTimer") { seconds: Int, label: String ->
      val intent = Intent(AlarmClock.ACTION_SET_TIMER).apply {
        putExtra(AlarmClock.EXTRA_LENGTH, seconds.coerceAtLeast(1))
        putExtra(AlarmClock.EXTRA_MESSAGE, label.ifBlank { "Slyro Timer" })
        putExtra(AlarmClock.EXTRA_SKIP_UI, false)
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      }
      if (intent.resolveActivity(context.packageManager) != null) {
        context.startActivity(intent)
        true
      } else {
        false
      }
    }

    Function("updateWidgetState") { payload: Map<String, Any?> ->
      SlyroWidgetStore.save(
        context = context,
        petName = payload["petName"] as? String,
        emotion = payload["emotion"] as? String,
        statusMessage = payload["statusMessage"] as? String,
        weatherText = payload["weatherText"] as? String,
        festival = payload["festival"] as? String
      )
      refreshAllSlyroWidgets(context)
      true
    }

    Function("requestPinWidget") { size: String ->
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return@Function false
      val manager = AppWidgetManager.getInstance(context)
      if (!manager.isRequestPinAppWidgetSupported) return@Function false

      val providerClass = when (size.lowercase()) {
        "small" -> SlyroSmallWidgetProvider::class.java
        "medium" -> SlyroMediumWidgetProvider::class.java
        else -> SlyroLargeWidgetProvider::class.java
      }
      val provider = ComponentName(context, providerClass)
      manager.requestPinAppWidget(provider, null, null)
    }

    Function("hasNotificationListenerPermission") {
      SlyroMediaListenerService.hasPermission(context)
    }

    Function("openNotificationListenerSettings") {
      val intent = Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS).apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      }
      context.startActivity(intent)
      true
    }

    Function("getActiveMediaPlayback") {
      SlyroMediaListenerService.getActivePlaybackSnapshot(context)
    }

    AsyncFunction("getUpcomingCalendarEvents") { daysAhead: Int ->
      val granted = ContextCompat.checkSelfPermission(
        context,
        Manifest.permission.READ_CALENDAR
      ) == PackageManager.PERMISSION_GRANTED
      if (!granted) return@AsyncFunction emptyList<Map<String, Any>>()

      val startMs = System.currentTimeMillis() - 86_400_000L
      val endMs = startMs + (daysAhead.coerceIn(1, 30) + 1) * 86_400_000L
      val builder = CalendarContract.Instances.CONTENT_URI.buildUpon()
      ContentUris.appendId(builder, startMs)
      ContentUris.appendId(builder, endMs)

      val projection = arrayOf(
        CalendarContract.Instances.TITLE,
        CalendarContract.Instances.BEGIN
      )
      val results = mutableListOf<Map<String, Any>>()
      val fmt = SimpleDateFormat("MM-dd", Locale.US)

      context.contentResolver.query(
        builder.build(),
        projection,
        null,
        null,
        "${CalendarContract.Instances.BEGIN} ASC"
      )?.use { cursor ->
        val titleCol = cursor.getColumnIndex(CalendarContract.Instances.TITLE)
        val beginCol = cursor.getColumnIndex(CalendarContract.Instances.BEGIN)
        while (cursor.moveToNext() && results.size < 30) {
          val title = if (titleCol >= 0) cursor.getString(titleCol)?.trim() else null
          val beginMs = if (beginCol >= 0) cursor.getLong(beginCol) else 0L
          if (!title.isNullOrEmpty() && beginMs > 0L) {
            results.add(
              mapOf(
                "title" to title,
                "startMs" to beginMs,
                "monthDay" to fmt.format(Date(beginMs))
              )
            )
          }
        }
      }
      results
    }

    @SuppressLint("MissingPermission")
    AsyncFunction("getLastKnownLocation") {
      val hasCoarse = ContextCompat.checkSelfPermission(
        context,
        Manifest.permission.ACCESS_COARSE_LOCATION
      ) == PackageManager.PERMISSION_GRANTED
      val hasFine = ContextCompat.checkSelfPermission(
        context,
        Manifest.permission.ACCESS_FINE_LOCATION
      ) == PackageManager.PERMISSION_GRANTED
      if (!hasCoarse && !hasFine) return@AsyncFunction null

      val lm = context.getSystemService(Context.LOCATION_SERVICE) as? LocationManager
        ?: return@AsyncFunction null
      val providers = listOf(
        LocationManager.GPS_PROVIDER,
        LocationManager.NETWORK_PROVIDER,
        LocationManager.PASSIVE_PROVIDER
      )
      for (provider in providers) {
        val loc = runCatching { lm.getLastKnownLocation(provider) }.getOrNull()
        if (loc != null) {
          return@AsyncFunction mapOf(
            "latitude" to loc.latitude,
            "longitude" to loc.longitude
          )
        }
      }
      null
    }
  }
}
