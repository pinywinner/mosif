plugins {
    id("com.android.application") version "8.9.2"
    id("org.jetbrains.kotlin.android") version "2.1.21"
}

android {
    namespace = "com.mosif.app"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.mosif.app"
        minSdk = 26
        targetSdk = 35
        versionCode = 9
        versionName = "2.3.1"
    }

    // מפתח החתימה לא שמור בריפו. הוא מגיע ממשתני סביבה, שב-GitHub Actions
    // נטענים מ-Secrets. בלי המשתנים האלה גרסת release לא נחתמת.
    val keystorePath = System.getenv("MOSIF_KEYSTORE")
    signingConfigs {
        if (keystorePath != null) {
            create("release") {
                storeFile = file(keystorePath)
                storePassword = System.getenv("MOSIF_KEYSTORE_PASSWORD")
                keyAlias = System.getenv("MOSIF_KEY_ALIAS") ?: "mosif"
                keyPassword = System.getenv("MOSIF_KEY_PASSWORD")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfigs.findByName("release")?.let { signingConfig = it }
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

kotlin {
    compilerOptions { jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17) }
}

dependencies {
    implementation("androidx.activity:activity-ktx:1.10.1")
    implementation("androidx.core:core-ktx:1.16.0")
    implementation("androidx.webkit:webkit:1.12.1")
}
