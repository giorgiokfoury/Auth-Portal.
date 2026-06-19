/// Mirrors the backend's `publicUser` shape returned by the API.
class User {
  final int id;
  final String fullName;
  final String email;
  final String country;
  final String countryCode;
  final String phoneNumber;
  final String phoneE164;
  final String? createdAt;
  final String? updatedAt;

  User({
    required this.id,
    required this.fullName,
    required this.email,
    required this.country,
    required this.countryCode,
    required this.phoneNumber,
    required this.phoneE164,
    this.createdAt,
    this.updatedAt,
  });

  factory User.fromJson(Map<String, dynamic> j) => User(
        id: (j['id'] ?? 0) as int,
        fullName: (j['fullName'] ?? '').toString(),
        email: (j['email'] ?? '').toString(),
        country: (j['country'] ?? '').toString(),
        countryCode: (j['countryCode'] ?? '').toString(),
        phoneNumber: (j['phoneNumber'] ?? '').toString(),
        phoneE164: (j['phoneE164'] ?? '').toString(),
        createdAt: j['createdAt']?.toString(),
        updatedAt: j['updatedAt']?.toString(),
      );

  Map<String, dynamic> toJson() => {
        'id': id,
        'fullName': fullName,
        'email': email,
        'country': country,
        'countryCode': countryCode,
        'phoneNumber': phoneNumber,
        'phoneE164': phoneE164,
        'createdAt': createdAt,
        'updatedAt': updatedAt,
      };
}
