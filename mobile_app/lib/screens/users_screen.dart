import 'package:flutter/material.dart';

import '../core/api_client.dart';
import '../core/theme.dart';
import '../core/validators.dart';
import '../models/country.dart';
import '../models/user.dart';
import '../widgets/custom_text_field.dart';
import '../widgets/password_rules.dart';
import '../widgets/primary_button.dart';

class UsersScreen extends StatefulWidget {
  const UsersScreen({super.key});

  @override
  State<UsersScreen> createState() => _UsersScreenState();
}

class _UsersScreenState extends State<UsersScreen> {
  List<User> _users = [];
  List<Country> _countries = [];
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final results = await Future.wait([
        ApiClient.instance.get('/users'),
        ApiClient.instance.get('/countries'),
      ]);
      setState(() {
        _users = (results[0]['users'] as List)
            .map((e) => User.fromJson(e as Map<String, dynamic>))
            .toList();
        _countries = (results[1]['countries'] as List)
            .map((e) => Country.fromJson(e as Map<String, dynamic>))
            .toList();
        _loading = false;
      });
    } on ApiException catch (e) {
      setState(() {
        _loading = false;
        _error = e.message;
      });
    }
  }

  Future<void> _delete(User u) async {
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Delete user?'),
        content: Text('Delete "${u.fullName}" (${u.email})? This cannot be undone.'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Cancel')),
          TextButton(
            onPressed: () => Navigator.pop(ctx, true),
            child: const Text('Delete', style: TextStyle(color: AppColors.error)),
          ),
        ],
      ),
    );
    if (ok != true) return;

    try {
      await ApiClient.instance.delete('/users/${u.id}');
      if (!mounted) return;
      showSnack(context, 'User deleted successfully');
      _load();
    } on ApiException catch (e) {
      if (!mounted) return;
      showSnack(context, e.message, isError: true);
    }
  }

  void _openForm({User? user}) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.white,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (_) => _UserFormSheet(
        countries: _countries,
        user: user,
        onSaved: () {
          Navigator.pop(context);
          _load();
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Users')),
      floatingActionButton: FloatingActionButton.extended(
        backgroundColor: AppColors.primary,
        foregroundColor: Colors.white,
        onPressed: _countries.isEmpty ? null : () => _openForm(),
        icon: const Icon(Icons.add),
        label: const Text('Add user'),
      ),
      body: _buildBody(),
    );
  }

  Widget _buildBody() {
    if (_loading) return const Center(child: CircularProgressIndicator());

    if (_error != null) {
      return _centered(Icons.error_outline, _error!, retry: true);
    }

    if (_users.isEmpty) {
      return _centered(Icons.group_outlined, 'No users yet. Add the first one!');
    }

    return RefreshIndicator(
      onRefresh: _load,
      child: ListView.separated(
        padding: const EdgeInsets.all(16),
        itemCount: _users.length,
        separatorBuilder: (_, __) => const SizedBox(height: 10),
        itemBuilder: (_, i) {
          final u = _users[i];
          return Container(
            decoration: BoxDecoration(
              color: Colors.white,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(color: AppColors.border),
            ),
            child: ListTile(
              contentPadding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
              leading: CircleAvatar(
                backgroundColor: AppColors.primaryLight,
                child: Text(
                  u.fullName.isNotEmpty ? u.fullName[0].toUpperCase() : '?',
                  style: const TextStyle(
                      color: AppColors.primary, fontWeight: FontWeight.bold),
                ),
              ),
              title: Text(u.fullName, style: const TextStyle(fontWeight: FontWeight.w600)),
              subtitle: Text('${u.email}\n${u.phoneE164} • ${u.country}'),
              isThreeLine: true,
              trailing: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  IconButton(
                    icon: const Icon(Icons.edit_outlined, color: AppColors.primary),
                    onPressed: () => _openForm(user: u),
                  ),
                  IconButton(
                    icon: const Icon(Icons.delete_outline, color: AppColors.error),
                    onPressed: () => _delete(u),
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }

  Widget _centered(IconData icon, String text, {bool retry = false}) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(28),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, size: 52, color: AppColors.muted),
            const SizedBox(height: 14),
            Text(text, textAlign: TextAlign.center, style: const TextStyle(color: AppColors.muted)),
            if (retry) ...[
              const SizedBox(height: 16),
              SizedBox(
                width: 160,
                child: PrimaryButton(label: 'Retry', onPressed: _load),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

/// Bottom-sheet form used for both creating and editing a user.
class _UserFormSheet extends StatefulWidget {
  final List<Country> countries;
  final User? user; // null = create
  final VoidCallback onSaved;

  const _UserFormSheet({required this.countries, required this.user, required this.onSaved});

  @override
  State<_UserFormSheet> createState() => _UserFormSheetState();
}

class _UserFormSheetState extends State<_UserFormSheet> {
  final _formKey = GlobalKey<FormState>();
  final _fullName = TextEditingController();
  final _email = TextEditingController();
  final _phone = TextEditingController();
  final _password = TextEditingController();
  Country? _country;
  bool _saving = false;

  bool get _isEdit => widget.user != null;

  @override
  void initState() {
    super.initState();
    final u = widget.user;
    if (u != null) {
      _fullName.text = u.fullName;
      _email.text = u.email;
      _phone.text = u.phoneNumber;
      for (final c in widget.countries) {
        if (c.name == u.country || c.iso == u.country) {
          _country = c;
          break;
        }
      }
    }
  }

  @override
  void dispose() {
    _fullName.dispose();
    _email.dispose();
    _phone.dispose();
    _password.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    if (_country == null) {
      showSnack(context, 'Please select a country', isError: true);
      return;
    }
    if (!_formKey.currentState!.validate()) return;

    final body = <String, dynamic>{
      'fullName': _fullName.text.trim(),
      'email': _email.text.trim(),
      'country': _country!.iso,
      'countryCode': _country!.dialCode,
      'phoneNumber': _phone.text.trim(),
    };
    // Password: required on create, optional on edit.
    if (_password.text.isNotEmpty) {
      body['password'] = _password.text;
      body['confirmPassword'] = _password.text;
    }

    setState(() => _saving = true);
    try {
      if (_isEdit) {
        await ApiClient.instance.put('/users/${widget.user!.id}', body);
      } else {
        await ApiClient.instance.post('/users', body);
      }
      if (!mounted) return;
      showSnack(context, _isEdit ? 'User updated successfully' : 'User created successfully');
      widget.onSaved();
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
    // Account for the keyboard so the sheet scrolls above it.
    final bottomInset = MediaQuery.of(context).viewInsets.bottom;
    return Padding(
      padding: EdgeInsets.only(bottom: bottomInset),
      child: DraggableScrollableSheet(
        expand: false,
        initialChildSize: 0.85,
        maxChildSize: 0.95,
        builder: (_, controller) => SingleChildScrollView(
          controller: controller,
          padding: const EdgeInsets.fromLTRB(20, 18, 20, 24),
          child: Form(
            key: _formKey,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Center(
                  child: Container(
                    width: 40,
                    height: 4,
                    margin: const EdgeInsets.only(bottom: 16),
                    decoration: BoxDecoration(
                      color: AppColors.border,
                      borderRadius: BorderRadius.circular(2),
                    ),
                  ),
                ),
                Text(_isEdit ? 'Edit user' : 'Add user',
                    style: const TextStyle(fontSize: 19, fontWeight: FontWeight.bold)),
                const SizedBox(height: 18),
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
                  label: _isEdit ? 'Password (leave blank to keep)' : 'Password',
                  controller: _password,
                  obscure: true,
                  prefix: const Icon(Icons.lock_outline),
                  onChanged: (_) => setState(() {}),
                  validator: (v) {
                    // Required only when creating; if typed on edit, must be valid.
                    if (!_isEdit) return Validators.password(v);
                    if ((v ?? '').isEmpty) return null;
                    return Validators.password(v);
                  },
                ),
                if (!_isEdit || _password.text.isNotEmpty)
                  PasswordRules(password: _password.text),
                const SizedBox(height: 6),
                PrimaryButton(
                  label: _isEdit ? 'Save changes' : 'Create user',
                  loading: _saving,
                  onPressed: _save,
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
          hint: const Text('Select country'),
          items: widget.countries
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
