import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
    // Firebase — applies automatically since google-services.json is present.
    id("com.google.gms.google-services")
}

// In-app messaging environment the SDK talks to: PROD (default), DEV or LOCAL.
// Set with `-PzixflowInAppEnv=DEV` or `zixflow.inapp.env=DEV` in local.properties.
val localProperties = Properties().apply {
    rootProject.file("local.properties").takeIf { it.exists() }?.inputStream()?.use { load(it) }
}
val inAppEnv = (
    providers.gradleProperty("zixflowInAppEnv").orNull
        ?: localProperties.getProperty("zixflow.inapp.env")
        ?: "PROD"
    ).trim().uppercase()
require(inAppEnv in listOf("PROD", "DEV", "LOCAL")) {
    "zixflowInAppEnv must be PROD, DEV or LOCAL (was '$inAppEnv')"
}

android {
    namespace = "com.zixflow.demo"
    compileSdk = 36

    defaultConfig {
        // Must match android_client_info.package_name in google-services.json
        // (the real Firebase-registered package) or FCM token registration fails.
        applicationId = "com.company.zixflow"
        minSdk = 21
        targetSdk = 36
        versionCode = 1
        versionName = "1.0.0"

        // Read by the SDK from the manifest (com.zixflow.sdk.inapp.environment).
        manifestPlaceholders["zixflowInAppEnv"] = inAppEnv
        // LOCAL talks to http://localhost:8080, which needs cleartext traffic.
        manifestPlaceholders["usesCleartextTraffic"] = (inAppEnv == "LOCAL").toString()
        buildConfigField("String", "INAPP_ENV", "\"$inAppEnv\"")
    }

    buildFeatures {
        buildConfig = true
        compose = true
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    // Using the locally published SDK build (version "local") which includes the
    // BUG-A12 fix (Zixflow-Delivery-ID/Token casing). Switch back to a published
    // version (e.g. "1.1.3") once the fix ships in a real release.
    implementation("com.zixflow.com.android:datapipelines:local")
    implementation("com.zixflow.com.android:messaging-push-fcm:local")
    implementation("com.zixflow.com.android:location:local")
    implementation("com.zixflow.com.android:messaging-in-app:local")
    // Ready-made inbox UI (bell + message sheet), built with Jetpack Compose.
    implementation("com.zixflow.com.android:messaging-inbox:local")
    implementation(platform("androidx.compose:compose-bom:2025.10.00"))
    implementation("androidx.compose.ui:ui")

    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("com.google.android.material:material:1.12.0")
    implementation("androidx.core:core-ktx:1.15.0")
}
