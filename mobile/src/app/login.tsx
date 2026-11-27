import { useMutation } from '@tanstack/react-query'
import { Link, router } from 'expo-router'
import { useState } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native'
import { Button, Field } from '../components/ui'
import { ApiError } from '../lib/api'
import { useAuth } from '../lib/useAuth'
import { colors } from '../theme'

export default function LoginScreen() {
  const { login } = useAuth()
  const [form, setForm] = useState({ login: '', password: '' })
  const submit = useMutation({ mutationFn: () => login(form.login.trim(), form.password), onSuccess: () => router.back() })
  const error = submit.error instanceof ApiError ? submit.error : null

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: colors.white }}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }} keyboardShouldPersistTaps="handled">
        <Field label="Email or mobile number" autoCapitalize="none" autoComplete="username" keyboardType="email-address"
          value={form.login} onChangeText={(v) => setForm({ ...form, login: v })} error={error?.field('login')} />
        <Field label="Password" secureTextEntry autoComplete="current-password" value={form.password}
          onChangeText={(v) => setForm({ ...form, password: v })} error={error?.field('password')} onSubmitEditing={() => submit.mutate()} />
        {error && !error.field('login') && !error.field('password') && <Text style={{ color: colors.danger }}>{error.message}</Text>}
        <Button title="Sign in" onPress={() => submit.mutate()} loading={submit.isPending} disabled={!form.login || !form.password} />
        <Text style={{ color: colors.muted, textAlign: 'center' }}>
          New to Shopatok? <Link href="/register" replace style={{ color: colors.brand, fontWeight: '700' }}>Create an account</Link>
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
