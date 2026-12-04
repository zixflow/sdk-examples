package com.zixflow.demo

import android.os.Handler
import android.os.Looper
import android.util.Log
import com.zixflow.messaginginapp.gist.data.model.InboxMessage
import com.zixflow.messaginginapp.type.InAppEventListener
import com.zixflow.messaginginapp.type.InAppMessage
import com.zixflow.messaginginapp.type.InAppMessageError
import com.zixflow.messaginginapp.type.InboxEventListener
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale

/** In-memory log shared by the In-app and Inbox demo screens (newest line last). */
object DemoLog {
    private const val TAG = "ZixflowDemo"
    private const val MAX_LINES = 200

    private val main = Handler(Looper.getMainLooper())
    private val lines = ArrayDeque<String>()
    private val time = SimpleDateFormat("HH:mm:ss", Locale.US)

    /** Called on the main thread whenever a line is added. Set in onStart, clear in onStop. */
    @Volatile
    var onChanged: (() -> Unit)? = null

    fun add(message: String) {
        Log.i(TAG, message)
        main.post {
            lines.addLast("${time.format(Date())}  $message")
            while (lines.size > MAX_LINES) lines.removeFirst()
            onChanged?.invoke()
        }
    }

    fun text(): String = lines.joinToString("\n").ifEmpty { "(no events yet)" }
}

/** Lifecycle of in-app messages (modal, inline, tooltip, floating overlay): shown, dismissed, error, action. */
class DemoInAppEventListener : InAppEventListener {
    override fun messageShown(message: InAppMessage) {
        DemoLog.add("in-app SHOWN  id=${message.messageId} queue=${message.queueId}")
    }

    override fun messageDismissed(message: InAppMessage) {
        DemoLog.add("in-app DISMISSED  id=${message.messageId}")
    }

    override fun errorWithMessage(message: InAppMessage) {
        DemoLog.add("in-app ERROR  id=${message.messageId}")
    }

    override fun errorWithMessage(message: InAppMessage, error: InAppMessageError) {
        DemoLog.add("in-app ERROR  id=${message.messageId} reason=${error.reason} detail=${error.detail}")
    }

    override fun messageActionTaken(message: InAppMessage, actionValue: String, actionName: String) {
        DemoLog.add("in-app ACTION  id=${message.messageId} name=$actionName value=$actionValue")
    }
}

/** Events from the ready-made inbox UI. Returning false lets the SDK run its default handling. */
class DemoInboxEventListener : InboxEventListener {
    override fun messageActionTaken(message: InboxMessage, actionName: String, actionValue: String): Boolean {
        DemoLog.add("inbox ACTION  queue=${message.queueId} name=$actionName value=$actionValue")
        return false
    }

    override fun messageShown(message: InboxMessage) {
        DemoLog.add("inbox SHOWN  queue=${message.queueId} type=${message.type}")
    }

    override fun messageOpened(message: InboxMessage) {
        DemoLog.add("inbox OPENED  queue=${message.queueId}")
    }

    override fun messageDismissed(message: InboxMessage) {
        DemoLog.add("inbox DISMISSED  queue=${message.queueId}")
    }
}
