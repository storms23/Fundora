import { router } from 'expo-router';
import { useState } from 'react';

import { Button, Field, Notice, Screen } from '@/components/ui';
import { useSession } from '@/hooks/use-session';
import { AuthBar } from '@/screens/onboarding/auth-bar';

export default function SignInScreen() {
  const { signIn } = useSession();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await signIn(username, password);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not sign in.');
    } finally {
      setBusy(false);
      setPassword('');
    }
  };

  return (
    <Screen
      top={<AuthBar />}
      title="Sign in"
      subtitle="Welcome back. Pick up where you left off."
      footer={
        <>
          <Button title="Sign in" arrow onPress={submit} loading={busy} disabled={!username.trim() || !password} />
          <Button title="Have an invite code? Join" variant="link" onPress={() => router.push('/join')} />
        </>
      }>
      {error ? <Notice tone="danger">{error}</Notice> : null}
      <Field
        label="Username"
        value={username}
        onChangeText={setUsername}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="username"
        textContentType="username"
        returnKeyType="next"
      />
      <Field
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={() => username.trim() && password && !busy && submit()}
      />
      <Button title="Forgot password?" variant="link" onPress={() => router.push('/recover')} />
    </Screen>
  );
}
