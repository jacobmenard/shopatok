import { useMutation } from '@tanstack/react-query'
import { router } from 'expo-router'
import { useState } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, Text } from 'react-native'
import { Button, Field } from '../components/ui'
import { ApiError } from '../lib/api'
import { useAuth } from '../lib/useAuth'
import { colors } from '../theme'

export default function RegisterScreen() {
  const { register } = useAuth()
  const [form, setForm] = useState({ name: '', email: '', mobile: '', password: '', password_confirmation: '' })
  const submit = useMutation({
    mutationFn: () => register({ ...form, mobile: form.mobile.trim() || undefined }),
    onSuccess: () => router.back(),
  })
  const error = submit.error instanceof ApiError ? submit.error : null
  const set = (key: keyof typeof form) => (value: string) => setForm({ ...form, [key]: value })

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: colors.white }}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 16 }} keyboardShouldPersistTaps="handled">
        <Field label="Full name" autoComplete="name" value={form.name} onChangeText={set('name')} error={error?.field('name')} />
        <Field label="Email" autoCapitalize="none" autoComplete="email" keyboardType="email-address" value={form.email} onChangeText={set('email')} error={error?.field('email')} />
        <Field label="Mobile number" keyboardType="phone-pad" autoComplete="tel" placeholder="09171234567" value={form.mobile} onChangeText={set('mobile')}
          error={error?.field('mobile')} hint="Optional. Lets you sign in with your number." />
        <Field label="Password" secureTextEntry autoComplete="new-password" value={form.password} onChangeText={set('password')} error={error?.field('password')} hint="At least 8 characters." />
        <Field label="Confirm password" secureTextEntry autoComplete="new-password" value={form.password_confirmation} onChangeText={set('password_confirmation')} />
        {error && Object.keys(error.errors).length === 0 && <Text style={{ color: colors.danger }}>{error.message}</Text>}
        <Button title="Create account" onPress={() => submit.mutate()} loading={submit.isPending} />
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
