import 'dart:io';

import 'package:dio/dio.dart' as dio;
import 'package:flutter/material.dart';
import 'package:get/get.dart';
import 'package:flutter_stripe/flutter_stripe.dart';

import 'package:stadiumreservationsystem/controllers/StorageService.dart';
import 'package:stadiumreservationsystem/controllers/api_client.dart';
import 'package:stadiumreservationsystem/controllers/authControllers.dart';

class reserveStadiumcontroller extends GetxController {
  RxString errorMessage = ''.obs;
  RxBool successBooking = false.obs;
  RxBool loading = false.obs;

  final storage = Get.find<StorageService>();
  final authcontroller = Get.find<Authcontroller>();
  final ApiClient api = Get.find<ApiClient>();

  // ---------------- FORMATTERS ----------------
  String formatTime(TimeOfDay t) {
    return "${t.hour.toString().padLeft(2, '0')}:${t.minute.toString().padLeft(2, '0')}:00";
  }

  String formatDate(DateTime date) {
    return "${date.year}-${date.month.toString().padLeft(2, '0')}-${date.day.toString().padLeft(2, '0')}";
  }

  // ---------------- BOOKING ----------------
  Future<bool> reserveStadium({
    required String stadiumId,
    required DateTime bookingDate,
    required TimeOfDay startTime,
    required TimeOfDay endTime,
  }) async {
    try {
      loading.value = true;
      errorMessage.value = "";

      final user = authcontroller.getData(storage.getToken());

      final response = await api.dio.post(
        "reserve/addbooking",
        data: {
          "user_id": user!['userid'],
          "stadium_id": stadiumId,
          "booking_date": formatDate(bookingDate),
          "start_time": formatTime(startTime),
          "end_time": formatTime(endTime),
        },
      );

      final data = response.data;

      if (data['booking_id'] != null) {
        storage.setbookId(data['booking_id'].toString());
        return true;
      }

      errorMessage.value = "Booking failed";
      return false;
    } catch (e) {
      errorMessage.value = e.toString();
      return false;
    } finally {
      loading.value = false;
    }
  }

  // ---------------- BOOKING DETAILS ----------------
  Future<Map<String, dynamic>?> fetchBookingData(String bookingId) async {
    try {
      final response =
          await api.dio.get("reserve/bookingdetails/$bookingId");

      final data = response.data;

      if (data is List && data.isNotEmpty) {
        return data[0];
      }

      return null;
    } catch (e) {
      errorMessage.value = e.toString();
      return null;
    }
  }

  // ---------------- PAYMENT STATUS ----------------
  Future<bool> checkStadiumreservationPayment(String booking_id) async {
    try {
      final response = await api.dio.post(
        "reserve/bookingstatus",
        data: {"booking_id": booking_id},
      );

      return response.data['check'] == true;
    } catch (e) {
      errorMessage.value = "Error ${e.toString()}";
      return false;
    }
  }

  // ---------------- STRIPE PAYMENT ----------------
  Future<bool> handlePayPress(String bookingId, bool usePoints) async {
    try {
      final user = authcontroller.getData(storage.getToken());

      final response = await api.dio.post(
        "reserve/payment",
        data: {
          "booking_id": bookingId,
          "user_id": user!['userid'],
          "use_points": usePoints,
        },
      );

      final data = response.data;

      if (response.statusCode != 200) {
        Get.snackbar("Error", data['message'] ?? "Payment failed");
        return false;
      }

      final clientSecret = data["clientSecret"];

      await Stripe.instance.initPaymentSheet(
        paymentSheetParameters: SetupPaymentSheetParameters(
          paymentIntentClientSecret: clientSecret,
          merchantDisplayName: "Stadium App",
        ),
      );

      await Stripe.instance.presentPaymentSheet();

      final confirmResponse = await api.dio.post(
        "reserve/confirmpayment",
        data: {
          "booking_id": bookingId,
          "paymentIntentId": data['paymentIntentId'],
        },
      );

      return confirmResponse.statusCode == 200;
    } catch (e) {
      Get.snackbar("Error", e.toString());
      return false;
    }
  }

  // ---------------- WHISH PAYMENT (UPLOAD) ----------------
  Future<bool> handlePayPressWhish(
    String bookingId,
    File image,
    String uploadedBy,
    String note,
  ) async {
    try {
      dio.FormData formData = dio.FormData.fromMap({
        "booking_id": bookingId,
        "uploaded_by": uploadedBy,
        "note": note,
        "proove_image_url": await dio.MultipartFile.fromFile(
          image.path,
          filename: image.path.split('/').last,
        ),
      });

      final response = await api.dio.post(
        "reserve/paybywhish",
        data: formData,
      );

      return response.statusCode == 200;
    } catch (e) {
      errorMessage.value = e.toString();
      return false;
    }
  }

  // ---------------- CASH ----------------
  Future<void> handleByCash(String bookingId) async {
    try {
      await api.dio.post(
        "reserve/paybycash",
        data: {"booking_id": bookingId},
      );
    } catch (e) {
      errorMessage.value = e.toString();
    }
  }

  // ---------------- CHECK USER BOOKING ----------------
  Future<void> checkUserBookings() async {
    try {
      final user = authcontroller.getData(storage.getToken());

      final response = await api.dio.get(
        "reserve/checkbookinguser/${user!['userid']}",
      );

      final data = response.data;

      if (data['booking_id'] != null) {
        storage.setbookId(data['booking_id'].toString());
        storage.setPrice(data['total_price'].toString());
      }
      else{
         storage.clearBookId();
        storage.clearPrice();
      }
    } catch (e) {
      errorMessage.value = e.toString();
    }
  }

  // ---------------- FEATURES ----------------
  Future<List<Map<String, dynamic>>> getAllfeature() async {
    try {
      final response = await api.dio.get("stadium/getfeatures");

      return List<Map<String, dynamic>>.from(
        response.data.map((e) => {"id": e["id"], "name": e["name"]}),
      );
    } catch (e) {
      return [];
    }
  }

  // ---------------- REVIEW ----------------
  Future<void> submitReview(
    int bookingId,
    int stadiumId,
    int rating,
    String comment,
    

  ) async {
    try {
      final user = authcontroller.getData(storage.getToken());

      await api.dio.post(
        "reserve/submitreview",
        data: {
          "booking_id" : bookingId,
          "stadium_id": stadiumId,
          "rating": rating,
          "comment": comment,
          "user_id": user!['userid'],
        },
      );
    } catch (e) {
      errorMessage.value = e.toString();
    }
  }

  // ---------------- MY BOOKINGS ----------------
  Future<dynamic> getMybookings(int userid) async {
    try {
      final response =
          await api.dio.get("reserve/getmybookings/$userid");

      return response.data;
    } catch (e) {
      errorMessage.value = e.toString();
      return [];
    }
  }
}