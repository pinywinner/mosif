package com.mosif.app

import android.content.Intent
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.time.LocalDate

@Composable
internal fun MonthlyRecap(journal: Journal, today: LocalDate) {
    val context = LocalContext.current
    val months = remember(journal.entries, today) {
        (listOf(today) + journal.entries.map { it.date }).distinct().sortedDescending()
            .groupBy { hebrewDate(it, "MMMM y") }
    }
    var selected by rememberSaveable { mutableStateOf(hebrewDate(today, "MMMM y")) }
    var choosing by remember { mutableStateOf(false) }
    val dates = months[selected].orEmpty().toSet()
    val entries = journal.entries.filter { it.date in dates }
    val totals = entries.groupBy { it.trackId }
    val summary = if (entries.isEmpty()) "כאן יופיעו המעשים שיתווספו החודש." else
        "${entries.size} דיווחים לאורך ${entries.distinctBy { it.date }.size} ימים"
    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        Box {
            FilledTonalButton(onClick = { choosing = true }) { Text("בחירת חודש") }
            DropdownMenu(choosing, { choosing = false }) {
                months.keys.forEach { month ->
                    DropdownMenuItem(text = { Text(month) }, onClick = { selected = month; choosing = false })
                }
            }
        }
        FeatureTile(selected, summary, MaterialTheme.colorScheme.tertiaryContainer, MaterialTheme.colorScheme.onTertiaryContainer)
        journal.tracks.filter { it.id in totals }.forEach { track ->
            val count = totals.getValue(track.id).sumOf { it.quantity.toLong() }
            TrackRow(track.name, track.category) { Text("$count ${track.unit ?: "פעמים"}") }
        }
        if (entries.isNotEmpty()) PrimaryAction("שיתוף סיכום החודש") {
            val intent = Intent(Intent.ACTION_SEND).setType("text/plain")
                .putExtra(Intent.EXTRA_TEXT, "מוסיף · $selected\n$summary")
            context.startActivity(Intent.createChooser(intent, "שיתוף סיכום החודש"))
        }
    }
}

@Composable
internal fun DataSettings(journal: Journal) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var message by rememberSaveable { mutableStateOf("") }
    val export = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("text/csv")) { uri ->
        if (uri != null) scope.launch {
            message = try {
                withContext(Dispatchers.IO) {
                    val tracks = journal.tracks.associateBy { it.id }
                    (context.contentResolver.openOutputStream(uri, "wt") ?: throw java.io.IOException()).bufferedWriter().use { writer ->
                        writer.write("\uFEFFתאריך,מסלול,כמות,יחידה\r\n")
                        journal.entries.sortedBy { it.date }.forEach { entry ->
                            val track = tracks.getValue(entry.trackId)
                            val fields = listOf(entry.date.toString(), track.name, entry.quantity.toString(), track.unit ?: "ביצוע")
                            writer.write(fields.joinToString(",") { field ->
                                val safe = if (field.trimStart().firstOrNull() in listOf('=', '+', '-', '@')) "'$field" else field
                                "\"" + safe.replace("\"", "\"\"") + "\""
                            })
                            writer.write("\r\n")
                        }
                    }
                }
                "קובץ הנתונים נשמר"
            } catch (error: java.io.IOException) { "השמירה נכשלה. אפשר לבחור מיקום אחר." }
              catch (error: SecurityException) { "אין הרשאה לשמור במיקום הזה." }
        }
    }
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        FeatureTile("הנתונים שלי", "היומן נשמר במכשיר הזה. אפשר לשמור עותק של הדיווחים כגיליון נתונים.",
            MaterialTheme.colorScheme.secondaryContainer, MaterialTheme.colorScheme.onSecondaryContainer)
        PrimaryAction("ייצוא דיווחים ל־CSV") { export.launch("mosif-${LocalDate.now()}.csv") }
        if (message.isNotEmpty()) Text(message)
    }
}
