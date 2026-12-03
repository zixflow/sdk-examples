import 'dart:async';

import 'package:flutter/material.dart';
import 'package:zixflow/messaging_in_app.dart';
import 'package:zixflow/zixflow.dart';

import '../inapp_demo.dart';
import 'in_app_screen.dart' show DemoLogView;

/// Inbox demo: lists inbox messages (type `basic` / `image` / `cta`), shows
/// total / unopened counts, filters by topic and lets you mark opened /
/// unopened, delete, and track a click on a message action.
///
/// The Flutter plugin has no ready-made inbox UI, so the list is built here
/// from `Zixflow.inAppMessaging.inbox`.
class InboxScreen extends StatefulWidget {
  const InboxScreen({super.key});

  @override
  State<InboxScreen> createState() => _InboxScreenState();
}

class _InboxScreenState extends State<InboxScreen> {
  final _topicController = TextEditingController();
  StreamSubscription<List<InboxMessage>>? _subscription;
  List<InboxMessage> _messages = const [];
  String? _topic;

  NotificationInbox get _inbox => Zixflow.inAppMessaging.inbox;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _subscription?.cancel();
    _topicController.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    _subscription?.cancel();
    // Real-time updates for the current topic filter.
    _subscription = _inbox.messages(topic: _topic).listen((messages) {
      if (!mounted) return;
      setState(() => _messages = messages);
      InAppDemo.addLog('inbox changed: ${messages.length} message(s)');
    });
    try {
      final messages = await _inbox.getMessages(topic: _topic);
      if (!mounted) return;
      setState(() => _messages = messages);
      InAppDemo.addLog(
        'getMessages(${_topic == null ? '' : 'topic: $_topic'}) → '
        '${messages.length} message(s)',
      );
    } catch (e) {
      InAppDemo.addLog('getMessages error: $e');
    }
  }

  void _applyTopic() {
    final value = _topicController.text.trim();
    _topic = value.isEmpty ? null : value;
    _load();
  }

  void _setOpened(InboxMessage message, bool opened) {
    if (opened) {
      _inbox.markMessageOpened(message);
    } else {
      _inbox.markMessageUnopened(message);
    }
    InAppDemo.addLog(
      '${opened ? 'markMessageOpened' : 'markMessageUnopened'}: '
      '${message.queueId}',
    );
  }

  void _delete(InboxMessage message) {
    _inbox.markMessageDeleted(message);
    InAppDemo.addLog('markMessageDeleted: ${message.queueId}');
  }

  void _trackClick(InboxMessage message) {
    _inbox.trackMessageClicked(message, actionName: 'demo_action');
    InAppDemo.addLog(
      'trackMessageClicked: ${message.queueId} actionName="demo_action"',
    );
  }

  String _preview(InboxMessage message) {
    final title = message.properties['title'];
    final body = message.properties['body'] ?? message.properties['message'];
    final parts = [if (title != null) '$title', if (body != null) '$body'];
    return parts.isEmpty
        ? 'properties: ${message.properties.keys.join(', ')}'
        : parts.join(' — ');
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    final unopened = _messages.where((m) => !m.opened).length;
    return Scaffold(
      appBar: AppBar(
        title: const Text('Inbox'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            tooltip: 'Reload',
            onPressed: _load,
          ),
        ],
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Text(
            'Total: ${_messages.length} · Unopened: $unopened'
            '${_topic == null ? '' : ' · Topic: $_topic'}',
            style: theme.textTheme.titleMedium,
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: TextField(
                  controller: _topicController,
                  decoration: const InputDecoration(
                    labelText: 'Topic filter (empty = all)',
                    border: OutlineInputBorder(),
                  ),
                  autocorrect: false,
                  onSubmitted: (_) => _applyTopic(),
                ),
              ),
              const SizedBox(width: 8),
              FilledButton(onPressed: _applyTopic, child: const Text('Apply')),
            ],
          ),
          const SizedBox(height: 12),
          if (_messages.isEmpty)
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 24),
              child: Center(child: Text('No inbox messages.')),
            ),
          for (final message in _messages)
            Card(
              margin: const EdgeInsets.only(bottom: 12),
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Icon(
                          message.opened
                              ? Icons.drafts_outlined
                              : Icons.mark_email_unread,
                          size: 18,
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            '${message.type} · '
                            '${message.opened ? 'opened' : 'unopened'}',
                            style: theme.textTheme.titleSmall,
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 4),
                    Text(_preview(message)),
                    const SizedBox(height: 4),
                    Text(
                      'topics: ${message.topics.isEmpty ? '-' : message.topics.join(', ')}\n'
                      'sent: ${message.sentAt.toLocal()}\n'
                      'id: ${message.queueId}',
                      style: theme.textTheme.bodySmall,
                    ),
                    const SizedBox(height: 8),
                    Wrap(
                      spacing: 8,
                      children: [
                        OutlinedButton(
                          onPressed: () => _setOpened(message, !message.opened),
                          child: Text(
                            message.opened ? 'Mark unopened' : 'Mark opened',
                          ),
                        ),
                        OutlinedButton(
                          onPressed: () => _trackClick(message),
                          child: const Text('Track click'),
                        ),
                        OutlinedButton(
                          onPressed: () => _delete(message),
                          child: const Text('Delete'),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            ),
          const SizedBox(height: 8),
          const DemoLogView(),
        ],
      ),
    );
  }
}
