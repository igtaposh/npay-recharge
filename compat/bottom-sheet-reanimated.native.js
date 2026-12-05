import {
  useAnimatedProps as useReanimatedProps,
  useAnimatedReaction as useReanimatedReaction,
  useAnimatedScrollHandler as useReanimatedScrollHandler,
  useAnimatedStyle as useReanimatedStyle,
  useDerivedValue as useReanimatedDerivedValue,
} from "react-native-reanimated";

export * from "react-native-reanimated";
export { default } from "react-native-reanimated";

export function useAnimatedProps(updater, _dependencies, adapters) {
  return useReanimatedProps(updater, undefined, adapters);
}

export function useAnimatedReaction(prepare, react) {
  return useReanimatedReaction(prepare, react);
}

export function useAnimatedScrollHandler(handlers) {
  return useReanimatedScrollHandler(handlers);
}

export function useAnimatedStyle(updater) {
  return useReanimatedStyle(updater);
}

export function useDerivedValue(updater) {
  return useReanimatedDerivedValue(updater);
}
