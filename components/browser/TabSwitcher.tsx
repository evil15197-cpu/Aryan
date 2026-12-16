import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../../context/ThemeContext';
import { ThemeColors, radius, spacing, type } from '../../constants/theme';
import { browserTabs } from '../../constants/copy';
import { haptic } from '../../constants/haptics';
import { hostOf } from '../../utils/browserUrl';
import { isBlank, type Tab } from '../../utils/browser/tabs';
import { Button, IconButton, ListRow, PressableScale, Sheet } from '../ui';
import { SiteIcon } from './SiteIcon';

export interface TabSwitcherProps {
  /** Newest first (`switcherOrder`). */
  tabs: Tab[];
  activeId: string;
  onSelect: (id: string) => void;
  onClose: (id: string) => void;
  onNewTab: () => void;
  onCloseAll: () => void;
  /** Leaves the switcher without choosing. */
  onDismiss: () => void;
}

export const titleOf = (t: Tab): string => t.title || (isBlank(t) ? browserTabs.switcher.blankTitle : hostOf(t.url) || t.url);

/** The full-screen tab list. The parent unmounts it when closed. */
export function TabSwitcher({ tabs, activeId, onSelect, onClose, onNewTab, onCloseAll, onDismiss }: TabSwitcherProps) {
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const [menuOpen, setMenuOpen] = useState(false);
  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      <View style={styles.header}>
        <IconButton icon="back" accessibilityLabel="Close" onPress={onDismiss} />
        <Text style={styles.heading} numberOfLines={1} accessibilityRole="header">
          {browserTabs.switcher.title}
        </Text>
        <Button label={browserTabs.switcher.newTab} icon="plus" variant="secondary" onPress={onNewTab} />
        <IconButton icon="more" accessibilityLabel={browserTabs.switcher.menuLabel} onPress={() => setMenuOpen(true)} />
      </View>
      <FlatList
        data={tabs.length % 2 ? [...tabs, null] : tabs}
        keyExtractor={(t, i) => t?.id ?? `pad-${i}`}
        extraData={activeId}
        numColumns={2}
        columnWrapperStyle={styles.column}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => {
          // An odd count leaves one empty slot, so the last card keeps the width of the others.
          if (!item) return <View style={styles.pad} />;
          const title = titleOf(item);
          const host = isBlank(item) ? '' : hostOf(item.url);
          const active = item.id === activeId;
          return (
            <View style={[styles.card, active && styles.rowActive]}>
              <View style={styles.cardHeader}>
                <PressableScale
                  onPress={() => {
                    haptic('select');
                    onSelect(item.id);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={host && host !== title ? `${title}, ${host}` : title}
                  accessibilityState={{ selected: active }}
                  style={styles.cardMain}
                >
                  <SiteIcon host={host} size={22} />
                  <Text style={styles.title} numberOfLines={1}>
                    {title}
                  </Text>
                </PressableScale>
                <IconButton
                  icon="close"
                  accessibilityLabel={browserTabs.switcher.closeTabLabel(title)}
                  onPress={() => {
                    haptic('tap');
                    onClose(item.id);
                  }}
                />
              </View>
              <PressableScale
                onPress={() => {
                  haptic('select');
                  onSelect(item.id);
                }}
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                style={styles.cardBody}
              >
                {host ? (
                  <Text style={styles.host} numberOfLines={2}>
                    {host}
                  </Text>
                ) : null}
              </PressableScale>
            </View>
          );
        }}
      />
      <Sheet visible={menuOpen} onClose={() => setMenuOpen(false)} title={browserTabs.switcher.menuLabel}>
        <ListRow
          icon="trash"
          title={browserTabs.switcher.closeAll}
          destructive
          onPress={() => {
            setMenuOpen(false);
            haptic('warn');
            onCloseAll();
          }}
        />
      </Sheet>
    </View>
  );
}

const makeStyles = (c: ThemeColors) =>
  StyleSheet.create({
    root: { ...StyleSheet.absoluteFill, backgroundColor: c.bg, zIndex: 10 },
    header: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingHorizontal: spacing.xs, minHeight: 56 },
    heading: { ...type.heading, flex: 1, fontSize: type.size.lg, color: c.text },
    list: { padding: spacing.md, gap: spacing.sm },
    column: { gap: spacing.sm },
    pad: { flex: 1 },
    card: {
      flex: 1,
      minHeight: 132,
      backgroundColor: c.surface,
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: radius.md,
      overflow: 'hidden',
    },
    rowActive: { borderColor: c.accent, borderWidth: 2 },
    cardHeader: { flexDirection: 'row', alignItems: 'center', paddingLeft: spacing.sm },
    cardMain: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 48 },
    cardBody: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: spacing.sm, paddingBottom: spacing.sm },
    title: { ...type.body, flex: 1, fontSize: type.size.sm, color: c.text },
    host: { ...type.mono, fontSize: type.size.sm, color: c.textMuted, textAlign: 'center' },
  });
