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

@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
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
    var trackStatus by rememberSaveable { mutableStateOf(Status.Active) }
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

    var recapOrigin by rememberSaveable { mutableStateOf(Screen.Today) }
    var showAllTracks by rememberSaveable { mutableStateOf(false) }
    var category by rememberSaveable { mutableStateOf<String?>(null) }
    var settingsOrigin by rememberSaveable { mutableStateOf(Screen.Today) }
    val parent = when (screen) {
        Screen.Catalog -> catalogOrigin
        Screen.Settings -> settingsOrigin
        Screen.Recap -> recapOrigin
        Screen.History, Screen.Progress, Screen.Tracks -> Screen.Today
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
            if (screen == Screen.Catalog) {
                Surface(color = colors.surfaceContainerLow) {
                    Box(Modifier.navigationBarsPadding().padding(horizontal = 18.dp, vertical = 8.dp)) {
                        val count = journal.tracks.count { it.status == Status.Active }
                        PrimaryAction(if (count == 0) "המשך לבית" else "סיום הבחירה ($count)") {
                            update(journal.copy(onboarded = true))
                            screen = if (catalogOrigin == Screen.Tracks) Screen.Tracks else Screen.Today
                        }
                    }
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
                        }
                        val matches = catalog.filter { search in it.name || search in it.category }
                        if (matches.isEmpty()) item { Text("לא נמצאו מסלולים") }
                        matches.groupBy { it.category }.forEach { (group, tracks) ->
                            val expanded = search.isNotBlank() || category == group
                            item {
                                Surface(onClick = { category = if (category == group) null else group },
                                    enabled = search.isBlank(), shape = MaterialTheme.shapes.medium,
                                    color = colors.secondaryContainer) {
                                    Row(Modifier.fillMaxWidth().padding(16.dp), horizontalArrangement = Arrangement.SpaceBetween) {
                                        Text(group, Modifier.weight(1f), style = MaterialTheme.typography.titleMedium)
                                        Text(if (expanded) "−" else "+")
                                    }
                                }
                            }
                            if (expanded)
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
                                Text(hebrewDate(date), style = MaterialTheme.typography.headlineMedium)
                                TextButton(onClick = { calendarVisible = true }) { Text("בחירת תאריך · $date") }
                                Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                    for (offset in 6 downTo 0) {
                                        val day = today.minusDays(offset.toLong())
                                        Surface(
                                            onClick = { selectedDate = day.toString() },
                                            modifier = Modifier.weight(1f),
                                            color = if (day == date) colors.primary else colors.surfaceContainer,
                                            shape = MaterialTheme.shapes.medium,
                                        ) {
                                            Column(Modifier.padding(vertical = 10.dp),
                                                horizontalAlignment = androidx.compose.ui.Alignment.CenterHorizontally) {
                                                Text(listOf("ב", "ג", "ד", "ה", "ו", "ש", "א")[day.dayOfWeek.ordinal])
                                                Text(day.dayOfMonth.toString(), style = MaterialTheme.typography.titleMedium)
                                            }
                                        }
                                    }
                                }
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
                        if (shown == Screen.Today) {
                            item {
                                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
                                    Text("הדיווח שלי", style = MaterialTheme.typography.titleLarge)
                                    TextButton(onClick = ::openCatalog) { Text("הוספת מסלול") }
                                }
                            }
                            val displayed = if (showAllTracks) visible else visible.take(4)
                            items(displayed.chunked(2)) { pair ->
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    pair.forEach { track ->
                                        val count = entries[track.id]?.quantity ?: 0
                                        Surface(
                                            onClick = {
                                                if (track.unit == null) update(journal.record(track, date, if (count > 0) 0 else 1, LocalDate.now()))
                                                else quantityEditor = track to date
                                            },
                                            modifier = Modifier.weight(1f),
                                            shape = MaterialTheme.shapes.medium,
                                            color = if (count > 0) colors.tertiaryContainer else colors.surfaceContainer,
                                        ) {
                                            Column(Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                                Text(track.name, style = MaterialTheme.typography.titleMedium)
                                                Text(if (track.unit != null) "$count ${track.unit}" else if (count > 0) "✓ בוצע" else "+ סימון",
                                                    style = MaterialTheme.typography.labelLarge)
                                            }
                                        }
                                    }
                                    if (pair.size == 1) Spacer(Modifier.weight(1f))
                                }
                            }
                            if (visible.size > 4) item {
                                TextButton(onClick = { showAllTracks = !showAllTracks }) {
                                    Text(if (showAllTracks) "הצגה מצומצמת" else "כל המסלולים (${visible.size})")
                                }
                            }
                            item { HorizontalDivider() }
                            item {
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    listOf(Screen.History, Screen.Progress).forEach { target ->
                                        FilledTonalButton(modifier = Modifier.weight(1f), onClick = {
                                            if (target == Screen.History) selectedDate = null
                                            screen = target
                                        }) {
                                            Icon(checkNotNull(target.icon), null, Modifier.size(18.dp))
                                            Spacer(Modifier.width(6.dp))
                                            Text(target.label)
                                        }
                                    }
                                }
                                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceEvenly) {
                                    TextButton(onClick = { recapOrigin = Screen.Today; screen = Screen.Recap }) { Text("סיכום החודש") }
                                    TextButton(onClick = { screen = Screen.Tracks }) { Text(Screen.Tracks.label) }
                                }
                            }
                        } else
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
                            Text("כל מה שהוספתי", style = MaterialTheme.typography.titleLarge)
                            Text(matchingEntries.size.toString(), style = MaterialTheme.typography.displayLarge, color = colors.primary)
                            Text("ביצועים מדווחים", style = MaterialTheme.typography.bodyLarge)
                            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                ReportPeriod.entries.forEach { period ->
                                    FilterChip(selected = reportPeriod == period, onClick = { reportPeriod = period },
                                        label = { Text(period.label) })
                                }
                            }
                            HorizontalDivider()
                        }
                        item { TextButton(onClick = { recapOrigin = Screen.Progress; screen = Screen.Recap }) { Text("הסיפור החודשי שלי") } }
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
                        item {
                            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                Status.entries.forEach { status ->
                                    FilterChip(selected = trackStatus == status, onClick = { trackStatus = status },
                                        label = { Text("${status.label} · ${journal.tracks.count { it.status == status }}") })
                                }
                            }
                        }
                        items(journal.tracks.filter { it.status == trackStatus }, key = { it.id }) { track ->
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
