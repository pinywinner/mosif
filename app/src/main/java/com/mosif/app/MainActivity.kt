package com.mosif.app

import android.os.Build
import android.os.Bundle
import android.icu.util.HebrewCalendar
import android.icu.text.SimpleDateFormat
import android.icu.util.ULocale
import android.icu.util.TimeZone
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import java.time.LocalDate
import java.time.DayOfWeek
import java.time.temporal.TemporalAdjusters
import java.util.Date
import java.util.UUID

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val store = JournalStore(this)
        setContent {
            CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
                MaterialTheme(
                    colorScheme = if (Build.VERSION.SDK_INT >= 31) dynamicLightColorScheme(LocalContext.current)
                    else lightColorScheme(primary = Color(0xff28634f), primaryContainer = Color(0xffbcecd6))
                ) {
                    Mosif(store)
                }
            }
        }
    }
}

private enum class Screen(val label: String, val symbol: String = "") {
    Welcome("מוסיף"), Catalog("בחירת המסלולים"), Today("היום", "☀"), History("יומן", "▦"),
    Progress("התקדמות", "↗"), Tracks("הקבלות שלי", "✓")
}

private enum class ReportPeriod(val label: String) {
    All("הכול"), Week("השבוע"), Month("החודש העברי"), Year("השנה העברית")
}

private fun hebrewDate(date: LocalDate, pattern: String = "d בMMMM y"): String {
    val zone = TimeZone.getTimeZone("UTC")
    val formatter = SimpleDateFormat(pattern, ULocale("he_IL@calendar=hebrew"))
    formatter.calendar = HebrewCalendar(zone, ULocale("he_IL"))
    formatter.timeZone = zone
    return formatter.format(Date(date.toEpochDay() * 86_400_000 + 43_200_000))
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun Mosif(store: JournalStore) {
    var journal by remember { mutableStateOf(store.load()) }
    var screen by rememberSaveable { mutableStateOf(if (journal.onboarded) Screen.Today else Screen.Welcome) }
    var today by remember { mutableStateOf(LocalDate.now()) }
    LaunchedEffect(Unit) {
        while (true) {
            today = LocalDate.now()
            kotlinx.coroutines.delay(1_000)
        }
    }
    var selectedDate by rememberSaveable { mutableStateOf<String?>(null) }
    var reportPeriod by rememberSaveable { mutableStateOf(ReportPeriod.All) }
    var search by rememberSaveable { mutableStateOf("") }
    var trackEditor by remember { mutableStateOf<Track?>(null) }
    var quantityEditor by remember { mutableStateOf<Pair<Track, LocalDate>?>(null) }
    var calendarVisible by rememberSaveable { mutableStateOf(false) }
    val mainScreens = listOf(Screen.Today, Screen.History, Screen.Progress, Screen.Tracks)

    fun update(next: Journal) {
        store.save(next)
        journal = next
    }

    fun saveTrack(track: Track) {
        val exists = journal.tracks.any { it.id == track.id }
        val tracks = if (exists) journal.tracks.map { if (it.id == track.id) track else it }
            else journal.tracks + track
        update(journal.copy(tracks = tracks))
    }

    Scaffold(
        topBar = { TopAppBar(title = { Text(screen.label) }) },
        bottomBar = {
            if (journal.onboarded) NavigationBar {
                mainScreens.forEach { tab ->
                    NavigationBarItem(
                        selected = screen == tab,
                        onClick = { screen = tab },
                        icon = { Text(tab.symbol) },
                        label = { Text(tab.label) }
                    )
                }
            }
        }
    ) { padding ->
        val date = if (screen == Screen.History) selectedDate?.let(LocalDate::parse) ?: today else today
        val canEdit = editable(date, today)
        val entries = journal.entries.filter { it.date == date }.associateBy { it.trackId }
        LazyColumn(
            modifier = Modifier.fillMaxSize().padding(padding),
            contentPadding = PaddingValues(20.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            when (screen) {
                Screen.Welcome -> item {
                    Summary("בכל יום קצת יותר", "כל מעשה טוב נחשב.")
                    Spacer(Modifier.height(16.dp))
                    Button(onClick = { screen = Screen.Catalog }) { Text("בחירת המסלולים שלי") }
                }
                Screen.Catalog -> {
                    item {
                        OutlinedTextField(
                            search, { search = it }, Modifier.fillMaxWidth(),
                            label = { Text("חיפוש מסלול") }, singleLine = true
                        )
                    }
                    item {
                        OutlinedButton(onClick = {
                            trackEditor = Track(UUID.randomUUID().toString(), "", "אישי")
                        }) { Text("הוספת מסלול אישי") }
                        if (!journal.onboarded) {
                            Button(onClick = {
                                update(journal.copy(onboarded = true))
                                screen = Screen.Today
                            }) { Text("התחלת מעקב מקומי") }
                        }
                    }
                    val matches = catalog.filter { search in it.name || search in it.category }
                    if (matches.isEmpty()) item { Text("לא נמצאו מסלולים") }
                    matches.groupBy { it.category }.forEach { (category, tracks) ->
                        item { Text(category, style = MaterialTheme.typography.titleLarge) }
                        items(tracks, key = { it.id }) { track ->
                            val existing = journal.tracks.find { it.id == track.id }
                            ElevatedCard(Modifier.fillMaxWidth()) {
                                ListItem(
                                    headlineContent = { Text(track.name) },
                                    trailingContent = {
                                        if (existing?.status == Status.Active) Text("נוסף")
                                        else TextButton(onClick = {
                                            saveTrack((existing ?: track).copy(status = Status.Active))
                                        }) { Text("הוספה") }
                                    }
                                )
                            }
                        }
                    }
                }
                Screen.Today, Screen.History -> {
                    item {
                        Summary(hebrewDate(date), date.toString())
                        if (screen == Screen.History) {
                            OutlinedButton(onClick = { calendarVisible = true }) { Text("בחירת תאריך") }
                            if (!canEdit) Text("היסטוריה לצפייה")
                        }
                    }
                    val visible = journal.tracks.filter {
                        entries.containsKey(it.id) || (canEdit && it.status == Status.Active)
                    }
                    if (visible.isEmpty()) item { Text("אין מסלולים להצגה בתאריך הזה") }
                    items(visible, key = { it.id }) { track ->
                        val count = entries[track.id]?.quantity ?: 0
                        ElevatedCard(Modifier.fillMaxWidth()) {
                            ListItem(
                                headlineContent = { Text(track.name) },
                                supportingContent = { Text(track.category) },
                                trailingContent = {
                                    if (canEdit) {
                                        if (track.unit == null) {
                                            FilterChip(
                                                selected = count > 0,
                                                onClick = { update(journal.record(track, date, if (count > 0) 0 else 1, LocalDate.now())) },
                                                label = { Text(if (count > 0) "בוצע" else "סימון") }
                                            )
                                        } else {
                                            TextButton(onClick = { quantityEditor = track to date }) {
                                                Text("$count ${track.unit}")
                                            }
                                        }
                                    } else Text(if (track.unit == null) "בוצע" else "$count ${track.unit}")
                                }
                            )
                        }
                    }
                    if (screen == Screen.Today) item {
                        OutlinedButton(onClick = { screen = Screen.Catalog }) { Text("בחירת מסלולים") }
                    }
                }
                Screen.Progress -> {
                    val matchingEntries = when (reportPeriod) {
                        ReportPeriod.All -> journal.entries
                        ReportPeriod.Week -> {
                            val start = today.with(TemporalAdjusters.previousOrSame(DayOfWeek.SUNDAY))
                            journal.entries.filter { it.date in start..today }
                        }
                        ReportPeriod.Month, ReportPeriod.Year -> {
                            val pattern = if (reportPeriod == ReportPeriod.Month) "M y" else "y"
                            val current = hebrewDate(today, pattern)
                            journal.entries.filter { hebrewDate(it.date, pattern) == current }
                        }
                    }
                    item {
                        Summary("כל מה שהוספתי", "${matchingEntries.size} ביצועים מדווחים")
                        var menu by remember { mutableStateOf(false) }
                        Box {
                            OutlinedButton(onClick = { menu = true }) { Text(reportPeriod.label) }
                            DropdownMenu(menu, onDismissRequest = { menu = false }) {
                                ReportPeriod.entries.forEach { period ->
                                    DropdownMenuItem(text = { Text(period.label) }, onClick = {
                                        reportPeriod = period
                                        menu = false
                                    })
                                }
                            }
                        }
                    }
                    val milestones = listOf(10, 50, 100, 500).filter { it <= journal.entries.size }
                    if (milestones.isNotEmpty()) item { Text("אבני דרך · ${milestones.joinToString(" · ")}") }
                    val grouped = matchingEntries.groupBy { it.trackId }
                    items(journal.tracks.filter { it.id in grouped }, key = { it.id }) { track ->
                        val entriesForTrack = grouped.getValue(track.id)
                        val total = entriesForTrack.sumOf { it.quantity.toLong() }
                        val unit = track.unit ?: "ביצועים"
                        ListItem(
                            headlineContent = { Text(track.name) },
                            supportingContent = { track.goal?.let { Text("יעד מצטבר · $it $unit") } },
                            trailingContent = { Text("$total $unit") }
                        )
                    }
                }
                Screen.Tracks -> {
                    item {
                        Button(onClick = { screen = Screen.Catalog }) { Text("בחירת מסלולים") }
                    }
                    if (journal.tracks.isEmpty()) item { Text("עוד לא בחרת מסלולים") }
                    items(journal.tracks, key = { it.id }) { track ->
                        var menu by remember { mutableStateOf(false) }
                        ElevatedCard(Modifier.fillMaxWidth()) {
                            ListItem(
                                headlineContent = { Text(track.name) },
                                supportingContent = { Text(track.status.label) },
                                trailingContent = {
                                    Box {
                                        TextButton(onClick = { menu = true }) { Text("ניהול") }
                                        DropdownMenu(menu, onDismissRequest = { menu = false }) {
                                            Status.entries.filter { it != track.status }.forEach { status ->
                                                DropdownMenuItem(
                                                    text = { Text(status.label) },
                                                    onClick = { saveTrack(track.copy(status = status)); menu = false }
                                                )
                                            }
                                            DropdownMenuItem(
                                                text = { Text("עריכה") },
                                                onClick = { trackEditor = track; menu = false }
                                            )
                                        }
                                    }
                                }
                            )
                        }
                    }
                }
            }
        }
    }

    trackEditor?.let { track ->
        EditTrack(track, onDismiss = { trackEditor = null }, onSave = {
            saveTrack(it)
            trackEditor = null
        })
    }
    quantityEditor?.let { (track, date) ->
        val initial = journal.entries.find { it.trackId == track.id && it.date == date }?.quantity ?: 0
        var value by remember(track.id, date) { mutableStateOf(initial.toString()) }
        val quantity = value.toIntOrNull()?.takeIf { it >= 0 }
        AlertDialog(
            onDismissRequest = { quantityEditor = null },
            title = { Text(track.name) },
            text = {
                Column {
                    OutlinedTextField(
                        value, { value = it }, label = { Text(track.unit.orEmpty()) },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                        singleLine = true
                    )
                    TextButton(
                        enabled = quantity != null && quantity <= Int.MAX_VALUE - track.step,
                        onClick = { value = (checkNotNull(quantity) + track.step).toString() }
                    ) { Text("הוספת ${track.step}") }
                }
            },
            confirmButton = {
                TextButton(enabled = quantity != null && editable(date, today), onClick = {
                    update(journal.record(track, date, checkNotNull(quantity), LocalDate.now()))
                    quantityEditor = null
                }) { Text("שמירה") }
            },
            dismissButton = { TextButton(onClick = { quantityEditor = null }) { Text("ביטול") } }
        )
    }
    if (calendarVisible) {
        val date = selectedDate?.let(LocalDate::parse) ?: today
        val picker = rememberDatePickerState(
            initialSelectedDateMillis = date.toEpochDay() * 86_400_000,
            selectableDates = object : SelectableDates {
                override fun isSelectableDate(utcTimeMillis: Long) =
                    Math.floorDiv(utcTimeMillis, 86_400_000L) <= today.toEpochDay()
            }
        )
        DatePickerDialog(
            onDismissRequest = { calendarVisible = false },
            confirmButton = {
                TextButton(enabled = picker.selectedDateMillis != null, onClick = {
                    selectedDate = picker.selectedDateMillis?.let {
                        LocalDate.ofEpochDay(Math.floorDiv(it, 86_400_000L)).toString()
                    }
                    calendarVisible = false
                }) { Text("בחירה") }
            }
        ) { DatePicker(picker) }
    }
}

@Composable
private fun Summary(title: String, detail: String) {
    Card(
        modifier = Modifier.fillMaxWidth(),
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primaryContainer)
    ) {
        Column(Modifier.padding(24.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Text(title, style = MaterialTheme.typography.headlineMedium)
            Text(detail, style = MaterialTheme.typography.titleMedium)
        }
    }
}

@Composable
private fun EditTrack(track: Track, onDismiss: () -> Unit, onSave: (Track) -> Unit) {
    var name by rememberSaveable(track.id) { mutableStateOf(track.name) }
    var unit by rememberSaveable(track.id) { mutableStateOf(track.unit.orEmpty()) }
    var goal by rememberSaveable(track.id) { mutableStateOf(track.goal?.toString().orEmpty()) }
    val isNew = track.name.isEmpty()
    val goalValue = goal.toIntOrNull()?.takeIf { it > 0 }
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(if (isNew) "מה אני רוצה להוסיף?" else "עריכת מסלול") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(name, { if (it.length <= 120) name = it }, label = { Text("שם") }, singleLine = true)
                if (isNew) OutlinedTextField(
                    unit, { if (it.length <= 40) unit = it }, label = { Text("יחידת כמות (אופציונלי)") }, singleLine = true
                )
                OutlinedTextField(
                    goal, { goal = it }, label = { Text("יעד מצטבר (אופציונלי)") },
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number), singleLine = true
                )
            }
        },
        confirmButton = {
            TextButton(
                enabled = name.isNotBlank() && (goal.isBlank() || goalValue != null),
                onClick = { onSave(track.copy(name = name.trim(), unit = unit.trim().ifBlank { null }, goal = goalValue)) }
            ) { Text("שמירה") }
        },
        dismissButton = { TextButton(onClick = onDismiss) { Text("ביטול") } }
    )
}
