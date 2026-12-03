import React, { useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  InlineInAppMessageView,
  Zixflow,
  ZixflowColorScheme,
} from 'zixflow-reactnative';

import { INLINE_ELEMENT_ID } from '../config';
import { addInAppLog } from '../inappDemo';
import { ActionButton } from './ActionButton';
import { InAppLog } from './InAppLog';

type Props = {
  onBack: () => void;
};

const PRESET_ROUTES = ['/home', '/pricing', '/checkout'];

const COLOR_SCHEMES: { label: string; value: ZixflowColorScheme }[] = [
  { label: 'Auto', value: ZixflowColorScheme.Auto },
  { label: 'Light', value: ZixflowColorScheme.Light },
  { label: 'Dark', value: ZixflowColorScheme.Dark },
];

/**
 * In-app messaging demo: page-targeted messages, dismiss, color scheme,
 * anonymous visitor and an inline message placeholder. Lifecycle events are
 * written to the log at the bottom (see `src/inappDemo.ts`).
 */
export function InAppScreen({ onBack }: Readonly<Props>) {
  const [route, setRoute] = useState('/home');

  const sendScreen = async (value: string) => {
    const name = value.trim();
    if (!name) return;
    try {
      // The route is what page-targeted in-app messages are matched against.
      await Zixflow.screen(name);
      addInAppLog(`screen() → ${name}`);
    } catch (error) {
      addInAppLog(`screen() error: ${String(error)}`);
    }
  };

  const dismiss = () => {
    Zixflow.inAppMessaging.dismissMessage();
    addInAppLog('dismissMessage() sent');
  };

  const setColorScheme = (value: ZixflowColorScheme) => {
    Zixflow.inAppMessaging.setColorScheme(value);
    addInAppLog(`setColorScheme(${value})`);
  };

  const identify = async () => {
    await Zixflow.identify({ userId: 'inapp-demo-user' });
    addInAppLog('identify() → inapp-demo-user (identified visitor)');
  };

  const goAnonymous = async () => {
    await Zixflow.clearIdentify();
    addInAppLog('clearIdentify() → anonymous visitor');
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <ActionButton label="Back" onPress={onBack} secondary />
      <Text style={styles.title}>In-app messaging</Text>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Page / route targeting</Text>
        <TextInput
          style={styles.input}
          value={route}
          onChangeText={setRoute}
          autoCapitalize="none"
          autoCorrect={false}
          placeholder="/home"
        />
        <View style={styles.grid}>
          {PRESET_ROUTES.map((preset) => (
            <ActionButton
              key={preset}
              label={preset}
              secondary
              onPress={() => {
                setRoute(preset);
                void sendScreen(preset);
              }}
            />
          ))}
        </View>
        <View style={styles.grid}>
          <ActionButton
            label="Send screen() for route"
            onPress={() => void sendScreen(route)}
          />
          <ActionButton
            label="Dismiss current message"
            onPress={dismiss}
            secondary
          />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Color scheme</Text>
        <Text style={styles.hint}>
          Applies to in-app messages (setColorScheme). The initial value comes
          from `inApp.colorScheme` in src/config.ts.
        </Text>
        <View style={styles.grid}>
          {COLOR_SCHEMES.map(({ label, value }) => (
            <ActionButton
              key={value}
              label={label}
              onPress={() => setColorScheme(value)}
            />
          ))}
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Visitor</Text>
        <Text style={styles.hint}>
          Messages are served to an identified user, or to an anonymous visitor
          when nobody is identified (anonymous broadcasts).
        </Text>
        <View style={styles.grid}>
          <ActionButton label="Identify" onPress={() => void identify()} />
          <ActionButton
            label="Go anonymous"
            onPress={() => void goAnonymous()}
            secondary
          />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Inline message</Text>
        <Text style={styles.hint}>
          Placeholder for element id "{INLINE_ELEMENT_ID}". It collapses until
          an inline message targets this element id.
        </Text>
        <View style={styles.inlineBox}>
          <Text style={styles.inlineLabel}>
            Inline placeholder ({INLINE_ELEMENT_ID})
          </Text>
          <InlineInAppMessageView
            elementId={INLINE_ELEMENT_ID}
            style={styles.inlineView}
            onActionClick={(message, actionValue, actionName) =>
              addInAppLog(
                `inline action: ${message.messageId} name="${actionName}" value="${actionValue}"`,
              )
            }
          />
        </View>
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
  inlineBox: {
    borderWidth: 1,
    borderColor: '#94a3b8',
    borderStyle: 'dashed',
    borderRadius: 8,
    padding: 8,
  },
  inlineLabel: {
    fontSize: 11,
    color: '#64748b',
  },
  inlineView: {
    width: '100%',
  },
});
