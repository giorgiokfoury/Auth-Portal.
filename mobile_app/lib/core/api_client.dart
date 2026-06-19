import 'dart:convert';
import 'package:http/http.dart' as http;

import 'api_config.dart';
import 'secure_storage.dart';

/// Thrown when an API call fails. Carries a user-friendly [message],
/// optional per-field [errors] (matching the backend `errors` object),
/// and the HTTP [statusCode].
class ApiException implements Exception {
  final String message;
  final Map<String, String> errors;
  final int statusCode;

  ApiException(this.message, {this.errors = const {}, this.statusCode = 0});

  @override
  String toString() => message;
}

/// Central HTTP client. Sends `Authorization: Bearer <token>` automatically
/// when a token is stored, and decodes the backend's `{ success, message, ... }`
/// JSON responses. The web app keeps using cookies; mobile uses this Bearer flow.
class ApiClient {
  ApiClient._();
  static final ApiClient instance = ApiClient._();

  Uri _uri(String path) => Uri.parse('${ApiConfig.baseUrl}$path');

  Future<Map<String, String>> _headers() async {
    final headers = {'Content-Type': 'application/json'};
    final token = await SecureStorage.readToken();
    if (token != null && token.isNotEmpty) {
      headers['Authorization'] = 'Bearer $token';
    }
    return headers;
  }

  Future<dynamic> get(String path) => _send('GET', path);
  Future<dynamic> post(String path, [Map<String, dynamic>? body]) =>
      _send('POST', path, body);
  Future<dynamic> put(String path, [Map<String, dynamic>? body]) =>
      _send('PUT', path, body);
  Future<dynamic> delete(String path) => _send('DELETE', path);

  Future<dynamic> _send(String method, String path,
      [Map<String, dynamic>? body]) async {
    final headers = await _headers();
    final uri = _uri(path);
    late http.Response res;

    try {
      final encoded = body == null ? null : jsonEncode(body);
      final client = http.Client();
      switch (method) {
        case 'POST':
          res = await client
              .post(uri, headers: headers, body: encoded)
              .timeout(ApiConfig.timeout);
          break;
        case 'PUT':
          res = await client
              .put(uri, headers: headers, body: encoded)
              .timeout(ApiConfig.timeout);
          break;
        case 'DELETE':
          res = await client
              .delete(uri, headers: headers)
              .timeout(ApiConfig.timeout);
          break;
        default:
          res = await client.get(uri, headers: headers).timeout(ApiConfig.timeout);
      }
      client.close();
    } catch (e) {
      throw ApiException(
        'Cannot reach the server at ${ApiConfig.baseUrl}.\n'
        'Make sure the backend is running and the API URL is correct for your device.',
        statusCode: 0,
      );
    }

    Map<String, dynamic> data = {};
    if (res.body.isNotEmpty) {
      try {
        final decoded = jsonDecode(res.body);
        if (decoded is Map<String, dynamic>) data = decoded;
      } catch (_) {
        // non-JSON response (e.g. HTML error page)
      }
    }

    final ok = res.statusCode >= 200 && res.statusCode < 300;
    if (!ok || data['success'] == false) {
      final errors = <String, String>{};
      if (data['errors'] is Map) {
        (data['errors'] as Map).forEach((k, v) {
          errors[k.toString()] = v.toString();
        });
      }
      throw ApiException(
        (data['message'] ?? 'Request failed (${res.statusCode})').toString(),
        errors: errors,
        statusCode: res.statusCode,
      );
    }

    return data;
  }
}
