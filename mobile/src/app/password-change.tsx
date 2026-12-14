import { useState } from 'react';

import { Button, Field, Notice, Screen } from '@/components/ui';
import { useSession } from '@/hooks/use-session';
import { api } from '@/lib/api/client';
import { passwordChangedSchema } from '@/lib/api/schemas';
import { AuthBar } from '@/screens/onboarding/auth-bar';

export default function PasswordChangeScreen() {
  const { adopt, signOut } = useSession();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ready = !!currentPassword && newPassword.length >= 8 && newPassword === confirmation;

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const tokens = await api('/api/v1/session/password', passwordChangedSchema, {
        method: 'POST',
        body: { current_password: currentPassword, new_password: newPassword, confirm_password: confirmation },
      });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmation('');
      await adopt(tokens);
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not change your password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen
      top={<AuthBar />}
      title="Set a new password"
      subtitle="Choose a new password to finish setting up your account."
      footer={
        <>
          <Button title="Save password" arrow onPress={submit} loading={busy} disabled={!ready} />
          <Button title="Sign out" variant="link" disabled={busy} onPress={() => void signOut()} />
        </>
      }>
      {error ? <Notice tone="danger">{error}</Notice> : null}
      <Field label="Current password" value={currentPassword} onChangeText={setCurrentPassword}
        secureTextEntry autoComplete="current-password" maxLength={128} />
      <Field label="New password (at least 8 characters)" value={newPassword} onChangeText={setNewPassword}
        secureTextEntry autoComplete="new-password" maxLength={128} />
      <Field label="Confirm new password" value={confirmation} onChangeText={setConfirmation}
        secureTextEntry autoComplete="new-password" maxLength={128} />
      {confirmation && newPassword !== confirmation ? <Notice>Both new passwords must match.</Notice> : null}
    </Screen>
  );
}
