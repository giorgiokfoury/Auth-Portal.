import 'package:flutter/material.dart';

import '../core/api_client.dart';
import '../core/secure_storage.dart';
import '../core/theme.dart';
import '../models/user.dart';
import 'dashboard_screen.dart';
import 'login_screen.dart';

/// Splash / auth gate. Decides where to send the user:
/// - valid stored token  -> Dashboard
/// - no/expired token     -> Login
class SplashScreen extends StatefulWidget {
  const SplashScreen({super.key});

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen> {
  @override
  void initState() {
    super.initState();
    _decide();
  }

  Future<void> _decide() async {
    // Small delay so the splash is visible.
    await Future.delayed(const Duration(milliseconds: 600));
    final token = await SecureStorage.readToken();

    if (token == null || token.isEmpty) {
      _goTo(const LoginScreen());
      return;
    }

    // Validate the token against the backend.
    try {
      final data = await ApiClient.instance.get('/auth/me');
      final user = User.fromJson(data['user'] as Map<String, dynamic>);
      _goTo(DashboardScreen(user: user));
    } catch (_) {
      // Token invalid/expired or server unreachable -> clear and go to login.
      await SecureStorage.clear();
      _goTo(const LoginScreen());
    }
  }

  void _goTo(Widget screen) {
    if (!mounted) return;
    Navigator.of(context).pushReplacement(
      MaterialPageRoute(builder: (_) => screen),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.primary,
      body: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 84,
              height: 84,
              decoration: BoxDecoration(
                color: Colors.white,
                borderRadius: BorderRadius.circular(22),
              ),
              alignment: Alignment.center,
              child: const Text('A',
                  style: TextStyle(
                      fontSize: 44,
                      fontWeight: FontWeight.bold,
                      color: AppColors.primary)),
            ),
            const SizedBox(height: 22),
            const Text('Auth Portal',
                style: TextStyle(
                    color: Colors.white,
                    fontSize: 24,
                    fontWeight: FontWeight.bold)),
            const SizedBox(height: 28),
            const SizedBox(
              height: 26,
              width: 26,
              child: CircularProgressIndicator(strokeWidth: 2.6, color: Colors.white),
            ),
          ],
        ),
      ),
    );
  }
}
