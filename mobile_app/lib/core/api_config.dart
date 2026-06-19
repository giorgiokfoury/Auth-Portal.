/// API configuration for the Auth Portal mobile app.
///
/// Change [baseUrl] to match where YOUR backend is reachable from the device
/// you are running on. The backend runs on port 5001 and all routes live
/// under `/api` (e.g. http://HOST:5001/api/auth/login).
///
///  ┌───────────────────────────┬─────────────────────────────────────────┐
///  │ Running on...             │ Use this baseUrl                          │
///  ├───────────────────────────┼─────────────────────────────────────────┤
///  │ iOS Simulator (Mac)       │ http://127.0.0.1:5001/api                 │
///  │ Android Emulator          │ http://10.0.2.2:5001/api                  │
///  │ Real phone (same Wi-Fi)   │ http://192.168.x.x:5001/api  (Mac LAN IP) │
///  └───────────────────────────┴─────────────────────────────────────────┘
///
/// Find your Mac's local IP for real-device testing:
///   System Settings → Wi-Fi → Details   (or run `ipconfig getifaddr en0`)
///
/// NOTE: a real phone CANNOT reach 127.0.0.1 or 10.0.2.2 — those only work in
/// simulators/emulators. Use your Mac's LAN IP, and make sure the phone is on
/// the same Wi-Fi network as your Mac.
class ApiConfig {
  /// 👇 EDIT THIS LINE to switch environments.
  /// Default targets the ANDROID EMULATOR (10.0.2.2 maps to your Mac's localhost).
  ///   • iOS Simulator: change to  http://127.0.0.1:5001/api
  ///   • Real phone:    change to  http://YOUR_MAC_LAN_IP:5001/api
  static const String baseUrl = 'http://10.0.2.2:5001/api';

  /// Per-request network timeout.
  static const Duration timeout = Duration(seconds: 20);
}
