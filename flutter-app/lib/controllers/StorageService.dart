import 'dart:convert';

import 'package:get/get_state_manager/src/rx_flutter/rx_disposable.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'package:get/get.dart';

class StorageService extends GetxService {
  late SharedPreferences prefs;

  Future<StorageService> init() async {
    prefs = await SharedPreferences.getInstance();
    return this;
  }

  String ip = "192.168.1.111";
  String get serverPath => 'http://$ip:3000/';
  String get socketpath => 'http://$ip:3001/';
  String getToken() {
    return prefs.getString('token') ?? '';
  }

  String getRefreshToken() {
    return prefs.getString('refreshToken') ?? '';
  }

  String getBookId() {
    return prefs.getString('bookId') ?? '';
  }

  Future<void> setPrice(String price) async {
    await prefs.setString('price', price);
  }

  String getPrice() {
    return prefs.getString('price') ?? '';
  }

  void clearPrice() {
    prefs.remove("price");
  }

  Future<void> setRefreshToken(String token) async {
    await prefs.setString('refreshToken', token);
  }

  Future<void> setToken(String token) async {
    await prefs.setString('token', token);
  }

  Future<void> setbookId(String bookId) async {
    await prefs.setString('bookId', bookId);
  }

  void clearToken() {
    prefs.remove("token");
    prefs.remove("refreshToken");
  }

  void clearBookId() {
    prefs.remove("bookId");
  }

  bool isTokenExpired(String token) {
    try {
      final parts = token.split('.');
      if (parts.length != 3) return true;

      final payload = utf8.decode(
        base64Url.decode(base64Url.normalize(parts[1])),
      );

      final data = jsonDecode(payload);
      final exp = data['exp'];

      final now = DateTime.now().millisecondsSinceEpoch ~/ 1000;

      return now >= exp;
    } catch (e) {
      return true;
    }
  }
}
