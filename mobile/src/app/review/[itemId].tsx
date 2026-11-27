import Ionicons from '@expo/vector-icons/Ionicons'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import * as ImagePicker from 'expo-image-picker'
import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Image, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native'
import { Button } from '../../components/ui'
import { api, ApiError, appendFile, type UploadFile } from '../../lib/api'
import { colors, radius } from '../../theme'

const TAGS = ['Good quality', 'True to size', 'Looks like the photos', 'Well packed', 'Worth the price']
const WORDS = ['', 'Poor', 'Fair', 'Okay', 'Good', 'Love it']

export default function WriteReviewScreen() {
  const { itemId, name, variant, orderId } = useLocalSearchParams<{ itemId: string; name?: string; variant?: string; orderId?: string }>()
  const queryClient = useQueryClient()
  const [rating, setRating] = useState(0)
  const [tags, setTags] = useState<string[]>([])
  const [body, setBody] = useState('')
  const [photos, setPhotos] = useState<UploadFile[]>([])
  const [anonymous, setAnonymous] = useState(false)

  const pickPhotos = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: 3 - photos.length,
      quality: 0.7,
    })
    if (result.canceled) return
    const picked = result.assets.map((asset, i) => ({
      uri: asset.uri,
      name: asset.fileName ?? `review-${Date.now()}-${i}.jpg`,
      type: asset.mimeType ?? 'image/jpeg',
    }))
    setPhotos((current) => [...current, ...picked].slice(0, 3))
  }

  const submit = useMutation({
    mutationFn: () => {
      const form = new FormData()
      form.append('rating', String(rating))
      if (body.trim()) form.append('body', body.trim())
      tags.forEach((tag) => form.append('tags[]', tag))
      form.append('is_anonymous', anonymous ? '1' : '0')
      photos.forEach((photo) => appendFile(form, 'photos[]', photo))
      return api(`/order-items/${itemId}/review`, { method: 'POST', body: form })
    },
    onSuccess: () => {
      if (orderId) queryClient.invalidateQueries({ queryKey: ['order', orderId] })
      queryClient.invalidateQueries({ queryKey: ['reviews'] })
      router.back()
    },
  })

  const error = submit.error instanceof ApiError ? submit.error : null

  return (
    <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
      {name && <Text style={styles.product}>{name}{variant ? ` · ${variant}` : ''}</Text>}

      <View style={{ alignItems: 'center', gap: 6 }}>
        <Text style={styles.label}>How would you rate it?</Text>
        <View style={{ flexDirection: 'row', gap: 4 }} accessibilityRole="radiogroup">
          {[1, 2, 3, 4, 5].map((n) => (
            <Pressable key={n} onPress={() => setRating(n)} accessibilityRole="radio" accessibilityLabel={`${n} star${n > 1 ? 's' : ''}`}
              accessibilityState={{ checked: rating === n }} hitSlop={4} style={{ padding: 4 }}>
              <Ionicons name={n <= rating ? 'star' : 'star-outline'} size={38} color={n <= rating ? colors.star : '#A8A29E'} />
            </Pressable>
          ))}
        </View>
        <Text style={styles.word}>{WORDS[rating]}</Text>
      </View>

      <View style={{ gap: 8 }}>
        <Text style={styles.label}>What stood out?</Text>
        <View style={styles.tags}>
          {TAGS.map((tag) => {
            const on = tags.includes(tag)
            return (
              <Pressable key={tag} onPress={() => setTags((t) => (on ? t.filter((x) => x !== tag) : [...t, tag]))}
                accessibilityRole="button" accessibilityState={{ selected: on }} style={[styles.tag, on && styles.tagOn]}>
                <Text style={[styles.tagText, on && { color: colors.brandDark }]}>{tag}</Text>
              </Pressable>
            )
          })}
        </View>
      </View>

      <View style={{ gap: 6 }}>
        <Text style={styles.label}>Your review</Text>
        <TextInput value={body} onChangeText={setBody} multiline maxLength={2000} placeholder="How was the fit, quality and packing?"
          placeholderTextColor="#78716C" accessibilityLabel="Your review" style={styles.textarea} />
      </View>

      <View style={{ gap: 8 }}>
        <Text style={styles.label}>Photos <Text style={{ fontWeight: '500', color: colors.muted }}>(up to 3)</Text></Text>
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {photos.map((photo, index) => (
            <Pressable key={photo.uri} onPress={() => setPhotos((p) => p.filter((_, i) => i !== index))} accessibilityRole="button" accessibilityLabel={`Remove photo ${index + 1}`}>
              <Image source={{ uri: photo.uri }} style={styles.photo} />
            </Pressable>
          ))}
          {photos.length < 3 && (
            <Pressable onPress={pickPhotos} accessibilityRole="button" accessibilityLabel="Add photo" style={[styles.photo, styles.addPhoto]}>
              <Ionicons name="add" size={26} color={colors.muted} />
            </Pressable>
          )}
        </View>
      </View>

      <View style={styles.anon}>
        <Text style={styles.body}>Post without my name</Text>
        <Switch value={anonymous} onValueChange={setAnonymous} trackColor={{ true: colors.brand }} accessibilityLabel="Post without my name" />
      </View>

      {error && <Text style={styles.error}>{error.field('rating') ?? error.field('photos.0') ?? error.message}</Text>}
      <Button title="Submit review" onPress={() => submit.mutate()} disabled={rating === 0} loading={submit.isPending} />
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { padding: 20, gap: 20, backgroundColor: colors.white, flexGrow: 1 },
  product: { fontSize: 14, color: colors.muted },
  label: { fontSize: 15, fontWeight: '800', color: colors.ink },
  word: { fontSize: 14, fontWeight: '700', color: colors.brandDark, minHeight: 20 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  tag: { minHeight: 36, paddingHorizontal: 14, borderRadius: radius.pill, borderWidth: 1.5, borderColor: colors.line, justifyContent: 'center' },
  tagOn: { borderColor: colors.brand, backgroundColor: colors.brandTint },
  tagText: { fontSize: 13, fontWeight: '700', color: colors.ink },
  textarea: { minHeight: 110, borderWidth: 1.5, borderColor: '#D6D3D1', borderRadius: radius.md, padding: 12, fontSize: 15, textAlignVertical: 'top', color: colors.ink },
  photo: { width: 72, height: 72, borderRadius: 10 },
  addPhoto: { borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#A8A29E', alignItems: 'center', justifyContent: 'center' },
  anon: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  body: { fontSize: 14, color: colors.ink },
  error: { fontSize: 13, fontWeight: '600', color: colors.danger },
})
