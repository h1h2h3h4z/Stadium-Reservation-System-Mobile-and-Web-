import 'dart:convert';
import 'package:flutter_stripe/flutter_stripe.dart';
import 'package:http/http.dart' as http;
import 'package:stadiumreservationsystem/view/homeUI/models/consts.dart';

class StripeService {
  StripeService._();
  static final StripeService instance = StripeService._();

  Future<void> makePayment() async {
    try {
      String? payementIntentClientSecret = await _createPaymentIntent(
        10,
        "usd",
      );
      if (payementIntentClientSecret == null) return;
      await Stripe.instance.initPaymentSheet(
        paymentSheetParameters: SetupPaymentSheetParameters(
          paymentIntentClientSecret: payementIntentClientSecret,
          merchantDisplayName: "Hussein zreik",
        ),
      );
      await _processPayment();
    } catch (e) {
      print(e);
    }
  }

  Future<void> _processPayment() async {
    try {
      await Stripe.instance.presentPaymentSheet();
      await Stripe.instance.confirmPaymentSheetPayment();
    } catch (e) {}
  }

  Future<String?> _createPaymentIntent(int amount, String currency) async {
    try {
      Map<String, dynamic> data = {
        "amount": _calculateAmount(amount), // ✅ correct
        "currency": currency, // ✅ correct
      };

      var response = await http.post(
        // ✅ await added
        Uri.parse("https://api.stripe.com/v1/payment_intents"),
        body: data,
        headers: {
          "Authorization": "Bearer $stripesecretKey",
          "Content-Type": "application/x-www-form-urlencoded",
        },
      );

      var body = jsonDecode(response.body); // ✅ decode JSON

      if (body != null && body['client_secret'] != null) {
        return body['client_secret']; // ✅ correct return
      }

      return null;
    } catch (e) {
      print(e);
      return null;
    }
  }

  String _calculateAmount(int amount) {
    return (amount * 100).toString(); // USD cents
  }
}
