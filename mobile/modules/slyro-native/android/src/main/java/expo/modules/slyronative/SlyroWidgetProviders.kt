package expo.modules.slyronative

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.widget.RemoteViews

const val ACTION_WIDGET_PET_TAP = "expo.modules.slyronative.ACTION_WIDGET_PET_TAP"

internal fun buildLaunchAppPendingIntent(context: Context): PendingIntent {
  val launchIntent = context.packageManager.getLaunchIntentForPackage(context.packageName)
    ?: Intent(Intent.ACTION_VIEW, Uri.parse("slyro://"))
  launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
  return PendingIntent.getActivity(
    context,
    101,
    launchIntent,
    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
  )
}

internal fun buildPetTapPendingIntent(context: Context, providerClass: Class<*>): PendingIntent {
  val intent = Intent(context, providerClass).apply {
    action = ACTION_WIDGET_PET_TAP
  }
  return PendingIntent.getBroadcast(
    context,
    202,
    intent,
    PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
  )
}

internal fun refreshAllSlyroWidgets(context: Context) {
  val manager = AppWidgetManager.getInstance(context)
  val providers = listOf(
    SlyroSmallWidgetProvider::class.java to R.layout.slyro_widget_small,
    SlyroMediumWidgetProvider::class.java to R.layout.slyro_widget_medium,
    SlyroLargeWidgetProvider::class.java to R.layout.slyro_widget_large
  )
  val snapshot = SlyroWidgetStore.load(context)
  val symbol = SlyroWidgetStore.emotionSymbol(snapshot.emotion, snapshot.festival)
  val openAppIntent = buildLaunchAppPendingIntent(context)

  for ((providerClass, layoutRes) in providers) {
    val ids = manager.getAppWidgetIds(ComponentName(context, providerClass))
    for (widgetId in ids) {
      val views = RemoteViews(context.packageName, layoutRes)
      views.setTextViewText(R.id.widget_pet_emoji, symbol)
      views.setTextViewText(R.id.widget_pet_name, snapshot.petName)
      views.setTextViewText(R.id.widget_pet_mood, snapshot.emotion.replace('_', ' '))
      views.setOnClickPendingIntent(R.id.widget_root, openAppIntent)

      if (layoutRes != R.layout.slyro_widget_small) {
        views.setTextViewText(R.id.widget_weather_text, snapshot.weatherText)
        views.setOnClickPendingIntent(
          R.id.widget_pet_btn,
          buildPetTapPendingIntent(context, providerClass)
        )
      }
      if (layoutRes == R.layout.slyro_widget_large) {
        views.setTextViewText(R.id.widget_status_text, snapshot.statusMessage)
        views.setOnClickPendingIntent(R.id.widget_talk_btn, openAppIntent)
      }
      manager.updateAppWidget(widgetId, views)
    }
  }
}

open class BaseSlyroWidgetProvider : AppWidgetProvider() {
  override fun onUpdate(
    context: Context,
    appWidgetManager: AppWidgetManager,
    appWidgetIds: IntArray
  ) {
    refreshAllSlyroWidgets(context)
  }

  override fun onReceive(context: Context, intent: Intent) {
    super.onReceive(context, intent)
    if (intent.action == ACTION_WIDGET_PET_TAP) {
      SlyroWidgetStore.save(
        context = context,
        petName = null,
        emotion = "love",
        statusMessage = "Sparkling from your home-screen pet tap!",
        weatherText = null,
        festival = null
      )
      refreshAllSlyroWidgets(context)
    }
  }
}

class SlyroSmallWidgetProvider : BaseSlyroWidgetProvider()
class SlyroMediumWidgetProvider : BaseSlyroWidgetProvider()
class SlyroLargeWidgetProvider : BaseSlyroWidgetProvider()
