import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';

import { USE_REMOTE_PHOTOS } from '../config';
import { getPizzaArt } from '../constants/pizzaArt';
import { colors } from '../theme';

interface PizzaImageProps {
  imageKey: string;
  imageUrl?: string | null;
  style?: StyleProp<ViewStyle>;
  /** Force the bundled illustration even if a photo link exists. */
  artOnly?: boolean;
}

/**
 * Shows the pizza photo when it loads, otherwise the bundled illustration.
 * The illustration is drawn first, underneath, so the card is never empty and
 * a broken or slow link can never crash the screen.
 */
export function PizzaImage({ imageKey, imageUrl, style, artOnly = false }: PizzaImageProps) {
  const [photoFailed, setPhotoFailed] = useState(false);
  const showPhoto = USE_REMOTE_PHOTOS && !artOnly && !!imageUrl && !photoFailed;

  return (
    <View style={[styles.frame, style]}>
      <Image source={getPizzaArt(imageKey)} style={styles.art} contentFit="contain" />
      {showPhoto ? (
        <Image
          key={imageUrl}
          source={{ uri: imageUrl! }}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          transition={250}
          cachePolicy="memory-disk"
          onError={() => setPhotoFailed(true)}
          accessibilityIgnoresInvertColors
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    overflow: 'hidden',
    backgroundColor: colors.backgroundAlt,
  },
  art: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    margin: '6%',
  },
});
