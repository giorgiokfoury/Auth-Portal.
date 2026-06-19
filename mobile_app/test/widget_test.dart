// Unit tests for the Auth Portal validators (pure logic, no plugins needed).
import 'package:flutter_test/flutter_test.dart';
import 'package:auth_portal_mobile/core/validators.dart';

void main() {
  group('Email', () {
    test('rejects empty and invalid, accepts valid', () {
      expect(Validators.email(''), isNotNull);
      expect(Validators.email('nope'), isNotNull);
      expect(Validators.email('jane@example.com'), isNull);
    });
  });

  group('Password', () {
    test('enforces all rules', () {
      expect(Validators.password('abc'), isNotNull); // too short / missing rules
      expect(Validators.password('Demo@1234'), isNull); // satisfies all rules
    });

    test('checklist reflects rules', () {
      final c = Validators.passwordChecks('Demo@1234');
      expect(c['length'], isTrue);
      expect(c['upper'], isTrue);
      expect(c['lower'], isTrue);
      expect(c['number'], isTrue);
      expect(c['special'], isTrue);
    });
  });

  group('Phone', () {
    test('rejects letters, accepts digits', () {
      expect(Validators.phone('70abc456'), isNotNull);
      expect(Validators.phone('70123456'), isNull);
    });
  });

  group('Confirm password', () {
    test('must match', () {
      expect(Validators.confirm('Demo@1234', 'Demo@1234'), isNull);
      expect(Validators.confirm('Demo@1234', 'other'), isNotNull);
    });
  });
}
