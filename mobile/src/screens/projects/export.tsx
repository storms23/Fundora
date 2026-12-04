import { useState } from 'react';
import { Share } from 'react-native';
import { z } from 'zod';

import { Button, Notice } from '@/components/ui';
import { api } from '@/lib/api/client';

const exportSchema = z.object({
  synthetic: z.literal(true),
  network: z.literal('TESTNET'),
  awards: z.array(z.record(z.string(), z.string())),
});

export function ProgramExport({ id }: { id: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const share = async () => {
    setBusy(true);
    setError('');
    try {
      const report = await api(`/api/v1/programs/${id}/export?format=json`, exportSchema);
      await Share.share({ title: 'Fundora Testnet award report', message: JSON.stringify(report, null, 2) });
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not export the report.');
    } finally {
      setBusy(false);
    }
  };

  return <>
    <Button title="Share Testnet award report" variant="secondary" loading={busy} onPress={share} />
    {error ? <Notice tone="danger">{error}</Notice> : null}
  </>;
}
