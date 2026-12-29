import { colors } from "@/constants/colors";
import type { ReactNode } from "react";
import { StyleSheet, Text, View } from "react-native";

import BottomSheet, {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetScrollView,
} from "@gorhom/bottom-sheet";
import { Easing } from "react-native-reanimated";

interface CustomBottomSheetProps {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  title?: string;
  snapPoints?: (string | number)[];
  enablePanDownToClose?: boolean;
  backgroundColor?: string;
}

const defaultSnapPoints = ["70%", "85%"];

export default function CustomBottomSheet({
  visible,
  onClose,
  children,
  title,
  snapPoints = defaultSnapPoints,
  enablePanDownToClose = true,
  backgroundColor = colors.canvas,
}: CustomBottomSheetProps) {
  function renderBackdrop(props: BottomSheetBackdropProps) {
    return (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        opacity={0.5}
        pressBehavior="close"
      />
    );
  }

  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      <BottomSheet
        index={visible ? 0 : -1}
        snapPoints={snapPoints}
        enableDynamicSizing={false}
        animationConfigs={{
          duration: 200,
          easing: Easing.out(Easing.cubic),
        }}
        enablePanDownToClose={enablePanDownToClose}
        backdropComponent={renderBackdrop}
        backgroundStyle={{ backgroundColor }}
        handleIndicatorStyle={{
          width: 40,
          height: 5,
          backgroundColor: "#D1D5DB",
        }}
        onClose={onClose}
        keyboardBehavior="interactive"
        keyboardBlurBehavior="none"
      >
        <BottomSheetScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: 20,
            paddingBottom: 24,
          }}
          keyboardShouldPersistTaps="handled"
        >
          {title && (
            <View
              style={{
                paddingVertical: 8,
              }}
            >
              <Text
                style={{ fontSize: 19, fontWeight: "700", color: "#111827" }}
              >
                {title}
              </Text>
            </View>
          )}

          {children}
        </BottomSheetScrollView>
      </BottomSheet>
    </View>
  );
}
