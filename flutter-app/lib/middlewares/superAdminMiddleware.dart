import 'package:flutter/material.dart';
import 'package:get/get.dart';
import 'package:stadiumreservationsystem/controllers/authControllers.dart';

class Superadminmiddleware extends GetMiddleware {
  @override
  RouteSettings? redirect(String? route) {
    final auth = Get.find<Authcontroller>();
    final data = auth.getData(auth.token.value);
    if (data == null || data['role'] != 'superadmin') {
      return const RouteSettings(name: '/superadmin');
    }
    return null;
  }
}
