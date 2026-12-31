import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../providers/sensor_provider.dart';
import '../services/api_service.dart';
import '../services/auth_service.dart';

class AuthGate extends StatefulWidget {
  const AuthGate({super.key, required this.dashboard});
  final Widget dashboard;

  @override
  State<AuthGate> createState() => _AuthGateState();
}

class _AuthGateState extends State<AuthGate> {
  final auth = AuthService();
  late final api = ApiService(auth: auth);
  final username = TextEditingController();
  final password = TextEditingController();
  bool busy = true;
  String? error;

  @override
  void initState() {
    super.initState();
    run(() async {
      await auth.restore();
      if (auth.value == null &&
          kDebugMode &&
          const bool.fromEnvironment('DEMO_AUTO_LOGIN') &&
          const String.fromEnvironment('API_BASE_URL').isEmpty) {
        await api.login('admin', 'password123');
      }
    });
  }

  Future<void> run(Future<void> Function() action) async {
    setState(() {
      busy = true;
      error = null;
    });
    try {
      await action();
    } on ApiException catch (e) {
      error = e.message;
    } catch (_) {
      error = 'Gagal membuka sesi. Periksa koneksi dan penyimpanan perangkat.';
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  void dispose() {
    username.dispose();
    password.dispose();
    api.close();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) => ValueListenableBuilder<String?>(
    valueListenable: auth,
    builder: (context, token, _) {
      if (token != null) {
        return ChangeNotifierProvider(
          key: ValueKey(token),
          create: (_) =>
              SensorProvider.connected(apiService: ApiService(auth: auth)),
          child: Scaffold(
            body: widget.dashboard,
            bottomNavigationBar: SafeArea(
              child: TextButton(
                onPressed: busy ? null : () => run(auth.logout),
                child: const Text('Keluar'),
              ),
            ),
          ),
        );
      }
      return Scaffold(
        body: SafeArea(
          child: Center(
            child: SingleChildScrollView(
              padding: const EdgeInsets.all(24),
              child: ConstrainedBox(
                constraints: const BoxConstraints(maxWidth: 360),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Text(
                      'Masuk ke SensorNodes',
                      style: Theme.of(context).textTheme.headlineSmall,
                    ),
                    TextField(
                      controller: username,
                      decoration: const InputDecoration(labelText: 'Username'),
                    ),
                    TextField(
                      controller: password,
                      obscureText: true,
                      decoration: const InputDecoration(labelText: 'Password'),
                    ),
                    if (error != null) Text(error!),
                    const SizedBox(height: 16),
                    FilledButton(
                      onPressed: busy
                          ? null
                          : () => run(() async {
                              await api.login(username.text, password.text);
                              password.clear();
                            }),
                      child: Text(busy ? 'Memeriksa…' : 'Masuk'),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ),
      );
    },
  );
}
