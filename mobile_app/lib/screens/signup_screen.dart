import 'dart:convert';
import 'package:flutter/material.dart';

import '../core/api_client.dart';
import '../core/secure_storage.dart';
import '../core/theme.dart';
import '../core/validators.dart';
import '../models/country.dart';
import '../models/user.dart';
import '../widgets/custom_text_field.dart';
import '../widgets/password_rules.dart';
import '../widgets/primary_button.dart';
import 'dashboard_screen.dart';
import 'login_screen.dart';

class SignupScreen extends StatefulWidget {
  const SignupScreen({super.key});

  @override
  State<SignupScreen> createState() => _SignupScreenState();
}

class _SignupScreenState extends State<SignupScreen> {
  final _formKey = GlobalKey<FormState>();
  final _fullName = TextEditingController();
  final _email = TextEditingController();
  final _phone = TextEditingController();
  final _password = TextEditingController();
  final _confirm = TextEditingController();

  List<Country> _countries = [];
  Country? _country;
  bool _loadingCountries = true;
  bool _loading = false;

  @override
  void initState() {
    super.initState();
    _loadCountries();
  }

  @override
  void dispose() {
    _fullName.dispose();
    _email.dispose();
    _phone.dispose();
    _password.dispose();
    _confirm.dispose();
    super.dispose();
  }

  Future<void> _loadCountries() async {
    try {
      final data = await ApiClient.instance.get('/countries');
      final list = (data['countries'] as List)
          .map((e) => Country.fromJson(e as Map<String, dynamic>))
          .toList();
      setState(() {
        _countries = list;
        _loadingCountries = false;
      });
    } catch (e) {
      setState(() => _loadingCountries = false);
      if (mounted) {
        showSnack(context, 'Could not load countries. Pull to retry.', isError: true);
      }
    }
  }

  Future<void> _signup() async {
    final formValid = _formKey.currentState!.validate();
    if (_country == null) {
      showSnack(context, 'Please select a country', isError: true);
      return;
    }
    if (!formValid) return;

    setState(() => _loading = true);
    try {
      final data = await ApiClient.instance.post('/auth/signup', {
        'fullName': _fullName.text.trim(),
        'email': _email.text.trim(),
        'country': _country!.iso, // backend accepts ISO code
        'countryCode': _country!.dialCode,
        'phoneNumber': _phone.text.trim(),
        'password': _password.text,
        'confirmPassword': _confirm.text,
      });

      // Backend returns a token so we can log the user straight in.
      final token = (data['token'] ?? '').toString();
      if (token.isNotEmpty && data['user'] != null) {
        await SecureStorage.saveToken(token);
        final user = User.fromJson(data['user'] as Map<String, dynamic>);
        await SecureStorage.saveUser(jsonEncode(user.toJson()));
        if (!mounted) return;
        showSnack(context, 'Account created! Welcome.');
        Navigator.of(context).pushAndRemoveUntil(
          MaterialPageRoute(builder: (_) => DashboardScreen(user: user)),
          (route) => false,
        );
      } else {
        // Fallback: go to login.
        if (!mounted) return;
        showSnack(context, 'Account created. Please log in.');
        Navigator.of(context).pushReplacement(
          MaterialPageRoute(builder: (_) => const LoginScreen()),
        );
      }
    } on ApiException catch (e) {
      if (!mounted) return;
      // Surface field-specific messages where possible.
      final msg = e.errors.isNotEmpty ? e.errors.values.first : e.message;
      showSnack(context, msg, isError: true);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Create account')),
      body: SafeArea(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(24),
          child: Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const AuthHeader(
                  title: 'Create your account',
                  subtitle: 'Join Auth Portal in a few seconds',
                ),
                CustomTextField(
                  label: 'Full name',
                  controller: _fullName,
                  hint: 'Jane Doe',
                  prefix: const Icon(Icons.person_outline),
                  validator: Validators.fullName,
                ),
                CustomTextField(
                  label: 'Email',
                  controller: _email,
                  hint: 'you@example.com',
                  keyboardType: TextInputType.emailAddress,
                  prefix: const Icon(Icons.email_outlined),
                  validator: Validators.email,
                ),
                _countryField(),
                CustomTextField(
                  label: 'Phone number',
                  controller: _phone,
                  hint: _country == null ? '70 123 456' : 'e.g. 70123456',
                  keyboardType: TextInputType.phone,
                  prefix: _country == null
                      ? const Icon(Icons.phone_outlined)
                      : Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 12),
                          child: Align(
                            widthFactor: 1,
                            child: Text(_country!.dialCode,
                                style: const TextStyle(
                                    fontWeight: FontWeight.w600, fontSize: 15)),
                          ),
                        ),
                  validator: Validators.phone,
                ),
                CustomTextField(
                  label: 'Password',
                  controller: _password,
                  hint: '••••••••',
                  obscure: true,
                  prefix: const Icon(Icons.lock_outline),
                  onChanged: (_) => setState(() {}),
                  validator: Validators.password,
                ),
                PasswordRules(password: _password.text),
                CustomTextField(
                  label: 'Confirm password',
                  controller: _confirm,
                  hint: '••••••••',
                  obscure: true,
                  textInputAction: TextInputAction.done,
                  prefix: const Icon(Icons.lock_outline),
                  validator: (v) => Validators.confirm(_password.text, v),
                ),
                const SizedBox(height: 6),
                PrimaryButton(label: 'Create account', loading: _loading, onPressed: _signup),
                const SizedBox(height: 16),
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    const Text('Already have an account? ',
                        style: TextStyle(color: AppColors.muted)),
                    GestureDetector(
                      onTap: () => Navigator.of(context).pop(),
                      child: const Text('Log in',
                          style: TextStyle(
                              color: AppColors.primary, fontWeight: FontWeight.w600)),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _countryField() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const Text('Country',
            style: TextStyle(fontWeight: FontWeight.w600, fontSize: 13)),
        const SizedBox(height: 6),
        DropdownButtonFormField<Country>(
          value: _country,
          isExpanded: true,
          decoration: const InputDecoration(prefixIcon: Icon(Icons.public)),
          hint: Text(_loadingCountries ? 'Loading countries…' : 'Select country'),
          items: _countries
              .map((c) => DropdownMenuItem(value: c, child: Text(c.label)))
              .toList(),
          onChanged: _loadingCountries
              ? null
              : (c) => setState(() => _country = c),
          validator: (_) => _country == null ? 'Country is required' : null,
        ),
        const SizedBox(height: 14),
      ],
    );
  }
}
