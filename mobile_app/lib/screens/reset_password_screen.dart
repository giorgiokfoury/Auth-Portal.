import 'package:flutter/material.dart';

import '../core/api_client.dart';
import '../core/theme.dart';
import '../core/validators.dart';
import '../widgets/custom_text_field.dart';
import '../widgets/password_rules.dart';
import '../widgets/primary_button.dart';
import 'login_screen.dart';

/// Reset password flow for mobile.
///
/// How reset links work on mobile:
/// The backend emails a link like
///   http://127.0.0.1:5500/frontend/reset-password.html?token=THE_TOKEN
/// That link opens the WEB reset page. On mobile we offer a simple, reliable
/// alternative: the user pastes the `token` value from that link here, and we
/// call the same `POST /api/auth/reset-password` endpoint the web uses.
class ResetPasswordScreen extends StatefulWidget {
  /// Optionally pre-fill the token (e.g. if you wire up deep links later).
  final String? token;
  const ResetPasswordScreen({super.key, this.token});

  @override
  State<ResetPasswordScreen> createState() => _ResetPasswordScreenState();
}

class _ResetPasswordScreenState extends State<ResetPasswordScreen> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _token;
  final _password = TextEditingController();
  final _confirm = TextEditingController();
  bool _loading = false;

  @override
  void initState() {
    super.initState();
    _token = TextEditingController(text: widget.token ?? '');
  }

  @override
  void dispose() {
    _token.dispose();
    _password.dispose();
    _confirm.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _loading = true);
    try {
      await ApiClient.instance.post('/auth/reset-password', {
        'token': _token.text.trim(),
        'password': _password.text,
        'confirmPassword': _confirm.text,
      });
      if (!mounted) return;
      showSnack(context, 'Password reset successfully. Please log in.');
      Navigator.of(context).pushAndRemoveUntil(
        MaterialPageRoute(builder: (_) => const LoginScreen()),
        (route) => false,
      );
    } on ApiException catch (e) {
      if (!mounted) return;
      showSnack(context, e.message, isError: true);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Reset password')),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const AuthHeader(
                  title: 'Set a new password',
                  subtitle: 'Paste the token from your reset email',
                ),
                CustomTextField(
                  label: 'Reset token',
                  controller: _token,
                  hint: 'Paste the token from the email link',
                  prefix: const Icon(Icons.vpn_key_outlined),
                  validator: (v) => Validators.required(v, 'Reset token'),
                ),
                CustomTextField(
                  label: 'New password',
                  controller: _password,
                  hint: '••••••••',
                  obscure: true,
                  prefix: const Icon(Icons.lock_outline),
                  onChanged: (_) => setState(() {}),
                  validator: Validators.password,
                ),
                PasswordRules(password: _password.text),
                CustomTextField(
                  label: 'Confirm new password',
                  controller: _confirm,
                  hint: '••••••••',
                  obscure: true,
                  textInputAction: TextInputAction.done,
                  prefix: const Icon(Icons.lock_outline),
                  validator: (v) => Validators.confirm(_password.text, v),
                ),
                const SizedBox(height: 6),
                PrimaryButton(label: 'Reset password', loading: _loading, onPressed: _submit),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
