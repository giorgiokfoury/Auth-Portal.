/// A country option from `GET /api/countries`: { iso, name, dialCode }.
class Country {
  final String iso;
  final String name;
  final String dialCode;

  Country({required this.iso, required this.name, required this.dialCode});

  factory Country.fromJson(Map<String, dynamic> j) => Country(
        iso: (j['iso'] ?? '').toString(),
        name: (j['name'] ?? '').toString(),
        dialCode: (j['dialCode'] ?? '').toString(),
      );

  String get label => '$name ($dialCode)';
}
