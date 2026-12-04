import { useState } from 'react';

import { Button, Field, Notice, Screen } from '@/components/ui';
import { useSession } from '@/hooks/use-session';
import { api } from '@/lib/api/client';
import { createdSchema } from '@/lib/api/schemas';
import { Unavailable } from '@/screens/projects/parts';

export default function StaffAccountScreen() {
  const { user } = useSession();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [created, setCreated] = useState('');
  const [error, setError] = useState('');
  if (!user?.is_staff) return <Unavailable />;

  const submit = async () => {
    setBusy(true);
    setCreated('');
    setError('');
    try {
      const requested = username.trim().toLowerCase();
      await api('/api/v1/admin/users', createdSchema, {
        method: 'POST',
        body: { username: requested, temporary_password: password },
      });
      setCreated(requested);
      setUsername('');
      setPassword('');
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not create the account.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen header title="Create an account"
      subtitle="The new user sets a new password at first sign-in."
      footer={<Button title="Create account" onPress={submit} loading={busy} disabled={!username.trim() || !password} />}>
      {error ? <Notice tone="danger">{error}</Notice> : null}
      {created ? <Notice tone="success">{created} can now sign in. For a new sponsor, open Enable a sponsor next.</Notice> : null}
      <Field label="Username" value={username} onChangeText={setUsername}
        autoCapitalize="none" autoCorrect={false} maxLength={64} />
      <Field label="Temporary password" value={password} onChangeText={setPassword}
        secureTextEntry autoComplete="new-password" maxLength={128} />
      <Notice>Use at least 12 characters with uppercase and lowercase letters and a number.</Notice>
    </Screen>
  );
}
