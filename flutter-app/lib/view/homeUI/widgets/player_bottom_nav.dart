import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:get/get.dart';
import 'package:stadiumreservationsystem/controllers/authControllers.dart';
import '../models/player_nav_model.dart';

// Bottom tab bar indices (subset shown in bottom nav)
// 0=Home, 2=Bookings, 1=Explore, 6=Notifications, 7=Profile
const List<int> _bottomTabIndices = [0, 1, 2, 6, 7];
class PlayerBottomNav extends StatelessWidget {
  final int selectedIndex;
  final void Function(int) onTap;

  const PlayerBottomNav({
    super.key,
    required this.selectedIndex,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final auth = Get.find<Authcontroller>();

    return Obx(() {
        final int unreadNotif = auth.unreadNotificationsCount;
        final int unreadBookings = auth.unreadBookingsCount.value; // ✅ new

      return Container(
        decoration: BoxDecoration(
          color: const Color(0xFF080E15),
          border: Border(
            top: BorderSide(color: Colors.white.withOpacity(0.06), width: 1),
          ),
        ),
        child: SafeArea(
          top: false,
          child: SizedBox(
            height: 60, // ✅ VERY IMPORTANT
            child: Row(
              children: _bottomTabIndices.map((navIndex) {
                final item = playerNavItems[navIndex];
        final isSelected = selectedIndex == navIndex;
        final isNotifications = navIndex == 6;
        final isBookings = navIndex == 2;

        final int count = isNotifications
            ? unreadNotif
            : isBookings
                ? unreadBookings
                : 0;

                return Expanded(
                  child: GestureDetector(
                    onTap: () {
                      HapticFeedback.selectionClick();
                      onTap(navIndex);
                    },
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Stack(
                          clipBehavior: Clip.none,
                          children: [
                            Icon(
                              item.icon,
                              color: isSelected
                                  ? item.accentColor
                                  : Colors.white.withOpacity(0.4),
                            ),

                            if (count > 0)
                              Positioned(
                                top: -4,
                                right: -6,
                                child: Container(
                                  padding: const EdgeInsets.symmetric(
                                      horizontal: 4, vertical: 1),
                                  decoration: BoxDecoration(
                                    color: item.accentColor,
                                    borderRadius: BorderRadius.circular(8),
                                  ),
                                  child: Text(
                                    count > 99 ? '99+' : count.toString(),
                                    style: const TextStyle(
                                      color: Colors.black,
                                      fontSize: 8,
                                      fontWeight: FontWeight.w900,
                                    ),
                                  ),
                                ),
                              ),
                          ],
                        ),

                        const SizedBox(height: 3),

                        Text(
                          item.title.split(' ').first,
                          style: TextStyle(
                            fontSize: 10,
                            color: isSelected
                                ? item.accentColor
                                : Colors.white.withOpacity(0.4),
                          ),
                        ),
                      ],
                    ),
                  ),
                );
              }).toList(),
            ),
          ),
        ),
      );
    });
  }
}