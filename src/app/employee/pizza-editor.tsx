import { router, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, TextInput, View } from 'react-native';

import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { Card } from '@/components/Card';
import { ChipRow } from '@/components/Chip';
import { LoadingView } from '@/components/LoadingView';
import { PizzaImage } from '@/components/PizzaImage';
import { Screen } from '@/components/Screen';
import { ScreenHeader } from '@/components/ScreenHeader';
import { TextField } from '@/components/TextField';
import { useToast } from '@/components/Toast';
import { ToggleRow } from '@/components/ToggleRow';
import { PIZZA_ART_OPTIONS } from '@/constants/pizzaArt';
import { PIZZA_SIZES } from '@/constants/sizes';
import { createPizza, deletePizza, getPizzaById, PIZZA_CATEGORIES, updatePizza } from '@/db/pizzas';
import { confirmAction, showMessage } from '@/lib/dialogs';
import { getErrorMessage } from '@/lib/errors';
import { validateImageUrl, validatePrice } from '@/lib/validation';
import { colors, fonts, radius, spacing } from '@/theme';
import type { PizzaCategory, SizeCode } from '@/types';

interface SizeForm {
  code: SizeCode;
  label: string;
  diameter: number;
  price: string;
  isAvailable: boolean;
}

const emptySizes = (): SizeForm[] =>
  PIZZA_SIZES.map((s) => ({ code: s.code, label: s.label, diameter: s.diameter, price: String(s.defaultPrice), isAvailable: true }));

/** Add a new pizza, or edit an existing one (name, description, prices, availability). */
export default function PizzaEditorScreen() {
  const params = useLocalSearchParams<{ id?: string }>();
  const editingId = params.id ? Number(params.id) : null;
  const db = useSQLiteContext();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(editingId != null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<PizzaCategory>('Classic');
  const [imageKey, setImageKey] = useState('classic');
  const [imageUrl, setImageUrl] = useState('');
  const [isAvailable, setIsAvailable] = useState(true);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isVeg, setIsVeg] = useState(false);
  const [isSpicy, setIsSpicy] = useState(false);
  const [sizes, setSizes] = useState<SizeForm[]>(emptySizes);
  const [errors, setErrors] = useState<Record<string, string | null>>({});

  // Load the pizza when editing.
  useEffect(() => {
    if (editingId == null) return;
    let cancelled = false;
    getPizzaById(db, editingId, false)
      .then((p) => {
        if (cancelled) return;
        if (!p) {
          showMessage('Not found', 'This pizza no longer exists.');
          router.back();
          return;
        }
        setName(p.name);
        setDescription(p.description);
        setCategory(p.category);
        setImageKey(p.imageKey);
        setImageUrl(p.imageUrl ?? '');
        setIsAvailable(p.isAvailable);
        setIsFeatured(p.isFeatured);
        setIsVeg(p.isVeg);
        setIsSpicy(p.isSpicy);
        setSizes(
          PIZZA_SIZES.map((s) => {
            const existing = p.sizes.find((x) => x.sizeCode === s.code);
            return {
              code: s.code,
              label: s.label,
              diameter: s.diameter,
              price: String(existing?.price ?? s.defaultPrice),
              isAvailable: existing?.isAvailable ?? true,
            };
          }),
        );
      })
      .catch((e) => showMessage('Error', getErrorMessage(e)))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [db, editingId]);

  const updateSize = (code: SizeCode, patch: Partial<SizeForm>) => setSizes((list) => list.map((s) => (s.code === code ? { ...s, ...patch } : s)));

  const validate = () => {
    const e: Record<string, string | null> = {};
    const n = name.trim();
    e.name = n.length < 2 ? 'Name must be at least 2 characters.' : n.length > 40 ? 'Name must be 40 characters or fewer.' : null;
    const d = description.trim();
    e.description = d.length < 10 ? 'Add a short description (10+ characters).' : d.length > 220 ? 'Keep it under 220 characters.' : null;
    e.imageUrl = validateImageUrl(imageUrl);
    for (const s of sizes) e[`price_${s.code}`] = validatePrice(s.price);
    e.sizes = sizes.some((s) => s.isAvailable) ? null : 'At least one size must be available.';
    setErrors(e);
    return !Object.values(e).some(Boolean);
  };

  const handleSave = async () => {
    if (!validate()) {
      showToast('Please fix the highlighted fields', 'error');
      return;
    }
    const input = {
      name,
      description,
      category,
      imageKey,
      imageUrl: imageUrl.trim() || null,
      isAvailable,
      isFeatured,
      isVeg,
      isSpicy,
      sizes: sizes.map((s) => ({ sizeCode: s.code, price: Number(s.price), isAvailable: s.isAvailable })),
    };
    setSaving(true);
    try {
      if (editingId != null) {
        await updatePizza(db, editingId, input);
        showToast(`${name.trim()} updated. Customers see the new details now.`);
      } else {
        await createPizza(db, input);
        showToast(`${name.trim()} added to the menu`);
      }
      router.back();
    } catch (e) {
      showMessage('Could not save', getErrorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    if (editingId == null) return;
    confirmAction(
      'Delete this pizza?',
      `${name} will be removed from the menu and its reviews deleted. Past orders keep their details. Tip: switch "Available" off if you only want to hide it.`,
      'Delete',
      async () => {
        setDeleting(true);
        try {
          await deletePizza(db, editingId);
          showToast(`${name} deleted`, 'info');
          router.back();
        } catch (e) {
          showMessage('Cannot delete', getErrorMessage(e));
        } finally {
          setDeleting(false);
        }
      },
    );
  };

  if (loading) return <LoadingView />;

  return (
    <Screen
      keyboard
      header={<ScreenHeader title={editingId != null ? 'Edit pizza' : 'New pizza'} subtitle={editingId != null ? name : 'Add a pizza to the menu'} back />}
      footer={<Button title={editingId != null ? 'Save changes' : 'Add to menu'} icon="checkmark" size="lg" variant="secondary" fullWidth loading={saving} onPress={handleSave} />}
    >
      {/* Preview */}
      <View style={styles.previewRow}>
        <PizzaImage imageKey={imageKey} imageUrl={imageUrl.trim() && !validateImageUrl(imageUrl) ? imageUrl.trim() : null} style={styles.preview} />
        <View style={styles.flex}>
          <AppText variant="caption">PREVIEW</AppText>
          <AppText variant="heading" numberOfLines={2}>
            {name.trim() || 'Pizza name'}
          </AppText>
          <AppText variant="small">{category}</AppText>
        </View>
      </View>

      <TextField label="Pizza name" placeholder="e.g. Tandoori Chicken Pizza" value={name} onChangeText={setName} error={errors.name} maxLength={40} autoCapitalize="words" />
      <TextField
        label="Description"
        placeholder="Toppings and what makes it special"
        value={description}
        onChangeText={setDescription}
        error={errors.description}
        multiline
        maxLength={220}
        hint={`${description.trim().length}/220`}
      />

      <AppText variant="label" style={styles.label}>
        Category
      </AppText>
      <View style={styles.bleed}>
        <ChipRow options={PIZZA_CATEGORIES.map((c) => ({ value: c, label: c }))} value={category} onChange={setCategory} />
      </View>

      {/* Prices */}
      <Card style={styles.card}>
        <AppText variant="subheading">Sizes & prices (৳)</AppText>
        <AppText variant="small" style={styles.cardHint}>
          Set a price for each size. Switch a size off to hide it from customers.
        </AppText>
        {sizes.map((s) => {
          const err = errors[`price_${s.code}`];
          return (
            <View key={s.code} style={styles.sizeRow}>
              <View style={styles.sizeInfo}>
                <AppText style={styles.sizeLabel}>{s.label}</AppText>
                <AppText variant="small">{s.diameter}" diameter</AppText>
              </View>
              <View style={[styles.priceBox, err ? { borderColor: colors.danger } : null]}>
                <AppText style={styles.taka}>৳</AppText>
                <TextInput
                  value={s.price}
                  onChangeText={(v) => updateSize(s.code, { price: v.replace(/[^0-9]/g, '') })}
                  keyboardType="number-pad"
                  style={styles.priceInput}
                  maxLength={6}
                  accessibilityLabel={`${s.label} price`}
                  selectionColor={colors.accent}
                />
              </View>
              <Switch
                value={s.isAvailable}
                onValueChange={(v) => updateSize(s.code, { isAvailable: v })}
                trackColor={{ false: '#DDD4C7', true: '#D9AE8C' }}
                thumbColor={s.isAvailable ? colors.accent : '#FFFFFF'}
                ios_backgroundColor="#DDD4C7"
                accessibilityLabel={`${s.label} available`}
              />
              {err ? (
                <AppText variant="small" color={colors.danger} style={styles.priceError}>
                  {s.label}: {err}
                </AppText>
              ) : null}
            </View>
          );
        })}
        {errors.sizes ? (
          <AppText variant="small" color={colors.danger}>
            {errors.sizes}
          </AppText>
        ) : null}
      </Card>

      {/* Options */}
      <Card style={styles.card}>
        <ToggleRow label="Available" description="Visible on the customer menu" value={isAvailable} onChange={setIsAvailable} />
        <ToggleRow label="Featured" description="Show in Featured on the home screen" value={isFeatured} onChange={setIsFeatured} />
        <ToggleRow label="Vegetarian" value={isVeg} onChange={setIsVeg} />
        <ToggleRow label="Spicy" value={isSpicy} onChange={setIsSpicy} />
      </Card>

      {/* Image */}
      <Card style={styles.card}>
        <AppText variant="subheading">Picture</AppText>
        <AppText variant="small" style={styles.cardHint}>
          Choose an illustration. It is also used if the photo link does not load.
        </AppText>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.artRow}>
          {PIZZA_ART_OPTIONS.map((o) => {
            const selected = o.key === imageKey;
            return (
              <Pressable
                key={o.key}
                onPress={() => setImageKey(o.key)}
                style={[styles.artOption, selected && styles.artSelected]}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={`${o.label} illustration`}
              >
                <PizzaImage imageKey={o.key} artOnly style={styles.artThumb} />
                <AppText style={[styles.artLabel, selected && { color: colors.accentDark }]}>{o.label}</AppText>
              </Pressable>
            );
          })}
        </ScrollView>
        <TextField
          label="Photo link (optional)"
          placeholder="https://…"
          value={imageUrl}
          onChangeText={setImageUrl}
          error={errors.imageUrl}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          hint="A https:// link to a photo. Leave empty to use the illustration."
        />
      </Card>

      {editingId != null ? (
        <Button title="Delete pizza" icon="trash-outline" variant="danger" fullWidth loading={deleting} onPress={handleDelete} />
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  previewRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, marginBottom: spacing.xl, marginTop: spacing.sm },
  preview: { width: 96, height: 96, borderRadius: radius.lg },
  label: { marginBottom: spacing.sm },
  bleed: { marginHorizontal: -spacing.xl, marginBottom: spacing.lg },
  card: { marginBottom: spacing.lg },
  cardHint: { marginTop: 2, marginBottom: spacing.md },
  sizeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  sizeInfo: { flex: 1 },
  sizeLabel: { fontFamily: fonts.semibold, fontSize: 15, color: colors.text },
  priceBox: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.2,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: 10,
    height: 44,
    width: 110,
    backgroundColor: colors.backgroundAlt,
  },
  taka: { fontFamily: fonts.bold, fontSize: 15, color: colors.textMuted, marginRight: 4 },
  priceInput: { flex: 1, fontFamily: fonts.bold, fontSize: 16, color: colors.text, paddingVertical: 0 },
  priceError: { width: '100%' },
  artRow: { gap: spacing.sm, paddingBottom: spacing.lg },
  artOption: { alignItems: 'center', padding: 6, borderRadius: radius.md, borderWidth: 1.5, borderColor: 'transparent', gap: 4 },
  artSelected: { borderColor: colors.accent, backgroundColor: '#FDF7F0' },
  artThumb: { width: 58, height: 58, borderRadius: 29 },
  artLabel: { fontFamily: fonts.medium, fontSize: 11, color: colors.textMuted },
});
