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
        versionCode = 10
        versionName = "2.4.0"
    }

    // מפתח חתימה קבוע, כדי שגרסה חדשה תותקן מעל הקודמת בלי למחוק נתונים.
    // הוא שמור בריפו בכוונה (פרויקט פתוח, הפצה מ-GitHub בלבד). אפשר להחליף אותו
    // במשתני סביבה MOSIF_KEYSTORE / MOSIF_KEYSTORE_PASSWORD בלי לשנות קוד.
    signingConfigs {
        create("release") {
            storeFile = file(System.getenv("MOSIF_KEYSTORE") ?: "../signing/mosif-release.jks")
            storePassword = System.getenv("MOSIF_KEYSTORE_PASSWORD") ?: "mosif-open-source"
            keyAlias = System.getenv("MOSIF_KEY_ALIAS") ?: "mosif"
            keyPassword = System.getenv("MOSIF_KEY_PASSWORD") ?: "mosif-open-source"
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("release")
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
