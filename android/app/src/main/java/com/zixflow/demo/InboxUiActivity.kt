package com.zixflow.demo

import android.os.Bundle
import androidx.appcompat.app.AppCompatActivity
import androidx.compose.ui.platform.ComposeView
import com.zixflow.messaginginbox.NotificationInboxOverlay

/**
 * Hosts the SDK's ready-made inbox UI: a floating bell with an unread badge that opens a message
 * sheet. It only appears once the workspace has the inbox enabled and the user has messages.
 */
class InboxUiActivity : AppCompatActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(ComposeView(this).apply { setContent { NotificationInboxOverlay() } })
    }
}
