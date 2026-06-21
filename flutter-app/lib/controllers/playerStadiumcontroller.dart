import 'dart:async';

import 'package:geolocator/geolocator.dart';
import 'package:get/get.dart';
import 'package:stadiumreservationsystem/controllers/StorageService.dart';
import 'package:stadiumreservationsystem/controllers/api_client.dart';
import 'package:stadiumreservationsystem/controllers/authControllers.dart';
import 'package:stadiumreservationsystem/services/socketService.dart';

class PlayerStadiumcontroller extends GetxController {
  RxString errorMessage = ''.obs;
  RxInt indexPage = 0.obs;
  RxList<int> favoriteIds = <int>[].obs;

  final storage = Get.find<StorageService>();
  final authcontroller = Get.find<Authcontroller>();
  final ApiClient api = Get.find<ApiClient>();

  StreamSubscription<Position>? _sub;

  Socketservice get socket => Get.find<Socketservice>();
  // void startLocationTracking(int userId) {
  //   _sub =
  //       Geolocator.getPositionStream(
  //         locationSettings: const LocationSettings(
  //           accuracy: LocationAccuracy.high,
  //           distanceFilter: 5,
  //         ),
  //       ).listen((position) {
  //         print(";;;;;;;;;;;;;;;;;;;;;;;;;;;;;;;");
  //         socket.sendUserLocation(
  //           userId: userId,
  //           latitude: position.latitude,
  //           longitude: position.longitude,
  //         );
  //       });
  // }

  void stopLocationTracking() {
    _sub?.cancel();
  }

  @override
  void onReady() {
    super.onReady();

    final token = authcontroller.token.value;

    if (token.isNotEmpty) {
      final user = authcontroller.getData(token);

      if (user != null) {
        socket.connect(token);
        socket.registerUser();
        // startLocationTracking(user['userid']);
      }
    }
  }

  // ---------------- PAGE ----------------
  void changePage(int index) {
    if (index == 0) {
      getPayments();
    }
    if (index == 2) {
      authcontroller.setTypeAsRead("bookings");
    }
    indexPage.value = index;
  }

  // ---------------- FAVORITES ----------------
  void addLocalFavorite(int stadiumId) {
    favoriteIds.add(stadiumId);
  }

  void removeLocalFavorite(int stadiumId) {
    favoriteIds.remove(stadiumId);
  }

  bool isFavorite(int stadiumId) {
    return favoriteIds.contains(stadiumId);
  }

  Future<void> loadFavorites(int userId) async {
    try {
      final response = await api.dio.get("stadium/getfavorites/$userId");

      final data = response.data;

      favoriteIds.value = List<int>.from(data.map((e) => e['id']));
    } catch (e) {
      print("Load favorites error: $e");
    }
  }

  Future<void> toggleFavorite(int stadiumId) async {
    try {
      final user = authcontroller.getData(storage.getToken());
      if (user == null) {
        return;
      }
      final response = await api.dio.post(
        "stadium/togglefavorites",
        data: {"user_id": user['userid'], "stadium_id": stadiumId},
      );

      final data = response.data;

      if (data['status'] == "added") {
        addLocalFavorite(stadiumId);
      } else {
        removeLocalFavorite(stadiumId);
      }
    } catch (e) {
      print("Favorite error: $e");
    }
  }

  // ---------------- STADIUMS ----------------
  Future<List> showStadiums() async {
    try {
      final response = await api.dio.get("stadium/getStadiums");

      return response.data;
    } catch (err) {
      errorMessage.value = "Error ${err.toString()}";
      return [];
    }
  }

  String getStadiumImage(String stadiumPath) {
    return "${storage.serverPath}$stadiumPath";
  }

  Future<List> getTimeSlots() async {
    try {
      final response = await api.dio.get("stadium/slots");
      return response.data ?? [];
    } catch (e) {
      errorMessage.value = "Error ${e.toString()}";
      return [];
    }
  }

  Future<dynamic> getStadium(int stadiumid) async {
    try {
      final response = await api.dio.get("stadium/getStadium/$stadiumid");

      return response.data;
    } catch (err) {
      errorMessage.value = "Error ${err.toString()}";
      return null;
    }
  }

  // ---------------- PAYMENTS ----------------
  Future<List> getPayments() async {
    try {
      final user = authcontroller.getData(storage.getToken());

      final response = await api.dio.get(
        "reserve/getpayments/${user!['userid']}",
      );

      return response.data;
    } catch (err) {
      errorMessage.value = "Error ${err.toString()}";
      return [];
    }
  }

  Future<List> getReviews() async {
    try {
      final user = authcontroller.getData(storage.getToken());
      final response = await api.dio.get(
        "reserve/getratingsuser/${user!['userid']}",
      );
      print("Reviews: ${response.data}");
      return response.data;
    } catch (e) {
      errorMessage.value = "Error ${e.toString()}";
      return [];
    }
  }

  Future<bool> checkIfIHaveOTP() async {
    try {
      final user = authcontroller.getData(storage.getToken());
      if (user == null) {
        return false;
      }
      final response = await api.dio.get(
        "reserve/checkotp/${user['userid']}",
      );

      return response.data['status'] == 'success' ? true : false;
    } catch (e) {
      errorMessage.value = "Error ${e.toString()}";
      return false;
    }
  }

  Future<bool> sendOtp(String email) async {
    try {
      final response = await api.dio.post(
        "reserve/sendotp",
        data: {"email": email},
      );

      if (response.data['status'] == 'success') {
        return true;
      } else {
        return false;
      }
    } catch (e) {
      errorMessage.value = "Error ${e.toString()}";
      return false;
    }
  }

  Future<bool> verifyOtp(String otp) async {
    try {
      final user = authcontroller.getData(storage.getToken());
      if (user == null) {
        return false;
      }
      final response = await api.dio.get(
        "reserve/verifyotp",
        data: {"userid": user['userid'], "otp": otp},
      );

      if (response.data['status'] == 'success') {
        return true;
      } else {
        return false;
      }
    } catch (e) {
      errorMessage.value = "Error ${e.toString()}";
      return false;
    }
  }

  Future<bool> resetPassword(String newPassword) async {
    try {
      final user = authcontroller.getData(storage.getToken());
      if (user == null) {
        return false;
      }
      final response = await api.dio.put(
        "auth/resetpassword",
        data: {"userid": user['userid'], "new_password": newPassword},
      );

      if (response.data['status'] == 'success') {
        return true;
      } else {
        return false;
      }
    } catch (e) {
      errorMessage.value = "Error ${e.toString()}";
      return false;
    }
  }

  Future getDetailsStadium(int stadiumid) async {
    try {
      final user = authcontroller.getData(storage.getToken());
      final response = await api.dio.get(
        "stadium/getdetailsuserwithstadium/$stadiumid",
        data: {"userid": user!['userid']},
      );

      return response.data;
    } catch (err) {
      errorMessage.value = "Error ${err.toString()}";
      return null;
    }
  }

  // ---------------- INIT ----------------
  @override
  void onInit() async {
    super.onInit();

    final user = authcontroller.getData(storage.getToken());

    if (user != null) {
      await loadFavorites(user['userid']);
    }
  }
}
