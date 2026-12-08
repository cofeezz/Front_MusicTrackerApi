package expo.modules.musiccapture

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.util.UUID

class CaptureStore(context: Context) {
  private val prefs = context.applicationContext.getSharedPreferences(FILE, Context.MODE_PRIVATE)

  fun add(capture: Capture) {
    synchronized(LOCK) {
      val items = read()
      items.put(
        JSONObject()
          .put("id", UUID.randomUUID().toString())
          .put("title", capture.title)
          .put("artist", capture.artist)
          .put("startedAt", capture.startedAt)
          .put("seconds", capture.seconds)
      )
      write(trim(items))
    }
  }

  fun peek(): List<Map<String, Any>> {
    synchronized(LOCK) {
      val items = read()
      val result = ArrayList<Map<String, Any>>()
      for (i in 0 until items.length()) {
        val item = items.getJSONObject(i)
        result.add(
          mapOf(
            "id" to item.getString("id"),
            "title" to item.getString("title"),
            "artist" to item.getString("artist"),
            "startedAt" to item.getLong("startedAt"),
            "seconds" to item.getLong("seconds")
          )
        )
      }
      return result
    }
  }

  fun ack(ids: List<String>) {
    synchronized(LOCK) {
      val items = read()
      val kept = JSONArray()
      for (i in 0 until items.length()) {
        val item = items.getJSONObject(i)
        if (item.getString("id") !in ids) {
          kept.put(item)
        }
      }
      write(kept)
    }
  }

  private fun read(): JSONArray {
    val raw = prefs.getString(KEY, null) ?: return JSONArray()
    return try {
      JSONArray(raw)
    } catch (error: Exception) {
      JSONArray()
    }
  }

  private fun trim(items: JSONArray): JSONArray {
    if (items.length() <= MAX_ITEMS) {
      return items
    }
    val kept = JSONArray()
    for (i in items.length() - MAX_ITEMS until items.length()) {
      kept.put(items.getJSONObject(i))
    }
    return kept
  }

  private fun write(items: JSONArray) {
    prefs.edit().putString(KEY, items.toString()).commit()
  }

  companion object {
    private const val FILE = "music_capture"
    private const val KEY = "listens"
    private const val MAX_ITEMS = 500
    private val LOCK = Any()
  }
}
