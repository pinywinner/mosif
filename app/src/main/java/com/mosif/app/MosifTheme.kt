package com.mosif.app

import android.os.Build
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp

private val lightColors = lightColorScheme(
    primary = Color(0xff155e51), onPrimary = Color.White,
    primaryContainer = Color(0xffb5eedc), onPrimaryContainer = Color(0xff073a31),
    secondary = Color(0xff3e5d77), secondaryContainer = Color(0xffd3e9ff),
    onSecondaryContainer = Color(0xff18394f),
    tertiary = Color(0xff654c79), tertiaryContainer = Color(0xffeedcff),
    onTertiaryContainer = Color(0xff38224c),
    surface = Color(0xfffafbf7), onSurface = Color(0xff192421),
    surfaceContainerLow = Color(0xfff0f4f0), surfaceContainer = Color(0xffe7eeea),
    surfaceContainerHigh = Color(0xffdee8e1), onSurfaceVariant = Color(0xff40514b),
    outline = Color(0xff687a73), outlineVariant = Color(0xffbfcfc6),
)

private val darkColors = darkColorScheme(
    primary = Color(0xff9bd7c5), onPrimary = Color(0xff00382e),
    primaryContainer = Color(0xff0c5144), onPrimaryContainer = Color(0xffb5eedc),
    secondary = Color(0xffaacbe6), secondaryContainer = Color(0xff25465c),
    onSecondaryContainer = Color(0xffd3e9ff),
    tertiary = Color(0xffd6bbeb), tertiaryContainer = Color(0xff513960),
    onTertiaryContainer = Color(0xffeedcff),
    surface = Color(0xff101916), onSurface = Color(0xffe0ebe3),
    surfaceContainerLow = Color(0xff17221e), surfaceContainer = Color(0xff1c2823),
    surfaceContainerHigh = Color(0xff27352f), onSurfaceVariant = Color(0xffbecdc5),
    outline = Color(0xff91a39a), outlineVariant = Color(0xff40534a),
)

@OptIn(ExperimentalMaterial3ExpressiveApi::class)
@Composable
internal fun MosifTheme(content: @Composable () -> Unit) {
    val dark = isSystemInDarkTheme()
    val context = LocalContext.current
    val colors = when {
        Build.VERSION.SDK_INT >= 31 && dark -> dynamicDarkColorScheme(context)
        Build.VERSION.SDK_INT >= 31 -> dynamicLightColorScheme(context)
        dark -> darkColors
        else -> lightColors
    }
    MaterialExpressiveTheme(
        colorScheme = colors,
        motionScheme = MotionScheme.expressive(),
        shapes = Shapes(
            extraSmall = RoundedCornerShape(12.dp),
            small = RoundedCornerShape(16.dp),
            medium = RoundedCornerShape(22.dp),
            large = RoundedCornerShape(28.dp),
            extraLarge = RoundedCornerShape(36.dp),
        ),
        content = content,
    )
}
