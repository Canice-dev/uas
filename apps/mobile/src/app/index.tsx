import "../../global.css";
import { Asset } from "expo-asset";
import { CameraView, useCameraPermissions } from "expo-camera";
import { File, Paths } from "expo-file-system";
import { NitroRecognizer } from "@nitro-mlkit/face-recognition";
import { StatusBar } from "expo-status-bar";
import { useRef, useState } from "react";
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
type CheckResult = { matched: boolean; score: number } | null;

const API_BASE_URL = process.env.EXPO_PUBLIC_API_URL?.replace(/\/$/, "");
const MATCH_THRESHOLD = 0.6;
let modelReady: Promise<void> | undefined;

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
      <View className={`h-7 w-7 items-center justify-center rounded-full ${complete ? "bg-emerald-700" : active ? "border-2 border-emerald-700 bg-white" : "bg-stone-200"}`}>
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

async function ensureRecognitionModel() {
  if (NitroRecognizer.isModelReady()) return;
  if (!modelReady) {
    modelReady = (async () => {
      const asset = Asset.fromModule(require("../../assets/models/mobilefacenet.tflite"));
      await asset.downloadAsync();
      if (!asset.localUri) throw new Error("The face model could not be loaded.");
      await NitroRecognizer.loadModel(asset.localUri);
    })().catch((error: unknown) => {
      modelReady = undefined;
      throw error;
    });
  }
  await modelReady;
}

export default function App() {
  const [screen, setScreen] = useState<Screen>("login");
  const [matricNumber, setMatricNumber] = useState("");
  const [error, setError] = useState("");
  const [cameraStarted, setCameraStarted] = useState(false);
  const [cameraReady, setCameraReady] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [faceMessage, setFaceMessage] = useState("");
  const [checkResult, setCheckResult] = useState<CheckResult>(null);
  const cameraRef = useRef<CameraView | null>(null);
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
      if (!result.granted) {
        setFaceMessage("Camera permission is needed to take the verification photo.");
        return;
      }
    }
    setFaceMessage("");
    setCheckResult(null);
    setCameraReady(false);
    setCameraStarted(true);
  }

  async function verifyFace() {
    if (!cameraRef.current || !cameraReady || verifying) return;
    setVerifying(true);
    setFaceMessage("Checking the registered face reference…");
    setCheckResult(null);
    let capturedUri: string | undefined;
    let referenceFile: File | undefined;

    try {
      if (!API_BASE_URL) {
        throw new Error("Set EXPO_PUBLIC_API_URL to the web app address before verifying.");
      }

      const picture = await cameraRef.current.takePictureAsync({ quality: 0.8, exif: false });
      capturedUri = picture?.uri;
      if (!capturedUri) throw new Error("The camera could not capture a photo. Try again.");

      const response = await fetch(`${API_BASE_URL}/api/mobile/face-reference`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ matricNumber: matricNumber.trim() }),
      });
      const payload = (await response.json()) as { referenceUrl?: string; error?: string };
      if (!response.ok || !payload.referenceUrl) {
        throw new Error(payload.error || "Could not load the registered face reference.");
      }

      referenceFile = await File.downloadFileAsync(
        payload.referenceUrl,
        new File(Paths.cache, `face-reference-${Date.now()}.jpg`),
      );
      await ensureRecognitionModel();

      const [reference, live] = await Promise.all([
        NitroRecognizer.extractEmbedding(referenceFile.uri),
        NitroRecognizer.extractEmbedding(capturedUri),
      ]);
      const score = NitroRecognizer.compare(reference.vector, live.vector);
      const matched = score >= MATCH_THRESHOLD;
      setCheckResult({ matched, score });
      setFaceMessage(matched ? "Face matches the registered reference." : "Face did not match the registered reference. Try again in good lighting.");
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : "Face verification failed. Please try again.";
      setFaceMessage(message.includes("No face found") ? "No clear face was detected. Center your face and try again." : message);
    } finally {
      try { if (capturedUri) new File(capturedUri).delete(); } catch { /* cache cleanup is best effort */ }
      try { if (referenceFile) referenceFile.delete(); } catch { /* cache cleanup is best effort */ }
      setVerifying(false);
    }
  }

  function backToLogin() {
    setScreen("login");
    setCameraStarted(false);
    setCameraReady(false);
    setFaceMessage("");
    setCheckResult(null);
  }

  return (
    <View className="flex-1 bg-[#f6f7f4]">
      <StatusBar style="dark" />
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView className="flex-1" contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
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
              <Step active={screen === "login"} complete={screen === "face-check" && checkResult?.matched === true} label="Student ID" number="1" />
              <View className="mx-2 h-px flex-1 bg-stone-200" />
              <Step active={screen === "face-check"} complete={checkResult?.matched === true} label="Face check" number="2" />
            </View>

            {screen === "login" ? (
              <View className="mt-12">
                <View className="mb-5 h-14 w-14 items-center justify-center rounded-2xl bg-emerald-100">
                  <Text className="text-2xl">↗</Text>
                </View>
                <Text className="text-3xl font-bold leading-10 tracking-tight text-stone-900">Welcome{"\n"}back to class.</Text>
                <Text className="mt-3 max-w-sm text-base leading-6 text-stone-500">Enter your student ID to compare your face with its registered reference.</Text>

                <View className="mt-9">
                  <Text className="mb-2 text-sm font-semibold text-stone-800">Matric number</Text>
                  <TextInput
                    accessibilityLabel="Matric number"
                    autoCapitalize="characters"
                    autoCorrect={false}
                    className="h-14 rounded-2xl border border-stone-200 bg-white px-4 text-base text-stone-900"
                    onChangeText={(value) => { setMatricNumber(value); if (error) setError(""); }}
                    onSubmitEditing={continueToFaceCheck}
                    placeholder="e.g. CSC/2024/0123"
                    placeholderTextColor="#a8a29e"
                    returnKeyType="go"
                    value={matricNumber}
                  />
                  {error ? <Text className="mt-2 text-sm text-red-700">{error}</Text> : null}
                  <Text className="mt-3 text-xs leading-5 text-stone-500">Use the matric number issued by your institution.</Text>
                </View>

                <Pressable accessibilityRole="button" className="mt-8 h-14 items-center justify-center rounded-2xl bg-emerald-800 active:bg-emerald-900" onPress={continueToFaceCheck}>
                  <Text className="text-base font-bold text-white">Continue</Text>
                </Pressable>

                <View className="mt-6 flex-row items-start rounded-2xl bg-emerald-50 px-4 py-3.5">
                  <Text className="mr-3 text-base text-emerald-800">▣</Text>
                  <Text className="flex-1 text-xs leading-5 text-emerald-900">The reference face is fetched securely. The live camera capture is compared on this device and deleted after the check.</Text>
                </View>
              </View>
            ) : (
              <View className="mt-10">
                <Pressable className="mb-7 self-start" onPress={backToLogin}>
                  <Text className="text-sm font-semibold text-emerald-800">‹  Back</Text>
                </Pressable>
                <Text className="text-3xl font-bold tracking-tight text-stone-900">Face check</Text>
                <Text className="mt-3 text-base leading-6 text-stone-500">Center your face in the frame, then capture a photo to compare with your registered reference.</Text>

                <View className="mt-7 overflow-hidden rounded-[28px] bg-[#17231f] p-5">
                  <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center">
                      <View className={`mr-2 h-2 w-2 rounded-full ${cameraStarted ? "bg-emerald-400" : "bg-amber-400"}`} />
                      <Text className="text-xs font-semibold text-white">{cameraStarted ? (cameraReady ? "CAMERA READY" : "STARTING CAMERA") : "CAMERA OFF"}</Text>
                    </View>
                    <Text className="text-xs text-stone-300">Front camera</Text>
                  </View>
                  <View className="my-6 h-64 overflow-hidden rounded-3xl border border-white/15 bg-white/5">
                    {cameraStarted ? (
                      <CameraView ref={cameraRef} facing="front" onCameraReady={() => setCameraReady(true)} style={{ flex: 1 }} />
                    ) : (
                      <View className="flex-1 items-center justify-center">
                        <View className="h-44 w-36 items-center justify-center rounded-[48px] border-2 border-emerald-300/80">
                          <View className="h-24 w-24 items-center justify-center rounded-full bg-white/10"><Text className="text-4xl text-emerald-100">◉</Text></View>
                        </View>
                        <Text className="mt-4 text-sm font-medium text-stone-300">Enable the camera to continue</Text>
                      </View>
                    )}
                  </View>
                  <View className="rounded-2xl bg-white/10 px-4 py-3">
                    <Text className="text-[11px] font-bold tracking-wider text-emerald-200">YOUR CHECK</Text>
                    <Text className="mt-1 text-sm font-semibold text-white">Look straight at the camera</Text>
                  </View>
                </View>

                {faceMessage ? (
                  <View className={`mt-5 rounded-2xl border px-4 py-3 ${checkResult?.matched ? "border-emerald-200 bg-emerald-50" : checkResult?.matched === false ? "border-red-200 bg-red-50" : "border-stone-200 bg-white"}`}>
                    <Text className={`text-sm font-semibold ${checkResult?.matched ? "text-emerald-800" : checkResult?.matched === false ? "text-red-800" : "text-stone-700"}`}>{faceMessage}</Text>
                    {checkResult ? <Text className="mt-1 text-xs text-stone-500">Similarity {(checkResult.score * 100).toFixed(1)}% · comparison threshold {(MATCH_THRESHOLD * 100).toFixed(0)}%</Text> : null}
                  </View>
                ) : null}

                <View className="mt-5 rounded-2xl border border-stone-200 bg-white p-4">
                  <Text className="text-sm font-semibold text-stone-800">Privacy and check limits</Text>
                  <Text className="mt-1 text-sm leading-5 text-stone-500">The live photo stays on this device and is deleted after comparison. This checks face similarity only; it does not detect photos, screens, or other spoofing.</Text>
                </View>

                <Pressable
                  accessibilityRole="button"
                  className={`mt-6 h-14 items-center justify-center rounded-2xl ${cameraStarted && cameraReady && !verifying ? "bg-emerald-800 active:bg-emerald-900" : "bg-stone-300"}`}
                  disabled={verifying || (cameraStarted && !cameraReady)}
                  onPress={cameraStarted ? verifyFace : startFaceCheck}
                >
                  <Text className="text-base font-bold text-white">{verifying ? "Checking face…" : cameraStarted ? "Capture and check" : "Enable camera"}</Text>
                </Pressable>
                <Text className="mt-3 text-center text-xs leading-5 text-stone-500">Matric number: {matricNumber.trim().toUpperCase()}</Text>
              </View>
            )}

            <View className="mt-auto pt-10"><Text className="text-center text-xs text-stone-400">Need help? Contact your department office</Text></View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
