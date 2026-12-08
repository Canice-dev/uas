import "../../global.css";
import { CameraView, useCameraPermissions } from "expo-camera";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";

type Screen = "login" | "face-check";

function BrandMark() {
  return (
    <View className="h-11 w-11 items-center justify-center rounded-2xl bg-emerald-700">
      <Text className="text-lg font-black text-white">U</Text>
    </View>
  );
}

function Step({ active, complete, label, number }: { active: boolean; complete: boolean; label: string; number: string }) {
  return (
    <View className="flex-1 flex-row items-center">
      <View
        className={`h-7 w-7 items-center justify-center rounded-full ${
          complete ? "bg-emerald-700" : active ? "border-2 border-emerald-700 bg-white" : "bg-stone-200"
        }`}
      >
        <Text className={`text-xs font-bold ${complete ? "text-white" : active ? "text-emerald-800" : "text-stone-500"}`}>
          {complete ? "✓" : number}
        </Text>
      </View>
      <Text className={`ml-2 text-xs font-semibold ${active || complete ? "text-stone-800" : "text-stone-400"}`}>
        {label}
      </Text>
    </View>
  );
}

export default function App() {
  const [screen, setScreen] = useState<Screen>("login");
  const [matricNumber, setMatricNumber] = useState("");
  const [error, setError] = useState("");
  const [cameraStarted, setCameraStarted] = useState(false);
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();

  function continueToFaceCheck() {
    const matric = matricNumber.trim();
    if (matric.length < 4) {
      setError("Enter a valid matric number to continue.");
      return;
    }
    setError("");
    setScreen("face-check");
  }

  async function startFaceCheck() {
    if (!cameraPermission?.granted) {
      const result = await requestCameraPermission();
      if (!result.granted) return;
    }
    setCameraStarted(true);
  }

  return (
    <View className="flex-1 bg-[#f6f7f4]">
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View className="mx-auto w-full max-w-xl flex-1 px-6 pb-10 pt-5">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center">
                <BrandMark />
                <View className="ml-3">
                  <Text className="text-base font-bold tracking-tight text-stone-900">Campus</Text>
                  <Text className="text-[11px] font-medium tracking-[1.5px] text-stone-500">ATTENDANCE</Text>
                </View>
              </View>
              <View className="rounded-full border border-stone-200 bg-white px-3 py-1.5">
                <Text className="text-xs font-semibold text-stone-600">STUDENT</Text>
              </View>
            </View>

            <View className="mt-12 flex-row items-center rounded-2xl border border-stone-200 bg-white px-4 py-3">
              <Step active={screen === "login"} complete={screen === "face-check"} label="Student ID" number="1" />
              <View className="mx-2 h-px flex-1 bg-stone-200" />
              <Step active={screen === "face-check"} complete={false} label="Face check" number="2" />
            </View>

            {screen === "login" ? (
              <View className="mt-12">
                <View className="mb-5 h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100">
                  <Text className="text-2xl">↗</Text>
                </View>
                <Text className="text-3xl font-bold leading-10 tracking-tight text-stone-900">
                  Welcome{ "\n" }back to class.
                </Text>
                <Text className="mt-3 max-w-sm text-base leading-6 text-stone-500">
                  Sign in with your student ID to continue to a quick face check.
                </Text>

                <View className="mt-9">
                  <Text className="mb-2 text-sm font-semibold text-stone-800">Matric number</Text>
                  <TextInput
                    accessibilityLabel="Matric number"
                    autoCapitalize="characters"
                    autoCorrect={false}
                    className="h-14 rounded-2xl border border-stone-200 bg-white px-4 text-base text-stone-900"
                    onChangeText={(value) => {
                      setMatricNumber(value);
                      if (error) setError("");
                    }}
                    onSubmitEditing={continueToFaceCheck}
                    placeholder="e.g. CSC/2024/0123"
                    placeholderTextColor="#a8a29e"
                    returnKeyType="go"
                    value={matricNumber}
                  />
                  {error ? <Text className="mt-2 text-sm text-red-700">{error}</Text> : null}
                  <Text className="mt-3 text-xs leading-5 text-stone-500">
                    Use the matric number issued by your institution.
                  </Text>
                </View>

                <Pressable
                  accessibilityRole="button"
                  className="mt-8 h-14 items-center justify-center rounded-2xl bg-emerald-800 active:bg-emerald-900"
                  onPress={continueToFaceCheck}
                >
                  <Text className="text-base font-bold text-white">Continue</Text>
                </Pressable>

                <View className="mt-6 flex-row items-start rounded-2xl bg-emerald-50 px-4 py-3.5">
                  <Text className="mr-3 text-base text-emerald-800">▣</Text>
                  <Text className="flex-1 text-xs leading-5 text-emerald-900">
                    The face check uses your front camera. Matching against a reference face is not connected yet.
                  </Text>
                </View>
              </View>
            ) : (
              <View className="mt-10">
                <Pressable className="mb-7 self-start" onPress={() => setScreen("login")}>
                  <Text className="text-sm font-semibold text-emerald-800">‹  Back</Text>
                </Pressable>
                <Text className="text-3xl font-bold tracking-tight text-stone-900">Face check</Text>
                <Text className="mt-3 text-base leading-6 text-stone-500">
                  Center your face in the frame and follow the prompt to confirm it’s you.
                </Text>

                <View className="mt-7 overflow-hidden rounded-[28px] bg-[#17231f] p-5">
                  <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center">
                      <View className={`mr-2 h-2 w-2 rounded-full ${cameraStarted ? "bg-emerald-400" : "bg-amber-400"}`} />
                      <Text className="text-xs font-semibold text-white">
                        {cameraStarted ? "LIVE CAMERA PREVIEW" : "CAMERA READY"}
                      </Text>
                    </View>
                    <Text className="text-xs text-stone-300">Front camera</Text>
                  </View>
                  <View className="my-6 h-64 overflow-hidden rounded-3xl border border-white/15 bg-white/5">
                    {cameraStarted ? (
                      <CameraView facing="front" style={{ flex: 1 }} />
                    ) : (
                      <View className="flex-1 items-center justify-center">
                        <View className="h-44 w-36 items-center justify-center rounded-[48px] border-2 border-emerald-300/80">
                          <View className="h-24 w-24 items-center justify-center rounded-full bg-white/10">
                            <Text className="text-4xl text-emerald-100">◉</Text>
                          </View>
                        </View>
                        <Text className="mt-4 text-sm font-medium text-stone-300">Tap below to enable camera</Text>
                      </View>
                    )}
                  </View>
                  <View className="rounded-2xl bg-white/10 px-4 py-3">
                    <Text className="text-[11px] font-bold tracking-wider text-emerald-200">YOUR CHECK</Text>
                    <Text className="mt-1 text-sm font-semibold text-white">Look straight at the camera</Text>
                  </View>
                </View>

                <View className="mt-5 rounded-2xl border border-stone-200 bg-white p-4">
                  <Text className="text-sm font-semibold text-stone-800">A quick privacy note</Text>
                  <Text className="mt-1 text-sm leading-5 text-stone-500">
                    Your camera preview stays on this screen. Face matching is not connected yet, so this step does not verify your identity.
                  </Text>
                </View>

                <Pressable
                  accessibilityRole="button"
                  className="mt-6 h-14 items-center justify-center rounded-2xl bg-emerald-800 active:bg-emerald-900"
                  disabled={cameraStarted}
                  onPress={startFaceCheck}
                >
                  <Text className="text-base font-bold text-white">
                    {cameraStarted ? "Camera preview active" : "Start camera preview"}
                  </Text>
                </Pressable>
                <Text className="mt-3 text-center text-xs leading-5 text-stone-500">
                  Signed in as {matricNumber.trim().toUpperCase()}
                </Text>
              </View>
            )}

            <View className="mt-auto pt-10">
              <Text className="text-center text-xs text-stone-400">Need help? Contact your department office</Text>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
