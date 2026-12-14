import { router } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { BrandBar, Button, LeafMark, Screen } from '@/components/ui';

export default function WelcomeScreen() {
  return (
    <Screen
      top={<BrandBar />}
      title="Funding for community projects"
      subtitle="Follow an award from funding through verification to release."
      footer={
        <>
          <Button title="Join with an invite code" arrow onPress={() => router.push('/join')} />
          <Button title="Sign in" variant="secondary" onPress={() => router.push('/sign-in')} />
        </>
      }>
      <View style={styles.art} accessible accessibilityLabel="Example award of 20 Testnet XLM: funding, verification, release.">
        <View style={styles.orbit} />
        <View style={styles.artHeader}>
          <Text style={styles.eyebrow}>EXAMPLE AWARD</Text>
        </View>
        <View style={styles.receipt}>
          <View style={styles.receiptTop}>
            <View style={styles.mark}><LeafMark size={22} /></View>
            <Text style={styles.receiptLabel}>TESTNET AWARD</Text>
          </View>
          <Text style={styles.receiptTitle}>20 Testnet XLM</Text>
          <View style={styles.receiptLine} />
          <View style={styles.receiptBottom}>
            <Text style={styles.receiptMeta}>Funding</Text><Text style={styles.receiptMeta}>{"\u2192"}</Text><Text style={styles.receiptMeta}>Verification</Text><Text style={styles.receiptMeta}>{"\u2192"}</Text><Text style={styles.receiptMeta}>Release</Text>
          </View>
        </View>
        <View style={styles.artFooter}><Text style={styles.artFooterText}>BUILT ON STELLAR TESTNET</Text><Text style={styles.artFooterText}>✳</Text></View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  art: { minHeight: 270, borderRadius: 24, backgroundColor: '#103e2b', padding: 20, overflow: 'hidden', justifyContent: 'space-between', gap: 16 },
  orbit: { position: 'absolute', width: 260, height: 260, borderRadius: 130, borderWidth: 1, borderColor: '#387453', right: -90, top: -75 },
  artHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  eyebrow: { color: '#c8e8d0', fontSize: 10, fontWeight: '700', letterSpacing: 1.4 },
  receipt: { backgroundColor: '#faf8ef', borderRadius: 16, padding: 18, marginHorizontal: 12, gap: 14, transform: [{ rotate: '-3deg' }] },
  receiptTop: { flexDirection: 'row', alignItems: 'center', gap: 9 },
  mark: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#b4ed45', alignItems: 'center', justifyContent: 'center' },
  receiptLabel: { color: '#385b47', fontSize: 9, fontWeight: '700', letterSpacing: 1 },
  receiptTitle: { color: '#14251d', fontSize: 24, lineHeight: 29, fontWeight: '700' },
  receiptLine: { borderTopWidth: 1, borderColor: '#ccd9c9' },
  receiptBottom: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 },
  receiptMeta: { color: '#385b47', fontSize: 11, fontWeight: '700' },
  artFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  artFooterText: { color: '#c8e8d0', fontSize: 10, fontWeight: '700', letterSpacing: 1 },
});
