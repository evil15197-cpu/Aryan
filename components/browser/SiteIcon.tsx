import React, { useMemo, useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import { ThemeColors, type } from '../../constants/theme';
import { useFavicon } from '../../utils/browser/favicons';


const initialOf = (host: string) => ((host ?? '').replace(/^www\./i, '').match(/[\p{L}\p{N}]/u)?.[0] ?? '?').toUpperCase();

export interface SiteIconProps {
  /** The site's host. Its icon is shown once the browser has seen it; until then a letter tile. */
  host: string;
  size?: number;
}

/** The icon of a website, like the one in front of a tab in Chrome. */
export function SiteIcon({ host, size = 24 }: SiteIconProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const uri = useFavicon(host);
  const [failed, setFailed] = useState<string | null>(null);
  const box = { width: size, height: size, borderRadius: Math.max(4, Math.round(size / 4)) };
  if (uri && failed !== uri) {
    return (
      <View style={[styles.box, box]}>
        <Image source={{ uri }} style={{ width: size * 0.78, height: size * 0.78 }} resizeMode="contain" onError={() => setFailed(uri)} />
      </View>
    );
  }
  return (
    <View style={[styles.box, box]}>
      <Text style={[styles.letter, { fontSize: Math.round(size * 0.5) }]}>{initialOf(host)}</Text>
    </View>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    box: { alignItems: 'center', justifyContent: 'center', backgroundColor: c.surface, borderWidth: StyleSheet.hairlineWidth, borderColor: c.border, overflow: 'hidden' },
    letter: { ...type.mono, color: c.textMuted },
  });
