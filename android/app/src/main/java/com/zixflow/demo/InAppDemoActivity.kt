package com.zixflow.demo

import android.os.Bundle
import android.widget.Button
import android.widget.EditText
import android.widget.RadioGroup
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import com.zixflow.messaginginapp.ModuleMessagingInApp
import com.zixflow.messaginginapp.type.ColorScheme
import com.zixflow.sdk.Zixflow

/** In-app messaging demo: route targeting, dismiss, colour scheme, anonymous visitor, inline view. */
class InAppDemoActivity : AppCompatActivity() {
    private lateinit var visitorValue: TextView
    private lateinit var inAppLog: TextView

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_inapp)

        visitorValue = findViewById(R.id.visitorValue)
        inAppLog = findViewById(R.id.inAppLog)
        findViewById<TextView>(R.id.inAppStatus).text =
            "Environment: ${BuildConfig.INAPP_ENV} · API key ends with …${Config.apiKey.takeLast(6)}"

        val inApp = ModuleMessagingInApp.instance()
        val route = findViewById<EditText>(R.id.routeInput)

        findViewById<Button>(R.id.btnIdentifyUser).setOnClickListener {
            Zixflow.instance().identify(userId = "inapp-demo-user")
            DemoLog.add("identify(inapp-demo-user)")
            refreshVisitor()
        }

        findViewById<Button>(R.id.btnAnonymous).setOnClickListener {
            // Anonymous visitors still receive in-app messages, keyed by the SDK's anonymousId.
            Zixflow.instance().clearIdentify()
            DemoLog.add("clearIdentify() -> anonymous visitor")
            refreshVisitor()
        }

        findViewById<Button>(R.id.btnScreenRoute).setOnClickListener {
            val name = route.text.toString().trim().ifEmpty { "home" }
            // screen() sets the current route, which route-targeted messages match against.
            Zixflow.instance().screen(title = name)
            DemoLog.add("screen($name)")
        }

        findViewById<Button>(R.id.btnDismiss).setOnClickListener {
            inApp.dismissMessage()
            DemoLog.add("dismissMessage()")
        }

        findViewById<RadioGroup>(R.id.colorSchemeGroup).setOnCheckedChangeListener { _, checkedId ->
            val scheme = when (checkedId) {
                R.id.schemeLight -> ColorScheme.LIGHT
                R.id.schemeDark -> ColorScheme.DARK
                else -> ColorScheme.AUTO
            }
            inApp.setColorScheme(scheme)
            DemoLog.add("setColorScheme($scheme)")
        }

        findViewById<Button>(R.id.btnClearLog).setOnClickListener {
            // Only the view; DemoLog keeps its history for the other screens.
            inAppLog.text = ""
        }

        refreshVisitor()
    }

    override fun onStart() {
        super.onStart()
        DemoLog.onChanged = { inAppLog.text = DemoLog.text() }
        inAppLog.text = DemoLog.text()
        refreshVisitor()
    }

    override fun onStop() {
        DemoLog.onChanged = null
        super.onStop()
    }

    private fun refreshVisitor() {
        val sdk = Zixflow.instance()
        visitorValue.text = "userId=${sdk.userId ?: "(none, anonymous)"}\nanonymousId=${sdk.anonymousId}"
    }
}
