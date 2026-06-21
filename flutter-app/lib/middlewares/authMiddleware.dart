import 'package:flutter/material.dart';
import 'package:get/get_core/src/get_main.dart';
import 'package:get/get_instance/src/extension_instance.dart';
import 'package:get/get_navigation/src/routes/route_middleware.dart';
import 'package:stadiumreservationsystem/controllers/StorageService.dart';
import 'package:stadiumreservationsystem/controllers/authControllers.dart';
import 'package:stadiumreservationsystem/services/socketService.dart';

class Authmiddleware extends GetMiddleware {
  @override
  RouteSettings? redirect(String? route) {
    final storage = Get.find<StorageService>();
    final refreshToken = storage.getRefreshToken();
    final authcontroller = Get.find<Authcontroller>();
    final data = authcontroller.getData(refreshToken);
    final socket = Get.find<Socketservice>();
    final isValid =
        refreshToken.isNotEmpty && !storage.isTokenExpired(refreshToken);
    if (!isValid && route != '/login') {
      socket.disconnect();
      return const RouteSettings(name: '/login');
    }

    if (isValid && route == '/login' && data?['role'] == 'player') {
      return const RouteSettings(name: '/home');
    }
    if (isValid && route == '/login' && data?['role'] == 'superadmin') {
      return const RouteSettings(name: '/superadmin');
    }

    return null;
  }
}
