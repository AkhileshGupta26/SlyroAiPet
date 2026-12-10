package expo.modules.slyronative

import android.content.Context

data class SlyroWidgetSnapshot(
  val petName: String,
  val emotion: String,
  val statusMessage: String,
  val weatherText: String,
  val festival: String
)

object SlyroWidgetStore {
  private const val PREFS_NAME = "slyro_widget_prefs"
  private const val KEY_PET_NAME = "pet_name"
  private const val KEY_EMOTION = "emotion"
  private const val KEY_STATUS = "status_message"
  private const val KEY_WEATHER = "weather_text"
  private const val KEY_FESTIVAL = "festival"

  fun save(
    context: Context,
    petName: String?,
    emotion: String?,
    statusMessage: String?,
    weatherText: String?,
    festival: String?
  ) {
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    prefs.edit().apply {
      if (!petName.isNullOrBlank()) putString(KEY_PET_NAME, petName)
      if (!emotion.isNullOrBlank()) putString(KEY_EMOTION, emotion)
      if (!statusMessage.isNullOrBlank()) putString(KEY_STATUS, statusMessage)
      if (!weatherText.isNullOrBlank()) putString(KEY_WEATHER, weatherText)
      if (!festival.isNullOrBlank()) putString(KEY_FESTIVAL, festival)
      apply()
    }
  }

  fun load(context: Context): SlyroWidgetSnapshot {
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    return SlyroWidgetSnapshot(
      petName = prefs.getString(KEY_PET_NAME, "Slyro") ?: "Slyro",
      emotion = prefs.getString(KEY_EMOTION, "idle") ?: "idle",
      statusMessage = prefs.getString(KEY_STATUS, "Floating peacefully on my sky island.")
        ?: "Floating peacefully on my sky island.",
      weatherText = prefs.getString(KEY_WEATHER, "Floating Island Sky") ?: "Floating Island Sky",
      festival = prefs.getString(KEY_FESTIVAL, "none") ?: "none"
    )
  }

  fun emotionSymbol(emotion: String, festival: String): String {
    if (festival == "diwali") return "🪔"
    if (festival == "holi") return "🎨"
    if (festival == "birthday") return "🎂"
    return when (emotion) {
      "love", "shy" -> "💖"
      "angry", "annoyed" -> "💢"
      "sleeping" -> "😴"
      "dizzy" -> "💫"
      "dancing", "playing_music" -> "🎵"
      "casting_magic", "celebrating" -> "🪄"
      "happy", "excited" -> "✨"
      else -> "🔮"
    }
  }
}
