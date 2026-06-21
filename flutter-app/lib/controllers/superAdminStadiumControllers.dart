import 'dart:convert';
import 'package:get/get.dart';
import 'package:http/http.dart' as http;
import 'package:stadiumreservationsystem/controllers/StorageService.dart';

class Superadminstadiumcontrollers extends GetxController {
  RxString errorMessage = ''.obs;
  var storage = Get.find<StorageService>();

  Future<void> addStadium(
    Map<String, dynamic> stadiumData,
    List stadiumImages,
  ) async {
    try {
      var uri = Uri.parse("${storage.serverPath}stadium/addStadium");

      var request = http.MultipartRequest("POST", uri);

      request.headers['Authorization'] = "Bearer ${storage.getToken()}";

      // ================= DATA =================
      request.fields['stadiumname'] = stadiumData['name'];
      request.fields['description'] = stadiumData['description'];
      request.fields['location'] = stadiumData['location'] ?? '';
      request.fields['latitude'] = stadiumData['latitude'].toString();
      request.fields['longitude'] = stadiumData['longitude'].toString();
      request.fields['priceperhour'] = stadiumData['price_per_hour'].toString();
      request.fields['rating'] = stadiumData['rating'].toString();
      request.fields['admin_id'] = stadiumData['admin_id'].toString();

      request.fields['selecteddays'] = jsonEncode(stadiumData['availability']);

      // ================= IMAGES =================
      for (var image in stadiumImages) {
        request.files.add(
          await http.MultipartFile.fromPath('stadiumImages', image.path),
        );
      }

      var response = await request.send();
      var responseBody = await response.stream.bytesToString();

      if (response.statusCode == 200 || response.statusCode == 201) {
        Get.snackbar("Success", "Stadium added successfully");
      } else {
        errorMessage.value = 'Error';
        Get.snackbar("Error", responseBody);
      }
    } catch (e) {
      Get.snackbar("Error", e.toString());
    }
  }

  // ================= USERS =================

  Future<List<dynamic>> getAllUsers() async {
    try {
      var response = await http.get(
        Uri.parse("${storage.serverPath}auth/getAllusers"), // ✅ FIXED
        headers: {"Authorization": "Bearer ${storage.getToken()}"},
      );

      final data = jsonDecode(response.body);

      if (response.statusCode == 200) {
        return data['data'];
      } else {
        errorMessage.value = data['message'];
        return [];
      }
    } catch (e) {
      errorMessage.value = 'Error: ${e.toString()}';
      return [];
    }
  }

  Future<void> updateStadium(String stadiumName) async {}
  Future<void> deleteStadium(int stadiumId) async {}
  Future<List> showStadiums() async {
    try {
      var response = await http.get(
        Uri.parse("${storage.serverPath}stadium/getStadiums"), // ✅ FIXED
        headers: {"Authorization": "Bearer ${storage.getToken()}"},
      );

      final data = jsonDecode(response.body);
       
      if (response.statusCode == 200) {
        return data;
      } else {
        errorMessage.value = 'Error when get data';
        return [];
      }
    } catch (err) {
      errorMessage.value = "Error ${err.toString()}";
      return [];
    }
  }
  String getStadiumImage(String stadiumPath) {
    return "${storage.serverPath}$stadiumPath";
  }
}
