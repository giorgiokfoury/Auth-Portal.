import 'package:flutter/material.dart';
import '../core/theme.dart';
import '../core/validators.dart';

/// Live password checklist. Pass the current password text; it shows which
/// rules are satisfied as the user types.
class PasswordRules extends StatelessWidget {
  final String password;
  const PasswordRules({super.key, required this.password});

  @override
  Widget build(BuildContext context) {
    final checks = Validators.passwordChecks(password);
    const rules = [
      ['length', 'At least 8 characters'],
      ['upper', 'One uppercase letter'],
      ['lower', 'One lowercase letter'],
      ['number', 'One number'],
      ['special', 'One special character'],
    ];

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        for (final r in rules) _row(checks[r[0]] ?? false, r[1]),
        const SizedBox(height: 8),
      ],
    );
  }

  Widget _row(bool ok, String text) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 2),
      child: Row(
        children: [
          Icon(
            ok ? Icons.check_circle : Icons.circle_outlined,
            size: 16,
            color: ok ? AppColors.success : AppColors.muted,
          ),
          const SizedBox(width: 8),
          Text(
            text,
            style: TextStyle(
              fontSize: 12.5,
              color: ok ? AppColors.success : AppColors.muted,
            ),
          ),
        ],
      ),
    );
  }
}
