package com.mosif.app

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject
import java.time.LocalDate
import java.time.temporal.ChronoUnit

internal enum class Status(val label: String) {
    Active("פעיל"), Paused("מושהה"), Archived("בארכיון")
}

internal data class Track(
    val id: String,
    val name: String,
    val category: String,
    val unit: String? = null,
    val step: Int = 1,
    val status: Status = Status.Active,
    val goal: Int? = null,
)

internal data class Entry(val trackId: String, val date: LocalDate, val quantity: Int)

internal data class Journal(
    val onboarded: Boolean = false,
    val tracks: List<Track> = emptyList(),
    val entries: List<Entry> = emptyList(),
) {
    fun record(track: Track, date: LocalDate, quantity: Int, today: LocalDate): Journal {
        if (track !in tracks || quantity < 0 || (track.unit == null && quantity > 1) ||
            !editable(date, today)) return this
        val otherEntries = entries.filterNot { it.trackId == track.id && it.date == date }
        return copy(entries = if (quantity == 0) otherEntries else otherEntries + Entry(track.id, date, quantity))
    }
}

internal fun editable(date: LocalDate, today: LocalDate) =
    ChronoUnit.DAYS.between(date, today) in 0L..7L

internal class JournalStore(context: Context) {
    private val preferences = context.getSharedPreferences("mosif", Context.MODE_PRIVATE)

    fun load(): Journal {
        val raw = preferences.getString("journal", null) ?: return Journal()
        val root = JSONObject(raw)
        return Journal(
            onboarded = root.getBoolean("onboarded"),
            tracks = root.getJSONArray("tracks").objects().map {
                Track(
                    id = it.getString("id"), name = it.getString("name"),
                    category = it.getString("category"), unit = it.optString("unit").ifBlank { null },
                    step = it.getInt("step"), status = Status.valueOf(it.getString("status")),
                    goal = it.optInt("goal").takeIf { goal -> goal > 0 },
                )
            },
            entries = root.getJSONArray("entries").objects().map {
                Entry(it.getString("id"), LocalDate.parse(it.getString("date")), it.getInt("quantity"))
            },
        )
    }

    fun save(journal: Journal) {
        val root = JSONObject().apply {
            put("onboarded", journal.onboarded)
            put("tracks", JSONArray(journal.tracks.map { track ->
                JSONObject().apply {
                    put("id", track.id)
                    put("name", track.name)
                    put("category", track.category)
                    put("unit", track.unit.orEmpty())
                    put("step", track.step)
                    put("status", track.status.name)
                    put("goal", track.goal ?: 0)
                }
            }))
            put("entries", JSONArray(journal.entries.map { entry ->
                JSONObject().apply {
                    put("id", entry.trackId)
                    put("date", entry.date.toString())
                    put("quantity", entry.quantity)
                }
            }))
        }
        preferences.edit().putString("journal", root.toString()).apply()
    }

    private fun JSONArray.objects() = List(length()) { getJSONObject(it) }
}
