import { createNavigationContainerRef, NavigatorScreenParams } from '@react-navigation/native';

export type TabParamList = {
  Discover: undefined;
  Cookbook: undefined;
  Planner: { mode?: string } | undefined;
  Grocery: undefined;
};

export type RootStackParamList = {
  Tabs: NavigatorScreenParams<TabParamList> | undefined;
  RecipeDetail: { id: string };
  Folder: { id: string };
  CookMode: { id: string };
};

export const navigationRef = createNavigationContainerRef<RootStackParamList>();

export function nav<T extends keyof RootStackParamList>(name: T, params?: RootStackParamList[T]) {
  if (navigationRef.isReady()) {
    navigationRef.navigate(name as any, params as any);
  }
}
