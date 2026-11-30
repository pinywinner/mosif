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
internal fun DataSettings(journal: Journal, onErase: () -> Unit) {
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
    var confirmErase by rememberSaveable { mutableStateOf(false) }
    val pdf = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("application/pdf")) { uri ->
        if (uri != null) scope.launch {
            message = try {
                withContext(Dispatchers.IO) {
                    (context.contentResolver.openOutputStream(uri, "wt") ?: throw java.io.IOException()).use {
                        writeJournalPdf(journal, it)
                    }
                }
                "דוח ה־PDF נשמר"
            } catch (error: java.io.IOException) { "שמירת הדוח נכשלה. אפשר לבחור מיקום אחר." }
              catch (error: SecurityException) { "אין הרשאה לשמור במיקום הזה." }
        }
    }
    if (confirmErase) AlertDialog(
        onDismissRequest = { confirmErase = false },
        title = { Text("למחוק את היומן מהמכשיר?") },
        text = { Text("כל המסלולים והדיווחים השמורים כאן יימחקו. הפעולה סופית.") },
        confirmButton = { TextButton(onClick = { confirmErase = false; onErase() }) { Text("מחיקת היומן") } },
        dismissButton = { TextButton(onClick = { confirmErase = false }) { Text("ביטול") } },
    )
    Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
        FeatureTile("הנתונים שלי", "היומן נשמר במכשיר הזה. אפשר לשמור עותק של הדיווחים כגיליון נתונים.",
            MaterialTheme.colorScheme.secondaryContainer, MaterialTheme.colorScheme.onSecondaryContainer)
        PrimaryAction("ייצוא דיווחים ל־CSV") { export.launch("mosif-${LocalDate.now()}.csv") }
        FilledTonalButton(onClick = { pdf.launch("mosif-${LocalDate.now()}.pdf") }) { Text("שמירת דוח PDF") }
        OutlinedButton(onClick = { confirmErase = true }) { Text("מחיקת נתונים מהמכשיר", color = MaterialTheme.colorScheme.error) }
        if (message.isNotEmpty()) Text(message)
    }
}

private fun writeJournalPdf(journal: Journal, output: java.io.OutputStream) {
    val tracks = journal.tracks.associateBy { it.id }
    val document = android.graphics.pdf.PdfDocument()
    try {
        var number = 0
        fun newPage() = document.startPage(
            android.graphics.pdf.PdfDocument.PageInfo.Builder(595, 842, ++number).create()
        )
        var page = newPage()
        var y = 40
        val paint = android.text.TextPaint(android.graphics.Paint.ANTI_ALIAS_FLAG)
        fun paragraph(value: String, size: Float) {
            paint.textSize = size
            val layout = android.text.StaticLayout.Builder.obtain(value, 0, value.length, paint, 515)
                .setTextDirection(android.text.TextDirectionHeuristics.RTL)
                .setAlignment(android.text.Layout.Alignment.ALIGN_NORMAL).build()
            if (y + layout.height > 802) {
                document.finishPage(page)
                page = newPage()
                y = 40
            }
            page.canvas.save()
            page.canvas.translate(40f, y.toFloat())
            layout.draw(page.canvas)
            page.canvas.restore()
            y += layout.height + 9
        }
        paragraph("מוסיף · דוח היומן", 24f)
        paragraph("${journal.entries.size} דיווחים", 15f)
        journal.entries.sortedByDescending { it.date }.forEach { entry ->
            val track = tracks.getValue(entry.trackId)
            val detail = track.unit?.let { "${entry.quantity} $it" } ?: "בוצע"
            paragraph("${entry.date} · ${track.name} · $detail", 13f)
        }
        document.finishPage(page)
        document.writeTo(output)
    } finally {
        document.close()
    }
}
