import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

class AuthService extends ValueNotifier<String?> {
  AuthService() : super(null);
  final _storage = const FlutterSecureStorage();
  static const _key = 'jwt_token';

  Future<void> restore() async {
    value = await _storage.read(key: _key);
  }

  Future<void> saveToken(String token) async {
    await _storage.write(key: _key, value: token);
    value = token;
  }

  Future<void> logout() async {
    value = null;
    await _storage.delete(key: _key);
  }
}
