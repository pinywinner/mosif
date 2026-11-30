@file:OptIn(androidx.compose.material3.ExperimentalMaterial3ExpressiveApi::class)

package com.mosif.app

import android.os.Bundle
import android.icu.util.HebrewCalendar
import android.icu.text.SimpleDateFormat
import android.icu.util.ULocale
import android.icu.util.TimeZone
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.enableEdgeToEdge
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.CheckCircle
import androidx.compose.material.icons.filled.DateRange
import androidx.compose.material.icons.filled.Home
import androidx.compose.material.icons.filled.Star
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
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
        enableEdgeToEdge()
        val store = JournalStore(this)
        setContent {
            CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
                MosifTheme { Mosif(store) }
            }
        }
    }
}

private enum class Screen(val label: String, val icon: ImageVector? = null) {
    Settings("הגדרות ונתונים"), Recap("הסיפור החודשי"), Welcome("מוסיף"), Catalog("בחירת המסלולים"), Today("היום", Icons.Default.Home),
    History("יומן", Icons.Default.DateRange), Progress("התקדמות", Icons.Default.Star),
    Tracks("הקבלות שלי", Icons.Default.CheckCircle)
}

private enum class ReportPeriod(val label: String) {
    All("הכול"), Week("השבוע"), Month("החודש העברי"), Year("השנה העברית")
}

internal fun hebrewDate(date: LocalDate, pattern: String = "d בMMMM y"): String {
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
    var catalogOrigin by rememberSaveable { mutableStateOf(Screen.Welcome) }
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

    fun openCatalog() {
        catalogOrigin = screen
        screen = Screen.Catalog
    }

    var settingsOrigin by rememberSaveable { mutableStateOf(Screen.Today) }
    val parent = when (screen) {
        Screen.Catalog -> catalogOrigin
        Screen.Settings -> settingsOrigin
        Screen.Recap -> Screen.Progress
        else -> null
    }
    BackHandler(enabled = parent != null) { parent?.let { screen = it } }
    val colors = MaterialTheme.colorScheme

    Scaffold(
        containerColor = colors.surface,
        topBar = {
            TopAppBar(
                title = { Text(screen.label, style = MaterialTheme.typography.headlineSmall) },
                navigationIcon = {
                    if (parent != null) {
                        FilledTonalIconButton(onClick = { screen = parent }) {
                            Icon(Icons.AutoMirrored.Filled.ArrowBack, "חזרה")
                        }
                    }
                },
                actions = {
                    if (journal.onboarded && screen in mainScreens) {
                        TextButton(onClick = { settingsOrigin = screen; screen = Screen.Settings }) { Text("הגדרות") }
                    }
                },
                colors = TopAppBarDefaults.topAppBarColors(containerColor = colors.surface),
            )
        },
        bottomBar = {
            if (journal.onboarded && screen in mainScreens) ShortNavigationBar(
                containerColor = colors.surfaceContainer,
            ) {
                mainScreens.forEach { tab ->
                    ShortNavigationBarItem(
                        selected = screen == tab,
                        onClick = { screen = tab },
                        icon = { Icon(checkNotNull(tab.icon), null) },
                        label = { Text(tab.label, maxLines = 1) }
                    )
                }
            }
        }
    ) { padding ->
        val motion = MaterialTheme.motionScheme
        AnimatedContent(
            targetState = screen,
            modifier = Modifier.fillMaxSize().padding(padding),
            transitionSpec = {
                fadeIn(animationSpec = motion.defaultEffectsSpec()) togetherWith
                    fadeOut(animationSpec = motion.fastEffectsSpec())
            },
            label = "screen",
        ) { shown ->
            val date = if (shown == Screen.History) selectedDate?.let(LocalDate::parse) ?: today else today
            val canEdit = editable(date, today)
            val entries = journal.entries.filter { it.date == date }.associateBy { it.trackId }
            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(start = 18.dp, end = 18.dp, top = 12.dp, bottom = 24.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                when (shown) {
                    Screen.Settings -> item {
                            DataSettings(journal) {
                                update(Journal())
                                search = ""
                                selectedDate = null
                                screen = Screen.Welcome
                            }
                        }
                    Screen.Recap -> item { MonthlyRecap(journal, today) }
                    Screen.Welcome -> item { Welcome(::openCatalog) }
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
                                PrimaryAction("התחלת מעקב מקומי") {
                                    update(journal.copy(onboarded = true))
                                    screen = Screen.Today
                                }
                            }
                        }
                        val matches = catalog.filter { search in it.name || search in it.category }
                        if (matches.isEmpty()) item { Text("לא נמצאו מסלולים") }
                        matches.groupBy { it.category }.forEach { (category, tracks) ->
                            item { Text(category, style = MaterialTheme.typography.titleLarge) }
                            items(tracks, key = { it.id }) { track ->
                                val existing = journal.tracks.find { it.id == track.id }
                                val added = existing?.status == Status.Active
                                TrackRow(track.name, highlighted = added) {
                                    if (added) Text("נוסף")
                                    else FilledTonalButton(onClick = {
                                        saveTrack((existing ?: track).copy(status = Status.Active))
                                    }) { Text("הוספה") }
                                }
                            }
                        }
                    }
                    Screen.Today, Screen.History -> {
                        val visible = journal.tracks.filter {
                            entries.containsKey(it.id) || (canEdit && it.status == Status.Active)
                        }
                        item {
                            if (shown == Screen.Today) {
                                DailySummary(hebrewDate(date), date.toString(), entries.size, visible.size)
                            } else {
                                FeatureTile(hebrewDate(date), date.toString(), colors.secondaryContainer, colors.onSecondaryContainer)
                                FilledTonalButton(onClick = { calendarVisible = true }) { Text("בחירת תאריך") }
                                if (!canEdit) Text("היסטוריה לצפייה")
                            }
                        }
                        if (visible.isEmpty()) item {
                            FeatureTile(
                                "אין מסלולים להצגה בתאריך הזה",
                                if (shown == Screen.Today) "אפשר לבחור מסלולים ולהתחיל לדווח." else "אפשר לבחור תאריך אחר ביומן.",
                                colors.surfaceContainerLow, colors.onSurface,
                            )
                        }
                        items(visible, key = { it.id }) { track ->
                            val count = entries[track.id]?.quantity ?: 0
                            TrackRow(track.name, track.category, highlighted = count > 0) {
                                if (!canEdit) {
                                    Text(if (track.unit == null) "בוצע" else "$count ${track.unit}")
                                } else if (track.unit == null) {
                                    CompletionToggle(count > 0) {
                                        update(journal.record(track, date, if (count > 0) 0 else 1, LocalDate.now()))
                                    }
                                } else {
                                    FilledTonalButton(onClick = { quantityEditor = track to date }) {
                                        Text("$count ${track.unit}")
                                    }
                                }
                            }
                        }
                        if (shown == Screen.Today) item {
                            PrimaryAction("בחירת מסלולים", ::openCatalog)
                        }
                    }
                    Screen.Progress -> {
                        item { PrimaryAction("הסיפור החודשי שלי") { screen = Screen.Recap } }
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
                            FeatureTile("כל מה שהוספתי", "${matchingEntries.size} ביצועים מדווחים", colors.tertiaryContainer, colors.onTertiaryContainer)
                            var menu by remember { mutableStateOf(false) }
                            Box {
                                FilledTonalButton(onClick = { menu = true }) { Text(reportPeriod.label) }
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
                        if (milestones.isNotEmpty()) item {
                            FeatureTile("אבני דרך", milestones.joinToString(" · "), colors.secondaryContainer, colors.onSecondaryContainer)
                        }
                        val grouped = matchingEntries.groupBy { it.trackId }
                        items(journal.tracks.filter { it.id in grouped }, key = { it.id }) { track ->
                            val entriesForTrack = grouped.getValue(track.id)
                            val total = entriesForTrack.sumOf { it.quantity.toLong() }
                            val unit = track.unit ?: "ביצועים"
                            TrackRow(track.name, track.goal?.let { "יעד מצטבר · $it $unit" }) {
                                Text("$total $unit", style = MaterialTheme.typography.labelLarge)
                            }
                        }
                    }
                    Screen.Tracks -> {
                        item {
                            PrimaryAction("בחירת מסלולים", ::openCatalog)
                        }
                        if (journal.tracks.isEmpty()) item { Text("עוד לא בחרת מסלולים") }
                        items(journal.tracks, key = { it.id }) { track ->
                            var menu by remember { mutableStateOf(false) }
                            TrackRow(track.name, track.status.label) {
                                Box {
                                    FilledTonalButton(onClick = { menu = true }) { Text("ניהול") }
                                    DropdownMenu(menu, onDismissRequest = { menu = false }) {
                                        Status.entries.filter { it != track.status }.forEach { status ->
                                            DropdownMenuItem(
                                                text = { Text(status.label) },
                                                onClick = {
                                                    saveTrack(track.copy(status = status))
                                                    menu = false
                                                }
                                            )
                                        }
                                        DropdownMenuItem(
                                            text = { Text("עריכה") },
                                            onClick = {
                                                trackEditor = track
                                                menu = false
                                            }
                                        )
                                    }
                                }
                            }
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
            shape = MaterialTheme.shapes.extraLarge,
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
            shape = MaterialTheme.shapes.extraLarge,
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
private fun EditTrack(track: Track, onDismiss: () -> Unit, onSave: (Track) -> Unit) {
    var name by rememberSaveable(track.id) { mutableStateOf(track.name) }
    var unit by rememberSaveable(track.id) { mutableStateOf(track.unit.orEmpty()) }
    var goal by rememberSaveable(track.id) { mutableStateOf(track.goal?.toString().orEmpty()) }
    val isNew = track.name.isEmpty()
    val goalValue = goal.toIntOrNull()?.takeIf { it > 0 }
    AlertDialog(
        shape = MaterialTheme.shapes.extraLarge,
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
