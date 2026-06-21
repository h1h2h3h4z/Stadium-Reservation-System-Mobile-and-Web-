import 'package:get/get.dart';
import 'package:stadiumreservationsystem/controllers/StorageService.dart';
import 'package:stadiumreservationsystem/controllers/api_client.dart';
import 'package:stadiumreservationsystem/controllers/authControllers.dart';

class LocationService {
  final ApiClient api = Get.find<ApiClient>();
  final StorageService storage = Get.find<StorageService>();
  final authcontroller = Get.find<Authcontroller>();
  Future<void> sendLocation(double lat, double lng, double? speed) async {
    try {
      final storage = Get.find<StorageService>();
      final api = Get.find<ApiClient>();

      final token = storage.getRefreshToken();

      if (token.isEmpty) return;
      final userid = authcontroller.getData(storage.getToken())!['userid'];
      await api.dio.post(
        "stadium/userlivelocation/$userid",
        data: {"latitude": lat, "longitude": lng, "speed": speed ?? 0},
      );
    } catch (e) {
      print("API ERROR: $e");
    }
  }
}
