@file:OptIn(androidx.compose.material3.ExperimentalMaterial3ExpressiveApi::class)

package com.mosif.app

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.layout.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Star
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp

@Composable
internal fun Welcome(onStart: () -> Unit) {
    val colors = MaterialTheme.colorScheme
    Column(verticalArrangement = Arrangement.spacedBy(20.dp)) {
        Surface(
            color = colors.primaryContainer, contentColor = colors.onPrimaryContainer,
            shape = MaterialTheme.shapes.extraLarge, modifier = Modifier.fillMaxWidth(),
        ) {
            Column(Modifier.padding(26.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
                Surface(
                    color = colors.primary, contentColor = colors.onPrimary,
                    shape = MaterialTheme.shapes.medium,
                ) {
                    Icon(Icons.Default.Star, null, Modifier.padding(14.dp).size(28.dp))
                }
                Text("בכל יום\nקצת יותר", style = MaterialTheme.typography.displayMedium, fontWeight = FontWeight.Bold)
                Text("כל מעשה טוב נחשב.", style = MaterialTheme.typography.titleMedium)
            }
        }
        FeatureTile("בחרו מה להוסיף", "מסלולי לימוד, תפילה, חסד או קבלה אישית", colors.secondaryContainer, colors.onSecondaryContainer)
        FeatureTile("ראו מה כבר עשיתם", "סמנו ביומן ועקבו אחר ההתקדמות", colors.tertiaryContainer, colors.onTertiaryContainer)
        PrimaryAction("בחירת המסלולים שלי", onStart)
    }
}

@Composable
internal fun PrimaryAction(label: String, onClick: () -> Unit) {
    Button(
        onClick = onClick,
        shapes = ButtonDefaults.shapes(),
        modifier = Modifier.fillMaxWidth().heightIn(min = 56.dp),
        contentPadding = PaddingValues(horizontal = 20.dp, vertical = 14.dp),
    ) { Text(label, style = MaterialTheme.typography.titleSmall) }
}

@Composable
internal fun FeatureTile(title: String, detail: String, color: Color, contentColor: Color) {
    Surface(
        color = color, contentColor = contentColor,
        shape = MaterialTheme.shapes.large, modifier = Modifier.fillMaxWidth(),
    ) {
        Column(Modifier.padding(horizontal = 20.dp, vertical = 16.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Text(title, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.SemiBold)
            Text(detail, style = MaterialTheme.typography.bodyMedium)
        }
    }
}

@Composable
internal fun DailySummary(title: String, detail: String, logged: Int, available: Int) {
    val colors = MaterialTheme.colorScheme
    val fraction = if (available == 0) 0f else logged.toFloat() / available
    val progress by animateFloatAsState(fraction, MaterialTheme.motionScheme.defaultEffectsSpec(), label = "daily")
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
        if (available > 0) {
            Box(Modifier.size(112.dp), contentAlignment = Alignment.Center) {
                CircularWavyProgressIndicator(
                    progress = { progress },
                    modifier = Modifier.fillMaxSize().clearAndSetSemantics {},
                    waveSpeed = 0.dp,
                    trackColor = colors.surfaceContainerHigh,
                )
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text("$logged מתוך $available", style = MaterialTheme.typography.titleLarge)
                    Text("דווחו היום", style = MaterialTheme.typography.labelMedium)
                }
            }
        }
        Box(Modifier.weight(1f)) {
            FeatureTile(title, detail, colors.primaryContainer, colors.onPrimaryContainer)
        }
    }
}

@Composable
internal fun TrackRow(
    title: String,
    detail: String? = null,
    highlighted: Boolean = false,
    action: @Composable () -> Unit,
) {
    val colors = MaterialTheme.colorScheme
    ListItem(
        headlineContent = { Text(title, fontWeight = FontWeight.Medium) },
        supportingContent = detail?.let { { Text(it) } },
        trailingContent = action,
        colors = ListItemDefaults.colors(containerColor = if (highlighted) colors.secondaryContainer else colors.surfaceContainerLow),
        modifier = Modifier.clip(MaterialTheme.shapes.large)
    )
}

@Composable
internal fun CompletionToggle(done: Boolean, onClick: () -> Unit) {
    FilterChip(
        selected = done, onClick = onClick,
        label = { Text(if (done) "בוצע" else "סימון") },
        leadingIcon = if (done) { { Icon(Icons.Default.Check, null, Modifier.size(18.dp)) } } else null,
        shape = MaterialTheme.shapes.extraLarge,
    )
}
