import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:zixflow/messaging_in_app.dart';
import 'package:zixflow/zixflow.dart';

/// Shared state for the In-app messaging and Inbox demo screens.
///
/// The in-app event listener is attached once at startup (after
/// `Zixflow.initialize`) so lifecycle events are captured even while the demo
/// screens are not open.
class InAppDemo {
  InAppDemo._();

  static const int _maxLogLines = 100;

  /// Newest line last. Rendered by both demo screens.
  static final ValueNotifier<List<String>> log = ValueNotifier<List<String>>(
    const [],
  );

  static StreamSubscription<dynamic>? _eventSubscription;

  static void addLog(String message) {
    final h = DateTime.now().toIso8601String().substring(11, 19);
    final lines = [...log.value, '[$h] $message'];
    log.value = lines.length > _maxLogLines
        ? lines.sublist(lines.length - _maxLogLines)
        : lines;
    debugPrint('[ZixflowDemo] $message');
  }

  /// Subscribes to in-app lifecycle events: shown, dismissed, error, action.
  static void subscribe() {
    _eventSubscription?.cancel();
    _eventSubscription = Zixflow.inAppMessaging.subscribeToEventsListener((
      event,
    ) {
      final id = event.message.messageId;
      switch (event.eventType) {
        case EventType.messageShown:
          addLog('in-app shown: $id');
        case EventType.messageDismissed:
          addLog('in-app dismissed: $id');
        case EventType.errorWithMessage:
          addLog('in-app error: $id');
        case EventType.messageActionTaken:
          addLog(
            'in-app action: $id '
            'name="${event.actionName}" value="${event.actionValue}"',
          );
      }
    });
  }
}
