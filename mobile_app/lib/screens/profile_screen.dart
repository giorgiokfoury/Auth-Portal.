import 'dart:convert';
import 'package:flutter/material.dart';

import '../core/api_client.dart';
import '../core/secure_storage.dart';
import '../core/theme.dart';
import '../core/validators.dart';
import '../models/country.dart';
import '../models/user.dart';
import '../widgets/custom_text_field.dart';
import '../widgets/primary_button.dart';

class ProfileScreen extends StatefulWidget {
  final User user;
  const ProfileScreen({super.key, required this.user});

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  final _formKey = GlobalKey<FormState>();
  final _fullName = TextEditingController();
  final _email = TextEditingController();
  final _phone = TextEditingController();

  List<Country> _countries = [];
  Country? _country;
  bool _loading = true;
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    _init();
  }

  @override
  void dispose() {
    _fullName.dispose();
    _email.dispose();
    _phone.dispose();
    super.dispose();
  }

  Future<void> _init() async {
    try {
      // Load countries + fresh profile in parallel.
      final results = await Future.wait([
        ApiClient.instance.get('/countries'),
        ApiClient.instance.get('/profile'),
      ]);

      final countries = (results[0]['countries'] as List)
          .map((e) => Country.fromJson(e as Map<String, dynamic>))
          .toList();
      final user = User.fromJson(results[1]['user'] as Map<String, dynamic>);

      _fullName.text = user.fullName;
      _email.text = user.email;
      _phone.text = user.phoneNumber;

      // Match the stored country by name or ISO.
      Country? match;
      for (final c in countries) {
        if (c.name == user.country || c.iso == user.country) {
          match = c;
          break;
        }
      }

      setState(() {
        _countries = countries;
        _country = match;
        _loading = false;
      });
    } on ApiException catch (e) {
      setState(() => _loading = false);
      if (!mounted) return;
      showSnack(context, e.message, isError: true);
    }
  }

  Future<void> _save() async {
    if (_country == null) {
      showSnack(context, 'Please select a country', isError: true);
      return;
    }
    if (!_formKey.currentState!.validate()) return;

    setState(() => _saving = true);
    try {
      final data = await ApiClient.instance.put('/profile', {
        'fullName': _fullName.text.trim(),
        'email': _email.text.trim(),
        'country': _country!.iso,
        'countryCode': _country!.dialCode,
        'phoneNumber': _phone.text.trim(),
      });

      final updated = User.fromJson(data['user'] as Map<String, dynamic>);
      await SecureStorage.saveUser(jsonEncode(updated.toJson()));
      if (!mounted) return;
      showSnack(context, data['message']?.toString() ?? 'Profile updated successfully');
      Navigator.of(context).pop(updated); // return updated user to dashboard
    } on ApiException catch (e) {
      if (!mounted) return;
      final msg = e.errors.isNotEmpty ? e.errors.values.first : e.message;
      showSnack(context, msg, isError: true);
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Profile')),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : SafeArea(
              child: SingleChildScrollView(
                padding: const EdgeInsets.all(24),
                child: Form(
                  key: _formKey,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      CustomTextField(
                        label: 'Full name',
                        controller: _fullName,
                        prefix: const Icon(Icons.person_outline),
                        validator: Validators.fullName,
                      ),
                      CustomTextField(
                        label: 'Email',
                        controller: _email,
                        keyboardType: TextInputType.emailAddress,
                        prefix: const Icon(Icons.email_outlined),
                        validator: Validators.email,
                      ),
                      _countryField(),
                      CustomTextField(
                        label: 'Phone number',
                        controller: _phone,
                        keyboardType: TextInputType.phone,
                        textInputAction: TextInputAction.done,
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
                      const SizedBox(height: 6),
                      PrimaryButton(label: 'Save changes', loading: _saving, onPressed: _save),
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
          items: _countries
              .map((c) => DropdownMenuItem(value: c, child: Text(c.label)))
              .toList(),
          onChanged: (c) => setState(() => _country = c),
          validator: (_) => _country == null ? 'Country is required' : null,
        ),
        const SizedBox(height: 14),
      ],
    );
  }
}
