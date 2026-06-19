import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// Securely stores the mobile auth token (and a cached user JSON string).
/// Uses Keychain on iOS and EncryptedSharedPreferences on Android.
class SecureStorage {
  // Uses Keychain on iOS and encrypted storage on Android by default.
  static const _storage = FlutterSecureStorage();

  static const _kToken = 'auth_token';
  static const _kUser = 'auth_user';

  static Future<void> saveToken(String token) =>
      _storage.write(key: _kToken, value: token);

  static Future<String?> readToken() => _storage.read(key: _kToken);

  static Future<void> saveUser(String userJson) =>
      _storage.write(key: _kUser, value: userJson);

  static Future<String?> readUser() => _storage.read(key: _kUser);

  /// Clears everything — used on logout.
  static Future<void> clear() async {
    await _storage.delete(key: _kToken);
    await _storage.delete(key: _kUser);
  }
}
