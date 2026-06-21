import 'package:flutter/material.dart';
import 'package:get/get.dart';
import 'package:stadiumreservationsystem/controllers/StorageService.dart';

// ignore: must_be_immutable
class StadiumCard extends StatelessWidget {
  final Map data;

   StadiumCard({super.key, required this.data});
  StorageService storage = Get.find<StorageService>();

  @override
  Widget build(BuildContext context) {
   
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      decoration: BoxDecoration(
        color: const Color(0xFF0A1420),
        borderRadius: BorderRadius.circular(16),
      ),
      child: Column(
        children: [
          // 🖼️ Image
          Container(
            height: 140,
            decoration: BoxDecoration(
              borderRadius: const BorderRadius.vertical(
                top: Radius.circular(16),
              ),
              image: DecorationImage(
                image: NetworkImage(
                  storage.serverPath+data['images'][0],
                ), // use your image
                fit: BoxFit.cover,
              ),
            ),
          ),

          // 📄 Info
          Padding(
            padding: const EdgeInsets.all(12),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      // ✅ FIXED (no ${})
                      Text(
                        data['location'],
                        style: const TextStyle(
                          color: Colors.white,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                      const SizedBox(height: 4),

                      // ✅ use price variable
                      Text(
                        "${data['price_per_hour']} / hour",
                        style: const TextStyle(color: Colors.white70),
                      ),
                    ],
                  ),
                ),

                // 🟢 Status
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 6,
                  ),
                  decoration: BoxDecoration(
                    color: Colors.green.withOpacity(0.2),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: const Text(
                    "Open",
                    style: TextStyle(color: Colors.green),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
