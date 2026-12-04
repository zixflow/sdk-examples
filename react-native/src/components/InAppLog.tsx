import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useInAppLog } from '../inappDemo';

/** Visible log of in-app / inbox activity (newest first). */
export function InAppLog() {
  const lines = useInAppLog();
  return (
    <View style={styles.logBox}>
      {lines.length === 0 ? (
        <Text style={styles.logEmpty}>Events will appear here…</Text>
      ) : (
        lines
          .slice(-40)
          .reverse()
          .map((line, index) => (
            <Text key={`${line}-${index}`} style={styles.logLine}>
              {line}
            </Text>
          ))
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  logBox: {
    backgroundColor: '#0f172a',
    borderRadius: 8,
    padding: 12,
    minHeight: 120,
  },
  logEmpty: {
    color: '#94a3b8',
    fontSize: 13,
  },
  logLine: {
    color: '#e2e8f0',
    fontSize: 12,
    fontFamily: 'Menlo',
    marginBottom: 4,
  },
});
