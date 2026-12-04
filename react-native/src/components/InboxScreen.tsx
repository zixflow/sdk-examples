import React, { useCallback, useEffect, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  NotificationInboxBellView,
  NotificationInboxView,
  Zixflow,
  type InboxMessage,
} from 'zixflow-reactnative';

import { addInAppLog } from '../inappDemo';
import { ActionButton } from './ActionButton';
import { InAppLog } from './InAppLog';

type Props = {
  onBack: () => void;
};

function preview(message: InboxMessage): string {
  const { title, body, message: text } = message.properties;
  const parts = [title, body ?? text].filter(Boolean).map(String);
  return parts.length > 0
    ? parts.join(' — ')
    : `properties: ${Object.keys(message.properties).join(', ')}`;
}

/**
 * Inbox demo: lists inbox messages (type `basic` / `image` / `cta`) with
 * total / unopened counts, topic filter, mark opened / unopened, delete and
 * track click, plus the SDK's ready-made bell and list UI.
 */
export function InboxScreen({ onBack }: Readonly<Props>) {
  const [messages, setMessages] = useState<InboxMessage[]>([]);
  const [topicInput, setTopicInput] = useState('');
  const [topic, setTopic] = useState<string | undefined>(undefined);
  const [showSdkUi, setShowSdkUi] = useState(false);

  const inbox = Zixflow.inAppMessaging.inbox();

  const load = useCallback(async () => {
    try {
      const result = await Zixflow.inAppMessaging.inbox().getMessages(topic);
      setMessages(result);
      addInAppLog(
        `getMessages(${topic ?? ''}) → ${result.length} message(s)`,
      );
    } catch (error) {
      addInAppLog(`getMessages error: ${String(error)}`);
    }
  }, [topic]);

  useEffect(() => {
    void load();
    // Real-time updates for the current topic filter.
    const subscription = Zixflow.inAppMessaging.inbox().subscribeToMessages(
      {
        onMessagesChanged: (next) => {
          setMessages(next);
          addInAppLog(`inbox changed: ${next.length} message(s)`);
        },
      },
      topic,
    );
    return () => subscription.remove();
  }, [load, topic]);

  const unopened = messages.filter((m) => !m.opened).length;

  const setOpened = (message: InboxMessage, opened: boolean) => {
    if (opened) {
      inbox.markMessageOpened(message);
    } else {
      inbox.markMessageUnopened(message);
    }
    addInAppLog(
      `${opened ? 'markMessageOpened' : 'markMessageUnopened'}: ${message.queueId}`,
    );
  };

  const remove = (message: InboxMessage) => {
    inbox.markMessageDeleted(message);
    addInAppLog(`markMessageDeleted: ${message.queueId}`);
  };

  const trackClick = (message: InboxMessage) => {
    inbox.trackMessageClicked(message, 'demo_action');
    addInAppLog(
      `trackMessageClicked: ${message.queueId} actionName="demo_action"`,
    );
  };

  return (
    <ScrollView
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
    >
      <ActionButton label="Back" onPress={onBack} secondary />
      <Text style={styles.title}>Inbox</Text>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>
          Total: {messages.length} · Unopened: {unopened}
          {topic ? ` · Topic: ${topic}` : ''}
        </Text>
        <TextInput
          style={styles.input}
          value={topicInput}
          onChangeText={setTopicInput}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="Topic filter (empty = all)"
        />
        <View style={styles.grid}>
          <ActionButton
            label="Apply topic"
            onPress={() => setTopic(topicInput.trim() || undefined)}
          />
          <ActionButton label="Reload" onPress={() => void load()} secondary />
        </View>
      </View>

      <View style={styles.section}>
        <View style={styles.row}>
          <Text style={styles.sectionTitle}>SDK inbox UI</Text>
          <Switch value={showSdkUi} onValueChange={setShowSdkUi} />
        </View>
        <Text style={styles.hint}>
          Ready-made bell (with unread badge) and list from the SDK.
        </Text>
        {showSdkUi ? (
          <>
            <NotificationInboxBellView
              style={styles.bell}
              onTap={() => addInAppLog('inbox bell tapped')}
            />
            <NotificationInboxView style={styles.sdkList} />
          </>
        ) : null}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Messages</Text>
        {messages.length === 0 ? (
          <Text style={styles.hint}>No inbox messages.</Text>
        ) : null}
        {messages.map((message) => (
          <View key={message.queueId} style={styles.card}>
            <Text style={styles.cardTitle}>
              {message.type} · {message.opened ? 'opened' : 'unopened'}
            </Text>
            <Text style={styles.cardBody}>{preview(message)}</Text>
            <Text style={styles.hint}>
              topics: {message.topics.length ? message.topics.join(', ') : '-'}
              {'\n'}sent: {new Date(message.sentAt).toLocaleString()}
              {'\n'}id: {message.queueId}
            </Text>
            <View style={styles.grid}>
              <ActionButton
                label={message.opened ? 'Mark unopened' : 'Mark opened'}
                secondary
                onPress={() => setOpened(message, !message.opened)}
              />
              <ActionButton
                label="Track click"
                secondary
                onPress={() => trackClick(message)}
              />
              <ActionButton
                label="Delete"
                secondary
                onPress={() => remove(message)}
              />
            </View>
          </View>
        ))}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Log</Text>
        <InAppLog />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: 20,
    paddingBottom: 40,
    backgroundColor: '#f8fafc',
    flexGrow: 1,
    gap: 12,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#0f172a',
  },
  section: {
    backgroundColor: '#ffffff',
    borderRadius: 10,
    padding: 14,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    gap: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0f172a',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  hint: {
    fontSize: 13,
    color: '#64748b',
    lineHeight: 18,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    justifyContent: 'space-between',
  },
  input: {
    borderWidth: 1,
    borderColor: '#cbd5e1',
    borderRadius: 8,
    padding: 10,
    fontSize: 13,
    color: '#0f172a',
    backgroundColor: '#f8fafc',
  },
  bell: {
    width: 44,
    height: 44,
  },
  sdkList: {
    height: 360,
  },
  card: {
    borderWidth: 1,
    borderColor: '#e2e8f0',
    borderRadius: 8,
    padding: 10,
    gap: 6,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0f172a',
  },
  cardBody: {
    fontSize: 14,
    color: '#0f172a',
  },
});
