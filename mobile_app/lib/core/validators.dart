/// Frontend validation helpers — mirror the backend rules so users get fast
/// feedback. The backend remains the source of truth.
class Validators {
  static final RegExp _email = RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$');

  static String? fullName(String? v) {
    final s = (v ?? '').trim();
    if (s.isEmpty) return 'Full name is required';
    if (s.length < 2) return 'Full name must be at least 2 characters';
    return null;
  }

  static String? email(String? v) {
    final s = (v ?? '').trim();
    if (s.isEmpty) return 'Email is required';
    if (!_email.hasMatch(s)) return 'Please enter a valid email address';
    return null;
  }

  static String? required(String? v, String label) {
    if ((v ?? '').trim().isEmpty) return '$label is required';
    return null;
  }

  static String? phone(String? v) {
    final s = (v ?? '').trim();
    if (s.isEmpty) return 'Phone number is required';
    if (RegExp(r'[A-Za-z]').hasMatch(s)) return 'Phone number must not contain letters';
    if (!RegExp(r'^[+0-9\s\-().]+$').hasMatch(s)) {
      return 'Phone number contains invalid characters';
    }
    final digits = s.replaceAll(RegExp(r'[^0-9]'), '');
    if (digits.length < 5) return 'Phone number is too short';
    return null;
  }

  /// Live password rule checklist. Returns a map of rule -> satisfied.
  static Map<String, bool> passwordChecks(String v) => {
        'length': v.length >= 8,
        'upper': RegExp(r'[A-Z]').hasMatch(v),
        'lower': RegExp(r'[a-z]').hasMatch(v),
        'number': RegExp(r'[0-9]').hasMatch(v),
        'special': RegExp(r'[^A-Za-z0-9]').hasMatch(v),
      };

  static String? password(String? v) {
    final s = v ?? '';
    if (s.isEmpty) return 'Password is required';
    final c = passwordChecks(s);
    if (!c['length']!) return 'Password must be at least 8 characters';
    if (!c['upper']!) return 'Password must contain an uppercase letter';
    if (!c['lower']!) return 'Password must contain a lowercase letter';
    if (!c['number']!) return 'Password must contain a number';
    if (!c['special']!) return 'Password must contain a special character';
    return null;
  }

  static String? confirm(String? password, String? confirm) {
    if ((confirm ?? '').isEmpty) return 'Please confirm your password';
    if (password != confirm) return 'Passwords do not match';
    return null;
  }
}
