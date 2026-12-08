# Face embedding model

`mobilefacenet.tflite` is the 192-dimensional MobileFaceNet model distributed
by the `hugocornellier/face_detection_tflite` project. It is bundled for local
inference through `@nitro-mlkit/face-recognition`; live captures are not sent to
the server.

- Source: https://github.com/hugocornellier/face_detection_tflite
- Model path: `assets/models/mobilefacenet.tflite`
- SHA-256: `BE4BC7CFC53F7BC336D0F28B1AB92535F618C913A422B683210750F6B5354854`
- License: Apache 2.0, included in `MODEL-LICENSE.txt`

The model's score threshold is a starting point and must be calibrated against
consenting student reference images and impostor comparisons before attendance
decisions rely on it. This face check does not provide liveness detection.
