import Ionicons from '@expo/vector-icons/Ionicons'
import type { ReactNode } from 'react'
import {
  ActivityIndicator,
  Image,
  Pressable,
  type PressableProps,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native'
import { initials } from '../lib/format'
import { colors, radius } from '../theme'

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'dark' | 'danger'

export function Button({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  style,
  accessibilityLabel,
}: {
  title: string
  onPress: () => void
  variant?: ButtonVariant
  loading?: boolean
  disabled?: boolean
  style?: StyleProp<ViewStyle>
  accessibilityLabel?: string
}) {
  const inactive = disabled || loading
  const palette = {
    primary: { bg: colors.brand, fg: colors.white, border: colors.brand },
    secondary: { bg: colors.white, fg: colors.brand, border: colors.brand },
    ghost: { bg: colors.surface, fg: colors.ink, border: colors.surface },
    dark: { bg: colors.ink, fg: colors.white, border: colors.ink },
    danger: { bg: colors.white, fg: colors.danger, border: '#FCA5A5' },
  }[variant]

  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: inactive, busy: loading }}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: inactive && variant === 'primary' ? colors.disabled : palette.bg, borderColor: inactive && variant === 'primary' ? colors.disabled : palette.border },
        pressed && { opacity: 0.85 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'primary' || variant === 'dark' ? colors.white : colors.brand} />
      ) : (
        <Text style={[styles.buttonText, { color: inactive && variant === 'primary' ? colors.muted : palette.fg }]}>{title}</Text>
      )}
    </Pressable>
  )
}

export function Loading() {
  return (
    <View style={styles.center} accessibilityLabel="Loading">
      <ActivityIndicator size="large" color={colors.brand} />
    </View>
  )
}

export function ErrorView({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <View style={[styles.center, { gap: 12 }]} accessibilityRole="alert">
      <Text style={styles.title}>Something went wrong</Text>
      <Text style={styles.mutedCenter}>{message}</Text>
      {onRetry && <Button title="Try again" variant="secondary" onPress={onRetry} />}
    </View>
  )
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <View style={[styles.center, { gap: 8 }]}>
      <Text style={styles.title}>{title}</Text>
      {typeof children === 'string' ? <Text style={styles.mutedCenter}>{children}</Text> : children}
    </View>
  )
}

export function Avatar({ name, url, size = 40 }: { name: string; url?: string | null; size?: number }) {
  if (url) return <Image source={{ uri: url }} style={{ width: size, height: size, borderRadius: size / 2 }} accessibilityIgnoresInvertColors />
  return (
    <View style={[styles.avatar, { width: size, height: size, borderRadius: size / 2 }]} importantForAccessibility="no-hide-descendants">
      <Text style={{ color: colors.brandDark, fontWeight: '800', fontSize: Math.round(size * 0.35) }}>{initials(name)}</Text>
    </View>
  )
}

export function Photo({ url, style, label }: { url?: string | null; style?: StyleProp<ViewStyle>; label: string }) {
  if (url) {
    return (
      <View style={[styles.photoBox, style]}>
        <Image source={{ uri: url }} style={StyleSheet.absoluteFill} resizeMode="cover" accessibilityLabel={label} />
      </View>
    )
  }
  return (
    <View style={[styles.photoBox, styles.photoPlaceholder, style]} accessibilityLabel={label} accessible>
      <Ionicons name="image-outline" size={32} color={colors.muted} />
    </View>
  )
}

export function Stars({ value, size = 14 }: { value: number; size?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap: 1 }} accessible accessibilityLabel={`${value.toFixed(1)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Ionicons key={n} name={value >= n - 0.25 ? 'star' : 'star-outline'} size={size} color={value >= n - 0.25 ? colors.star : '#A8A29E'} />
      ))}
    </View>
  )
}

export function Pill({ label, tone = 'neutral' }: { label: string; tone?: 'neutral' | 'brand' | 'success' | 'info' | 'warning' | 'danger' }) {
  const tones = {
    neutral: [colors.surface, colors.ink],
    brand: [colors.brandSoft, colors.brandDark],
    success: [colors.successSoft, '#14532D'],
    info: ['#DBEAFE', '#1E3A8A'],
    warning: ['#FEF9C3', '#713F12'],
    danger: [colors.dangerSoft, colors.danger],
  }[tone]
  return (
    <View style={[styles.pill, { backgroundColor: tones[0] }]}>
      <Text style={[styles.pillText, { color: tones[1] }]}>{label}</Text>
    </View>
  )
}

export function Chip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      style={[styles.chip, active && styles.chipActive]}
    >
      <Text style={[styles.chipText, active && { color: colors.white }]}>{label}</Text>
    </Pressable>
  )
}

export function Field({ label, error, hint, ...props }: TextInputProps & { label: string; error?: string; hint?: string }) {
  return (
    <View style={{ gap: 6 }}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor="#78716C"
        style={[styles.input, !!error && { borderColor: colors.danger }, props.multiline && { height: 110, paddingTop: 12, textAlignVertical: 'top' }]}
        {...props}
      />
      {error ? <Text style={styles.error}>{error}</Text> : hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  )
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>
}

export function IconButton({ icon, label, onPress, color = colors.ink, ...props }: Omit<PressableProps, 'children'> & {
  icon: keyof typeof Ionicons.glyphMap
  label: string
  color?: string
}) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={6} style={styles.iconButton} {...props}>
      <Ionicons name={icon} size={22} color={color} />
    </Pressable>
  )
}

export const styles = StyleSheet.create({
  button: { minHeight: 48, borderRadius: radius.pill, borderWidth: 1.5, paddingHorizontal: 20, alignItems: 'center', justifyContent: 'center' },
  buttonText: { fontSize: 15, fontWeight: '800' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  title: { fontSize: 17, fontWeight: '800', color: colors.ink, textAlign: 'center' },
  mutedCenter: { fontSize: 14, color: colors.muted, textAlign: 'center', lineHeight: 20 },
  avatar: { backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' },
  photoBox: { overflow: 'hidden', backgroundColor: colors.surface },
  photoPlaceholder: { backgroundColor: colors.brandSoft, alignItems: 'center', justifyContent: 'center' },
  pill: { alignSelf: 'flex-start', borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 },
  pillText: { fontSize: 12, fontWeight: '800' },
  chip: { height: 36, paddingHorizontal: 16, borderRadius: radius.pill, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white, justifyContent: 'center' },
  chipActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  chipText: { fontSize: 13, fontWeight: '700', color: colors.ink },
  label: { fontSize: 14, fontWeight: '700', color: colors.ink },
  input: { height: 48, borderWidth: 1.5, borderColor: '#D6D3D1', borderRadius: radius.md, paddingHorizontal: 14, fontSize: 15, color: colors.ink, backgroundColor: colors.white },
  error: { fontSize: 13, fontWeight: '600', color: colors.danger },
  hint: { fontSize: 12, color: colors.muted },
  card: { backgroundColor: colors.white, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, padding: 16 },
  iconButton: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
})
