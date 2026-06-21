import 'package:get/get.dart';
import 'package:stadiumreservationsystem/controllers/StorageService.dart';
import 'package:stadiumreservationsystem/controllers/api_client.dart';
import 'package:stadiumreservationsystem/controllers/authControllers.dart';

class PlayerPointsController extends GetxController {
  RxInt points = 0.obs;
  RxBool isLoading = false.obs;
  RxMap<dynamic, dynamic> rules = {}.obs;

  final StorageService storage = Get.find<StorageService>();
  final Authcontroller authcontroller = Get.find<Authcontroller>();
  final ApiClient api = Get.find<ApiClient>();

  void updatePoints(int newPoints) {
    points.value = newPoints;
  }

  // 🔥 SETTINGS (DIO)
  Future<Map<dynamic, dynamic>> getSettings() async {
    try {
      final response = await api.dio.get("auth/settings");

      if (response.statusCode == 200) {
        rules.value = response.data;
        return response.data;
      }

      throw Exception('Failed to load settings');
    } catch (e) {
      return {};
    }
  }

  // 🔥 PLAYER POINTS (DIO)
  Future<void> fetchPlayerPoints() async {
    try {
      isLoading.value = true;

      final token = storage.getToken();
      final userData = authcontroller.getData(token);

      final userId = userData?['userid'];

      if (userId == null) {
        throw Exception('Invalid user id');
      }

      final response = await api.dio.get("auth/user/$userId");

      if (response.statusCode == 200) {
        final data = response.data;

        updatePoints(data['points_balance'] ?? 0);
      } else {
        throw Exception('Failed to load player points');
      }
    } catch (e) {
      if (Get.context != null) {
        Get.snackbar('Error', e.toString());
      }
    } finally {
      isLoading.value = false;
    }
  }

  @override
  void onInit() {
    super.onInit();
    fetchPlayerPoints();
  }
}