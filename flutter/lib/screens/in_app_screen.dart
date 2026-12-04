import 'package:flutter/material.dart';
import 'package:zixflow/zixflow.dart';

import '../config.dart';
import '../inapp_demo.dart';

/// In-app messaging demo: page-targeted messages, dismiss, anonymous visitor
/// and an inline message placeholder. Lifecycle events (shown, dismissed,
/// error, action) are written to the log at the bottom.
class InAppScreen extends StatefulWidget {
  const InAppScreen({super.key});

  @override
  State<InAppScreen> createState() => _InAppScreenState();
}

class _InAppScreenState extends State<InAppScreen> {
  static const _presetRoutes = ['/home', '/pricing', '/checkout'];

  final _routeController = TextEditingController(text: '/home');

  @override
  void dispose() {
    _routeController.dispose();
    super.dispose();
  }

  void _sendScreen(String route) {
    final value = route.trim();
    if (value.isEmpty) return;
    // The route is what page-targeted in-app messages are matched against.
    Zixflow.instance.screen(title: value);
    InAppDemo.addLog('screen() → $value');
  }

  void _dismiss() {
    Zixflow.inAppMessaging.dismissMessage();
    InAppDemo.addLog('dismissMessage() sent');
  }

  void _identify() {
    Zixflow.instance.identify(userId: 'inapp-demo-user');
    InAppDemo.addLog('identify() → inapp-demo-user (identified visitor)');
  }

  void _anonymous() {
    Zixflow.instance.clearIdentify();
    InAppDemo.addLog('clearIdentify() → anonymous visitor');
  }

  @override
  Widget build(BuildContext context) {
    final theme = Theme.of(context);
    return Scaffold(
      appBar: AppBar(title: const Text('In-app messaging')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          if (!AppConfig.enableInApp)
            Padding(
              padding: const EdgeInsets.only(bottom: 12),
              child: Text(
                'In-app is disabled (ENABLE_INAPP=false). Messages will not '
                'be shown.',
                style: TextStyle(color: theme.colorScheme.error),
              ),
            ),
          Text('Page / route targeting', style: theme.textTheme.titleMedium),
          const SizedBox(height: 8),
          TextField(
            controller: _routeController,
            decoration: const InputDecoration(
              labelText: 'Route',
              border: OutlineInputBorder(),
            ),
            autocorrect: false,
            onSubmitted: _sendScreen,
          ),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            children: [
              for (final route in _presetRoutes)
                ActionChip(
                  label: Text(route),
                  onPressed: () {
                    _routeController.text = route;
                    _sendScreen(route);
                  },
                ),
            ],
          ),
          const SizedBox(height: 8),
          ElevatedButton(
            onPressed: () => _sendScreen(_routeController.text),
            child: const Text('Send screen() for route'),
          ),
          const SizedBox(height: 8),
          OutlinedButton(
            onPressed: _dismiss,
            child: const Text('Dismiss current message'),
          ),
          const Divider(height: 32),
          Text('Visitor', style: theme.textTheme.titleMedium),
          const SizedBox(height: 4),
          const Text(
            'Messages are served to an identified user, or to an anonymous '
            'visitor when nobody is identified (anonymous broadcasts).',
          ),
          const SizedBox(height: 8),
          Row(
            children: [
              Expanded(
                child: ElevatedButton(
                  onPressed: _identify,
                  child: const Text('Identify'),
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: OutlinedButton(
                  onPressed: _anonymous,
                  child: const Text('Go anonymous'),
                ),
              ),
            ],
          ),
          const Divider(height: 32),
          Text('Inline message', style: theme.textTheme.titleMedium),
          const SizedBox(height: 4),
          const Text(
            'Placeholder for element id "${AppConfig.inlineElementId}". '
            'It collapses until an inline message targets this element id.',
          ),
          const SizedBox(height: 8),
          Container(
            decoration: BoxDecoration(
              border: Border.all(color: theme.colorScheme.outline),
              borderRadius: BorderRadius.circular(8),
            ),
            padding: const EdgeInsets.all(8),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Inline placeholder (${AppConfig.inlineElementId})',
                  style: theme.textTheme.labelSmall,
                ),
                InlineInAppMessageView(
                  elementId: AppConfig.inlineElementId,
                  onActionClick: (message, actionValue, actionName) {
                    InAppDemo.addLog(
                      'inline action: ${message.messageId} '
                      'name="$actionName" value="$actionValue"',
                    );
                  },
                ),
              ],
            ),
          ),
          const Divider(height: 32),
          Text(
            'Color scheme: the Flutter plugin does not expose an in-app color '
            'scheme setting; messages follow the device appearance.',
            style: theme.textTheme.bodySmall,
          ),
          const SizedBox(height: 16),
          const DemoLogView(),
        ],
      ),
    );
  }
}

/// Visible log of in-app / inbox activity (see [InAppDemo.log]).
class DemoLogView extends StatelessWidget {
  const DemoLogView({super.key});

  @override
  Widget build(BuildContext context) {
    return ValueListenableBuilder<List<String>>(
      valueListenable: InAppDemo.log,
      builder: (context, lines, _) {
        return Container(
          width: double.infinity,
          constraints: const BoxConstraints(minHeight: 120),
          padding: const EdgeInsets.all(12),
          decoration: BoxDecoration(
            color: const Color(0xFF0F172A),
            borderRadius: BorderRadius.circular(8),
          ),
          child: lines.isEmpty
              ? const Text(
                  'Events will appear here…',
                  style: TextStyle(color: Color(0xFF94A3B8), fontSize: 12),
                )
              : Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    for (final line in lines.reversed.take(40))
                      Padding(
                        padding: const EdgeInsets.only(bottom: 4),
                        child: Text(
                          line,
                          style: const TextStyle(
                            color: Color(0xFFE2E8F0),
                            fontSize: 12,
                            fontFamily: 'monospace',
                          ),
                        ),
                      ),
                  ],
                ),
        );
      },
    );
  }
}
