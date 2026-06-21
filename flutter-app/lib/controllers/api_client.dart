import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:get/get.dart';
import 'package:stadiumreservationsystem/controllers/StorageService.dart';
import 'package:stadiumreservationsystem/controllers/authControllers.dart';

class ApiClient {
  final Dio dio = Dio();
  final StorageService storage = Get.find<StorageService>();

  bool _isRefreshing = false;

  ApiClient() {
    dio.options.baseUrl = storage.serverPath;
    dio.options.connectTimeout = const Duration(seconds: 60);
    dio.options.receiveTimeout = const Duration(seconds: 60);
    dio.options.sendTimeout = const Duration(seconds: 30);
    dio.interceptors.add(
      InterceptorsWrapper(
        onRequest: (options, handler) {
          final token = storage.getToken();

          // ✅ Skip auth header for login/signup/refresh
          if (token.isNotEmpty &&
              !options.path.contains("login") &&
              !options.path.contains("signup") &&
              !options.path.contains("google-login") &&
              !options.path.contains("getrefreshaccesstoken")) {
            options.headers['Authorization'] = "Bearer $token";
          }

          return handler.next(options);
        },

        onError: (DioException error, handler) async {
          print(  "API Error: ${error.response?.statusCode} ${error.requestOptions.path} - ${error.message}"); // Debugging line
          print("Status: ${error.response?.statusCode}");
  print("Body: ${error.response?.data}");
          if (error.response?.statusCode == 401) {
            if (_isRefreshing) {
              return handler.next(error);
            }

            _isRefreshing = true;

            try {
              final authController = Get.find<Authcontroller>();

              // ✅ Use separate Dio for refresh
              final refreshDio = Dio();

              final refreshResponse = await refreshDio.get(
                "${storage.serverPath}auth/getrefreshaccesstoken",
                data: {"refreshToken": storage.getRefreshToken()},
              );

              // ❌ Refresh token expired
              if (refreshResponse.statusCode != 200 ||
                  refreshResponse.data["token"] == null) {
                throw Exception("Refresh failed");
              }

              final newToken = refreshResponse.data["token"];

              storage.setToken(newToken);
              authController.token.value = newToken;

              final request = error.requestOptions;
              request.headers["Authorization"] = "Bearer $newToken";

              final retryResponse = await dio.fetch(request);

              _isRefreshing = false;

              return handler.resolve(retryResponse);
            } catch (e) {
              _isRefreshing = false;

              final authController = Get.find<Authcontroller>();

              Get.defaultDialog(
                title: "Session Expired",
                middleText: "Your session has ended. Please login again.",
                textConfirm: "Login",
                confirmTextColor: Colors.white,
                barrierDismissible: false,
                onConfirm: () {
                  Get.back();
                  authController.logout();
                },
              );

              return handler.reject(error);
            }
          }

          return handler.next(error);
        },
      ),
    );
  }
}
