import React, { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import {
  BottomTabBarProps,
  createBottomTabNavigator,
} from '@react-navigation/bottom-tabs';
import {
  createNavigationContainerRef,
  DarkTheme,
  NavigationContainer,
  Theme,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { CalendarDays, Compass, Home, Zap } from 'lucide-react-native';
import { MoodFab } from '../components/MoodFab';
import { BackupScreen } from '../screens/BackupScreen';
import { BadToGoodScreen } from '../screens/BadToGoodScreen';
import { BrainDumpScreen } from '../screens/BrainDumpScreen';
import { ClicheManagerScreen } from '../screens/ClicheManagerScreen';
import { FiveStepsScreen } from '../screens/FiveStepsScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { NotificationSettingsScreen } from '../screens/NotificationSettingsScreen';
import { PainPleasureDetailScreen } from '../screens/PainPleasureDetailScreen';
import { PainPleasureListScreen } from '../screens/PainPleasureListScreen';
import { PlanningScreen } from '../screens/PlanningScreen';
import { PolarisFieldsManagerScreen } from '../screens/PolarisFieldsManagerScreen';
import { PolarisScreen } from '../screens/PolarisScreen';
import { RoutineDailyScreen } from '../screens/RoutineDailyScreen';
import { RoutineManagerScreen } from '../screens/RoutineManagerScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { ToolsScreen } from '../screens/ToolsScreen';
import { notificationService } from '../services/notificationService';
import { colors } from '../theme/colors';
import { rtlRow } from '../theme/rtl';
import { MainTabParamList, RootStackParamList } from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();
const Stack = createNativeStackNavigator<RootStackParamList>();
const navigationRef = createNavigationContainerRef<RootStackParamList>();

const navigationTheme: Theme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    primary: colors.primary,
    background: colors.background,
    card: colors.backgroundDeep,
    text: colors.textPrimary,
    border: 'rgba(83, 216, 251, 0.14)',
    notification: colors.secondary,
  },
};

const TAB_LABELS: Record<keyof MainTabParamList, string> = {
  Home: 'خانه',
  Polaris: 'پولاریس',
  Planning: 'برنامه‌ریزی',
  Tools: 'ابزارها',
};

const renderTabIcon = (
  routeName: keyof MainTabParamList,
  color: string,
  focused: boolean
) => {
  const strokeWidth = focused ? 2.4 : 2;
  switch (routeName) {
    case 'Home':
      return <Home size={22} color={color} strokeWidth={strokeWidth} />;
    case 'Polaris':
      return <Compass size={22} color={color} strokeWidth={strokeWidth} />;
    case 'Planning':
      return <CalendarDays size={22} color={color} strokeWidth={strokeWidth} />;
    case 'Tools':
      return <Zap size={22} color={color} strokeWidth={strokeWidth} />;
  }
};

/**
 * Custom floating icon-only bottom dock.
 * Guarantees 100% mathematical vertical & horizontal centering on both Android & Web
 * (eliminating @react-navigation/bottom-tabs internal `tabVerticalUiKit` top-alignment).
 */
const FloatingIconTabBar: React.FC<BottomTabBarProps> = ({
  state,
  descriptors,
  navigation,
}) => {
  return (
    <View role="tablist" style={styles.floatingTabBar}>
      {state.routes.map((route, index) => {
        const isFocused = state.index === index;
        const routeKey = route.name as keyof MainTabParamList;
        const tintColor = isFocused ? colors.primary : colors.textMuted;
        const { options } = descriptors[route.key];

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name, route.params);
          }
        };

        const onLongPress = () => {
          navigation.emit({
            type: 'tabLongPress',
            target: route.key,
          });
        };

        return (
          <Pressable
            key={route.key}
            role="tab"
            accessibilityRole="tab"
            accessibilityState={isFocused ? { selected: true } : {}}
            accessibilityLabel={
              options.tabBarAccessibilityLabel ?? TAB_LABELS[routeKey]
            }
            onPress={onPress}
            onLongPress={onLongPress}
            style={({ pressed }) => [
              styles.tabButton,
              pressed && { opacity: 0.8 },
            ]}
          >
            <View style={[styles.iconWrap, isFocused && styles.iconWrapActive]}>
              {renderTabIcon(routeKey, tintColor, isFocused)}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
};

const MainTabsNavigator: React.FC = () => {
  return (
    <View style={styles.tabsWrapper}>
      <Tab.Navigator
        initialRouteName="Home"
        tabBar={(props) => <FloatingIconTabBar {...props} />}
        screenOptions={{
          headerShown: false,
        }}
      >
        <Tab.Screen name="Home" component={HomeScreen} />
        <Tab.Screen name="Polaris" component={PolarisScreen} />
        <Tab.Screen name="Planning" component={PlanningScreen} />
        <Tab.Screen name="Tools" component={ToolsScreen} />
      </Tab.Navigator>

      {/* Global Quick Mood FAB across all Main Tabs (PRD 3.1) */}
      <MoodFab />
    </View>
  );
};

export const RootNavigator: React.FC = () => {
  useEffect(() => {
    const unsubscribe = notificationService.subscribeToResponses((target) => {
      if (!navigationRef.isReady()) return;
      if (target === 'polaris_morning') {
        navigationRef.navigate('MainTabs', { screen: 'Polaris' });
      } else if (target === 'routine_morning') {
        navigationRef.navigate('RoutineDaily', { initialType: 'morning' });
      } else if (target === 'routine_night') {
        navigationRef.navigate('RoutineDaily', { initialType: 'night' });
      } else if (target === 'planning_tomorrow') {
        navigationRef.navigate('MainTabs', { screen: 'Planning' });
      }
    });
    return unsubscribe;
  }, []);

  return (
    <NavigationContainer ref={navigationRef} theme={navigationTheme}>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
          animation: 'fade_from_bottom',
        }}
      >
        <Stack.Screen name="MainTabs" component={MainTabsNavigator} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
        <Stack.Screen name="ClicheManager" component={ClicheManagerScreen} />
        <Stack.Screen name="FiveSteps" component={FiveStepsScreen} />
        <Stack.Screen name="BadToGood" component={BadToGoodScreen} />
        <Stack.Screen
          name="PainPleasureList"
          component={PainPleasureListScreen}
        />
        <Stack.Screen
          name="PainPleasureDetail"
          component={PainPleasureDetailScreen}
        />
        <Stack.Screen
          name="PolarisFieldsManager"
          component={PolarisFieldsManagerScreen}
        />
        <Stack.Screen name="RoutineDaily" component={RoutineDailyScreen} />
        <Stack.Screen name="RoutineManager" component={RoutineManagerScreen} />
        <Stack.Screen
          name="NotificationSettings"
          component={NotificationSettingsScreen}
        />
        <Stack.Screen name="BrainDump" component={BrainDumpScreen} />
        <Stack.Screen name="Backup" component={BackupScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};

const styles = StyleSheet.create({
  tabsWrapper: {
    flex: 1,
    backgroundColor: colors.background,
  },
  floatingTabBar: {
    ...rtlRow,
    position: 'absolute',
    bottom: 12,
    left: 18,
    right: 18,
    height: 56,
    borderRadius: 22,
    backgroundColor: 'rgba(19, 21, 39, 0.96)',
    borderWidth: 1,
    borderColor: 'rgba(83, 216, 251, 0.16)',
    paddingHorizontal: 8,
    alignItems: 'center',
    justifyContent: 'space-around',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.42,
    shadowRadius: 16,
    elevation: 16,
  },
  tabButton: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrap: {
    width: 42,
    height: 38,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrapActive: {
    backgroundColor: 'rgba(83, 216, 251, 0.15)',
  },
});
