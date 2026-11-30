@file:OptIn(androidx.compose.material3.ExperimentalMaterial3ExpressiveApi::class)

package com.mosif.app

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.layout.*
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Check
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.StrokeCap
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
    Column(verticalArrangement = Arrangement.spacedBy(18.dp)) {
        Surface(
            modifier = Modifier.fillMaxWidth(), color = colors.primaryContainer,
            shape = RoundedCornerShape(topStart = 80.dp, topEnd = 24.dp, bottomStart = 24.dp, bottomEnd = 80.dp)
        ) {
            Canvas(Modifier.fillMaxWidth().height(168.dp)) {
                val w = size.width
                val h = size.height
                drawCircle(colors.tertiary, h * .18f, Offset(w * .68f, h * .32f))
                for (i in 0..4) {
                    val radius = h * (.4f + i * .22f)
                    drawArc(colors.primary, 180f, 180f, false,
                        topLeft = Offset(w * .28f - radius, h * 1.12f - radius),
                        size = Size(radius * 2, radius * 2),
                        style = Stroke(h * .115f, cap = StrokeCap.Round))
                }
            }
        }
        Text("מה תרצו להוסיף היום?", style = MaterialTheme.typography.displaySmall, fontWeight = FontWeight.Bold)
        Text("בחרו מסלול לימוד, תפילה או חסד, או צרו קבלה משלכם.", style = MaterialTheme.typography.bodyLarge)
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
    Surface(color = colors.primaryContainer, contentColor = colors.onPrimaryContainer,
        shape = MaterialTheme.shapes.extraLarge) {
        Row(Modifier.fillMaxWidth().padding(22.dp), verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp)) {
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text(title, style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.Bold)
                Text(detail, style = MaterialTheme.typography.bodyMedium)
                Text("$logged מתוך $available מסלולים דווחו", style = MaterialTheme.typography.labelLarge)
            }
            Box(Modifier.size(92.dp), contentAlignment = Alignment.Center) {
                CircularWavyProgressIndicator(progress = { progress },
                    modifier = Modifier.fillMaxSize().clearAndSetSemantics {}, waveSpeed = 0.dp,
                    trackColor = colors.onPrimaryContainer.copy(alpha = .16f))
                Text("$logged", style = MaterialTheme.typography.displaySmall)
            }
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
