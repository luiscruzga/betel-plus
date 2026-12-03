import { usePathname, useRouter } from 'expo-router';
import { Bell, Ellipsis, Moon, PanelLeftClose, PanelLeftOpen, Sun, type LucideIcon } from 'lucide-react-native';
import { useEffect, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type GestureResponderEvent } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { fmtRunBody } from '@/lib/format';
import { useAuth } from '@/auth';
import { useMe, useUnreadCount } from '@/data/hooks';
import { KEYS, kv } from '@/lib/storage';
import { useTheme } from '@/theme/ThemeProvider';
import { radius } from '@/theme/tokens';
import { Avatar, Dialog, IconButton, Logo, T, useLayout } from '@/ui';

import { HeaderAverages } from './HeaderAverages';
import { navItems, type NavItem } from './nav';
import { ProfileSwitcher } from './ProfileSwitcher';

const SIDEBAR_OPEN = 248;
const SIDEBAR_CLOSED = 72;

const isActive = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

function SideLink({ item, active, collapsed, onPress }: { item: NavItem; active: boolean; collapsed: boolean; onPress: () => void }) {
  const { c } = useTheme();
  const Icon = item.icon;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="link"
      accessibilityLabel={item.label}
      accessibilityState={{ selected: active }}
      style={(s) => [styles.sideLink, collapsed && { justifyContent: 'center', paddingHorizontal: 0 }, active && { backgroundColor: c.blueSoft }, !active && (s.pressed || (s as { hovered?: boolean }).hovered) && { backgroundColor: c.sunken }]}>
      <Icon size={20} color={active ? c.blue : c.inkSoft} strokeWidth={active ? 2.2 : 1.8} />
      {collapsed ? null : (
        <T v={active ? 'bodyStrong' : 'body'} color={active ? 'blue' : 'inkSoft'} numberOfLines={1}>
          {item.label}
        </T>
      )}
    </Pressable>
  );
}

function Sidebar({ collapsed, onToggle, items, pathname }: { collapsed: boolean; onToggle: () => void; items: NavItem[]; pathname: string }) {
  const { c } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const width = useSharedValue(collapsed ? SIDEBAR_CLOSED : SIDEBAR_OPEN);
  useEffect(() => {
    width.value = withTiming(collapsed ? SIDEBAR_CLOSED : SIDEBAR_OPEN, { duration: 260, easing: Easing.bezier(0.16, 1, 0.3, 1) });
  }, [collapsed, width]);
  const style = useAnimatedStyle(() => ({ width: width.value }));
  const fullName = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || 'Mi cuenta';

  return (
    <Animated.View style={[styles.sidebar, { backgroundColor: c.surface, borderRightColor: c.line, paddingTop: insets.top + 16, paddingBottom: insets.bottom + 12, paddingLeft: insets.left }, style]} accessibilityRole={'navigation' as never}>
      <Pressable onPress={() => router.push('/inicio')} accessibilityRole="link" accessibilityLabel="Betel+, ir al inicio" style={[styles.brand, collapsed && { paddingHorizontal: 0, justifyContent: 'center' }]}>
        <Logo size={24} markOnly={collapsed} />
      </Pressable>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 12, gap: 2 }} showsVerticalScrollIndicator={false}>
        {(['alumno', 'cuenta'] as const).map((group) => (
          <View key={group} style={{ gap: 2, marginTop: group === 'cuenta' ? 18 : 0 }}>
            {group === 'cuenta' ? <View style={{ height: 1, backgroundColor: c.line, marginBottom: 14, marginHorizontal: 4 }} /> : null}
            {items
              .filter((i) => i.group === group)
              .map((item) => (
                <SideLink key={item.href} item={item} collapsed={collapsed} active={isActive(pathname, item.href)} onPress={() => router.push(item.href as never)} />
              ))}
          </View>
        ))}
      </ScrollView>
      <View style={{ paddingHorizontal: 12, gap: 6 }}>
        <Pressable onPress={() => router.push('/cuenta')} accessibilityRole="link" accessibilityLabel={`Mi cuenta: ${fullName}`} style={(s) => [styles.userRow, collapsed && { justifyContent: 'center', paddingHorizontal: 0 }, (s.pressed || (s as { hovered?: boolean }).hovered) && { backgroundColor: c.sunken }]}>
          <Avatar uri={user?.avatarUrl} name={fullName} size={34} />
          {collapsed ? null : (
            <View style={{ flex: 1, minWidth: 0 }}>
              <T v="smallStrong" numberOfLines={1}>
                {fullName}
              </T>
              <T v="label" color="inkFaint" numberOfLines={1}>
                {user ? `RUN ${fmtRunBody(user.username)}` : ''}
              </T>
            </View>
          )}
        </Pressable>
        <IconButton icon={collapsed ? PanelLeftOpen : PanelLeftClose} label={collapsed ? 'Expandir menú' : 'Contraer menú'} onPress={onToggle} size={40} color={c.inkFaint} style={{ alignSelf: collapsed ? 'center' : 'flex-end' }} />
      </View>
    </Animated.View>
  );
}

function ThemeButton() {
  const { name, toggle } = useTheme();
  const onPress = (e: GestureResponderEvent) => toggle({ x: e.nativeEvent.pageX, y: e.nativeEvent.pageY });
  return <IconButton icon={name === 'dark' ? Sun : Moon} label={name === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'} onPress={onPress} />;
}

function TopBar({ phone }: { phone: boolean }) {
  const { c } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { data: unread } = useUnreadCount();
  return (
    // paddingTop con la zona segura: el contenido nunca queda bajo la hora, el wifi ni la batería.
    <View style={[styles.topbar, { backgroundColor: c.bg, borderBottomColor: c.line, paddingTop: insets.top + (phone ? 6 : 10), paddingRight: Math.max(insets.right, phone ? 8 : 24), paddingLeft: phone ? Math.max(insets.left, 8) : 20 }]}>
      <ProfileSwitcher compact={phone} />
      <View style={{ flex: 1 }} />
      <HeaderAverages compact={phone} />
      <IconButton icon={Bell} label="Notificaciones" badge={unread || undefined} onPress={() => router.push('/notificaciones')} />
      {phone ? null : <ThemeButton />}
    </View>
  );
}

function TabButton({ icon: Icon, label, active, onPress }: { icon: LucideIcon; label: string; active: boolean; onPress: () => void }) {
  const { c } = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="tab" accessibilityLabel={label} accessibilityState={{ selected: active }} style={styles.tab}>
      <View style={[styles.tabPill, active && { backgroundColor: c.blueSoft }]}>
        <Icon size={21} color={active ? c.blue : c.inkSoft} strokeWidth={active ? 2.2 : 1.8} />
      </View>
      <T v="label" color={active ? 'blue' : 'inkSoft'} numberOfLines={1} style={{ fontSize: 11 }}>
        {label}
      </T>
    </Pressable>
  );
}

function BottomTabs({ items, pathname }: { items: NavItem[]; pathname: string }) {
  const { c, name, toggle } = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [more, setMore] = useState(false);
  const tabs = items.filter((i) => i.tab);
  const rest = items.filter((i) => !i.tab);
  const moreActive = rest.some((i) => isActive(pathname, i.href)) || pathname === '/notificaciones';

  return (
    <>
      <View style={[styles.tabs, { backgroundColor: c.surface, borderTopColor: c.line, paddingBottom: Math.max(insets.bottom, 6), paddingLeft: insets.left, paddingRight: insets.right }]} accessibilityRole="tablist">
        {tabs.map((item) => (
          <TabButton key={item.href} icon={item.icon} label={item.short} active={isActive(pathname, item.href)} onPress={() => router.navigate(item.href as never)} />
        ))}
        <TabButton icon={Ellipsis} label="Más" active={moreActive} onPress={() => setMore(true)} />
      </View>
      <Dialog visible={more} onClose={() => setMore(false)} title="Más">
        <View style={{ gap: 2, marginHorizontal: -8 }} accessibilityRole="menu">
          {rest.map((item) => {
            const Icon = item.icon;
            const active = isActive(pathname, item.href);
            return (
              <Pressable key={item.href} onPress={() => { setMore(false); router.navigate(item.href as never); }} accessibilityRole="menuitem" style={(s) => [styles.moreRow, (active || s.pressed) && { backgroundColor: c.sunken }]}>
                <Icon size={20} color={active ? c.blue : c.inkSoft} />
                <T v={active ? 'bodyStrong' : 'body'}>{item.label}</T>
              </Pressable>
            );
          })}
          <Pressable onPress={(e) => { setMore(false); const at = { x: e.nativeEvent.pageX, y: e.nativeEvent.pageY }; setTimeout(() => toggle(at), 220); }} accessibilityRole="menuitem" style={(s) => [styles.moreRow, s.pressed && { backgroundColor: c.sunken }]}>
            {name === 'dark' ? <Sun size={20} color={c.inkSoft} /> : <Moon size={20} color={c.inkSoft} />}
            <T>{name === 'dark' ? 'Tema claro' : 'Tema oscuro'}</T>
          </Pressable>
        </View>
      </Dialog>
    </>
  );
}

/** Armazón de la app autenticada: barra lateral colapsable en pantallas anchas, pestañas inferiores en teléfonos. */
export function AppShell({ children }: { children: ReactNode }) {
  const { c } = useTheme();
  const pathname = usePathname();
  const { isPhone, isTablet } = useLayout();
  const { data: me } = useMe();
  const [collapsedPref, setCollapsedPref] = useState<boolean | null>(null);

  useEffect(() => {
    kv.get<boolean | null>(KEYS.sidebarCollapsed, null).then(setCollapsedPref);
  }, []);

  const items = navItems.filter((i) => !i.adminOnly || me?.user.role === 'admin');
  const collapsed = collapsedPref ?? isTablet;
  const toggle = () => {
    setCollapsedPref(!collapsed);
    kv.set(KEYS.sidebarCollapsed, !collapsed);
  };

  return (
    <View style={{ flex: 1, flexDirection: 'row', backgroundColor: c.bg }}>
      {isPhone ? null : <Sidebar collapsed={collapsed} onToggle={toggle} items={items} pathname={pathname} />}
      <View style={{ flex: 1, minWidth: 0 }}>
        <TopBar phone={isPhone} />
        <View style={{ flex: 1 }}>{children}</View>
        {isPhone ? <BottomTabs items={items} pathname={pathname} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  sidebar: { borderRightWidth: 1, overflow: 'hidden' },
  brand: { height: 48, paddingHorizontal: 22, marginBottom: 18, flexDirection: 'row', alignItems: 'center' },
  sideLink: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, paddingHorizontal: 12, borderRadius: radius.md },
  userRow: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 50, paddingHorizontal: 8, borderRadius: radius.md },
  topbar: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingBottom: 8, borderBottomWidth: 1, minHeight: 58 },
  tabs: { flexDirection: 'row', borderTopWidth: 1, paddingTop: 6 },
  tab: { flex: 1, alignItems: 'center', gap: 2, minHeight: 52, justifyContent: 'center' },
  tabPill: { width: 52, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  moreRow: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 52, paddingHorizontal: 12, borderRadius: radius.md },
});
