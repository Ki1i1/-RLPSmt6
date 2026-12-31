import 'dart:convert';

import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';
import 'package:iot_mobile_app/services/api_service.dart';
import 'package:iot_mobile_app/services/auth_service.dart';

void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  test(
    'login menyimpan token, mengirim Bearer, lalu menghapus sesi saat 401',
    () async {
      FlutterSecureStorage.setMockInitialValues({});
      final auth = AuthService();
      final api = ApiService(
        auth: auth,
        client: MockClient((request) async {
          if (request.url.path == '/auth/login') {
            expect(jsonDecode(request.body), {
              'username': 'demo',
              'password': 'input',
            });
            return http.Response('{"access_token":"test-session"}', 201);
          }
          expect(request.headers['Authorization'], 'Bearer test-session');
          return http.Response('{}', 401);
        }),
      );
      addTearDown(api.close);
      await api.login('demo', 'input');
      final restored = AuthService();
      await restored.restore();
      expect(restored.value, 'test-session');
      await expectLater(
        api.fetchMobileDashboard(),
        throwsA(isA<ApiException>()),
      );
      await restored.restore();
      expect(restored.value, isNull);
      expect(auth.value, isNull);
    },
  );
}
