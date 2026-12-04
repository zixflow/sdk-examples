package com.zixflow.demo

import android.graphics.Color
import android.os.Bundle
import android.widget.Button
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.TextView
import androidx.appcompat.app.AppCompatActivity
import com.zixflow.messaginginapp.ModuleMessagingInApp
import com.zixflow.messaginginapp.gist.data.model.InboxMessage
import com.zixflow.messaginginapp.inbox.NotificationInbox
import com.zixflow.messaginginapp.inbox.NotificationInboxChangeListener
import java.text.SimpleDateFormat
import java.util.Locale

/** Inbox demo built on the data API (NotificationInbox): list, counts, topic filter, state changes. */
class InboxDemoActivity : AppCompatActivity() {
    private val dateFormat = SimpleDateFormat("yyyy-MM-dd HH:mm", Locale.US)
    private lateinit var inbox: NotificationInbox
    private lateinit var messageList: LinearLayout
    private lateinit var counts: TextView
    private lateinit var selectedLabel: TextView
    private lateinit var inboxLog: TextView
    private lateinit var topicInput: EditText

    private var topic: String? = null
    private var selectedQueueId: String? = null
    private var messages: List<InboxMessage> = emptyList()

    private val changeListener = object : NotificationInboxChangeListener {
        override fun onMessagesChanged(messages: List<InboxMessage>) {
            render(messages)
        }
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContentView(R.layout.activity_inbox)

        inbox = ModuleMessagingInApp.instance().inbox()
        messageList = findViewById(R.id.messageList)
        counts = findViewById(R.id.inboxCounts)
        selectedLabel = findViewById(R.id.selectedLabel)
        inboxLog = findViewById(R.id.inboxLog)
        topicInput = findViewById(R.id.topicInput)

        findViewById<Button>(R.id.btnApplyTopic).setOnClickListener {
            topic = topicInput.text.toString().trim().ifEmpty { null }
            DemoLog.add("inbox topic filter = ${topic ?: "(all)"}")
            // The listener is replaced so it is notified with the filtered list.
            inbox.removeChangeListener(changeListener)
            inbox.addChangeListener(changeListener, topic)
        }

        findViewById<Button>(R.id.btnRefresh).setOnClickListener {
            inbox.fetchMessages(topic) { result ->
                result.onSuccess { DemoLog.add("inbox fetched ${it.size} message(s)") }
                    .onFailure { DemoLog.add("inbox fetch failed: ${it.message}") }
            }
        }

        findViewById<Button>(R.id.btnMarkOpened).setOnClickListener {
            selected()?.let { inbox.markMessageOpened(it); DemoLog.add("markMessageOpened ${it.queueId}") }
        }
        findViewById<Button>(R.id.btnMarkUnopened).setOnClickListener {
            selected()?.let { inbox.markMessageUnopened(it); DemoLog.add("markMessageUnopened ${it.queueId}") }
        }
        findViewById<Button>(R.id.btnDelete).setOnClickListener {
            selected()?.let {
                inbox.markMessageDeleted(it)
                DemoLog.add("markMessageDeleted ${it.queueId}")
                selectedQueueId = null
            }
        }
        findViewById<Button>(R.id.btnTrackClick).setOnClickListener {
            selected()?.let {
                inbox.trackMessageClicked(it, actionName = "demo_action", actionValue = "demo://action")
                DemoLog.add("trackMessageClicked ${it.queueId} demo_action")
            }
        }
    }

    override fun onStart() {
        super.onStart()
        // Invoked immediately with the current messages, then on every change.
        inbox.addChangeListener(changeListener, topic)
        DemoLog.onChanged = { inboxLog.text = DemoLog.text() }
        inboxLog.text = DemoLog.text()
    }

    override fun onStop() {
        inbox.removeChangeListener(changeListener)
        DemoLog.onChanged = null
        super.onStop()
    }

    private fun selected(): InboxMessage? {
        val message = messages.firstOrNull { it.queueId == selectedQueueId }
        if (message == null) DemoLog.add("select a message first")
        return message
    }

    private fun render(newMessages: List<InboxMessage>) {
        messages = newMessages
        counts.text = "Total: ${newMessages.size} · Unopened: ${newMessages.count { !it.opened }}" +
            (topic?.let { " · topic=$it" } ?: "")
        selectedLabel.text = selectedQueueId?.let { "Selected: $it" } ?: "Tap a message to select it"

        messageList.removeAllViews()
        if (newMessages.isEmpty()) {
            messageList.addView(TextView(this).apply { text = "(no messages)" })
            return
        }
        newMessages.forEach { message ->
            val row = TextView(this).apply {
                text = "${if (message.opened) "○" else "●"} ${message.type}  topics=${message.topics}\n" +
                    "sent ${dateFormat.format(message.sentAt)} · opened=${message.opened}\n" +
                    "id ${message.queueId}"
                textSize = 13f
                setPadding(16, 16, 16, 16)
                setBackgroundColor(if (message.queueId == selectedQueueId) Color.parseColor("#33007AFF") else Color.TRANSPARENT)
                setOnClickListener {
                    selectedQueueId = message.queueId
                    render(messages)
                }
            }
            messageList.addView(row)
        }
    }
}
