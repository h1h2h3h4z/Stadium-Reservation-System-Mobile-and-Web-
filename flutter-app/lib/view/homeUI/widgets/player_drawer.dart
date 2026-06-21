import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:get/get.dart';
import 'package:stadiumreservationsystem/controllers/StorageService.dart';
import 'package:stadiumreservationsystem/controllers/authControllers.dart';
import '../models/player_nav_model.dart';

class PlayerDrawer extends StatelessWidget {
  final double width;
  final int selectedIndex;
  final void Function(int) onItemTap;
  final VoidCallback onClose;
  final VoidCallback onLogout;

  const PlayerDrawer({
    super.key,
    required this.width,
    required this.selectedIndex,
    required this.onItemTap,
    required this.onClose,
    required this.onLogout,
  });

  @override
  Widget build(BuildContext context) {
    return Align(
      alignment: Alignment.centerLeft,
      child: Container(
        width: width,
        height: double.infinity,
        decoration: BoxDecoration(
          color: const Color(0xFF060C12),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withOpacity(0.7),
              blurRadius: 40,
              offset: const Offset(10, 0),
            ),
          ],
        ),
        child: SafeArea(
          child: Column(
            children: [
              // ── Header ───────────────────────────────────────────
              _DrawerHeader(onClose: onClose),

              Container(
                height: 1,
                margin: const EdgeInsets.symmetric(horizontal: 20),
                color: Colors.white.withOpacity(0.05),
              ),

              const SizedBox(height: 12),

              // ── Nav items ─────────────────────────────────────────
              Expanded(
                child: ListView.builder(
                  padding: EdgeInsets.zero,
                  itemCount: playerNavItems.length,
                  itemBuilder: (context, index) {
                    return _DrawerNavTile(
                      item: playerNavItems[index],
                      isSelected: index == selectedIndex,
                      onTap: () {
                        HapticFeedback.selectionClick();
                        onItemTap(index);
                      },
                    );
                  },
                ),
              ),

              // ── Footer ────────────────────────────────────────────
              _DrawerFooter(onLogout: onLogout),
            ],
          ),
        ),
      ),
    );
  }
}

class AvatarHelper {

 static String getInitials(String? name) {
  if (name == null || name.trim().isEmpty) {
    return "U";
  }

  final parts = name
      .trim()
      .split(RegExp(r'\s+'))
      .where((e) => e.isNotEmpty)
      .toList();

  if (parts.isEmpty) {
    return "U";
  }

  if (parts.length == 1) {
    return parts[0].substring(0, 1).toUpperCase();
  }

  return (parts[0].substring(0, 1) +
          parts[1].substring(0, 1))
      .toUpperCase();
}

  static Widget buildAvatar({
    required String? profileImage,
    required String? name,
    double size = 40,
  }) {
    final initials = getInitials(name);
      final storage = Get.find<StorageService>();

    if (profileImage != null && profileImage.isNotEmpty) {
      return ClipRRect(
        borderRadius: BorderRadius.circular(size / 2),
        child: Image.network(storage.serverPath +
          profileImage,
          width: size,
          height: size,
          fit: BoxFit.cover,
          errorBuilder: (_, __, ___) => _fallback(initials, size),
        ),
      );
    }

    return _fallback(initials, size);
  }

  static Widget _fallback(String initials, double size) {
    return Container(
      width: size,
      height: size,
      decoration: BoxDecoration(
        shape: BoxShape.circle,
        gradient: const LinearGradient(
          colors: [Color(0xFF39FF14), Color(0xFF00C853)],
        ),
      ),
      child: Center(
        child: Text(
          initials,
          style: TextStyle(
            color: Colors.black,
            fontWeight: FontWeight.w900,
            fontSize: size * 0.35,
          ),
        ),
      ),
    );
  }
}

// ── Header ────────────────────────────────────────────────────────────────────
class _DrawerHeader extends StatelessWidget {
  final VoidCallback onClose;
  const _DrawerHeader({required this.onClose});

  @override
  Widget build(BuildContext context) {
    final auth = Get.find<Authcontroller>();
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 16, 16, 20),
      child: Row(
        children: [
          // Avatar
          Obx(() {
            final user = auth.user.value;

            return AvatarHelper.buildAvatar(
              profileImage: user?['profile_image'],
              name: user?['name'],
              size: 48,
            );
          }),

          const SizedBox(width: 12),

          // Name + role
          Expanded(
            child: Obx(() {
              final user = auth.user.value;

              final name = user?['name'] ?? 'User';
              final role = user?['role'] ?? 'Player';

              return Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    name,
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 15,
                      fontWeight: FontWeight.w700,
                      letterSpacing: -0.3,
                    ),
                  ),
                  Row(
                    children: [
                      Container(
                        width: 6,
                        height: 6,
                        margin: const EdgeInsets.only(right: 5),
                        decoration: const BoxDecoration(
                          color: Color(0xFF39FF14),
                          shape: BoxShape.circle,
                        ),
                      ),
                      Text(
                        role,
                        style: TextStyle(
                          color: Colors.white.withOpacity(0.4),
                          fontSize: 10,
                        ),
                      ),
                    ],
                  ),
                ],
              );
            }),
          ),

          // Close button
          GestureDetector(
            onTap: onClose,
            child: Container(
              width: 30,
              height: 30,
              decoration: BoxDecoration(
                color: Colors.white.withOpacity(0.05),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Icon(
                Icons.close_rounded,
                color: Colors.white.withOpacity(0.4),
                size: 16,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

// ── Nav Tile ──────────────────────────────────────────────────────────────────

class _DrawerNavTile extends StatelessWidget {
  final PlayerNavItem item;
  final bool isSelected;
  final VoidCallback onTap;

  _DrawerNavTile({
    required this.item,
    required this.isSelected,
    required this.onTap,
  });
  final auth = Get.find<Authcontroller>();

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 220),
        margin: const EdgeInsets.symmetric(horizontal: 12, vertical: 3),
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 11),
        decoration: BoxDecoration(
          color: isSelected
              ? item.accentColor.withOpacity(0.1)
              : Colors.transparent,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(
            color: isSelected
                ? item.accentColor.withOpacity(0.3)
                : Colors.transparent,
            width: 1,
          ),
        ),
        child: Row(
          children: [
            // Icon box
            AnimatedContainer(
              duration: const Duration(milliseconds: 220),
              width: 36,
              height: 36,
              decoration: BoxDecoration(
                color: isSelected
                    ? item.accentColor.withOpacity(0.18)
                    : const Color(0xFF0F1923),
                borderRadius: BorderRadius.circular(10),
              ),
              child: Icon(
                item.icon,
                color: isSelected
                    ? item.accentColor
                    : Colors.white.withOpacity(0.35),
                size: 18,
              ),
            ),
            const SizedBox(width: 12),

            // Title + subtitle
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    item.title,
                    style: TextStyle(
                      color: isSelected
                          ? Colors.white
                          : Colors.white.withOpacity(0.6),
                      fontSize: 13,
                      fontWeight: isSelected
                          ? FontWeight.w700
                          : FontWeight.w400,
                      letterSpacing: -0.2,
                    ),
                  ),
                  Text(
                    item.subtitle,
                    style: TextStyle(
                      color: Colors.white.withOpacity(0.22),
                      fontSize: 10,
                    ),
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ],
              ),
            ),

            // Badge
            Obx(() {
              // ✅ Always read the observable first, THEN decide what to show
              final isNotifications = item.title == 'Notifications';
              final isBookings = item.title == 'My Bookings';
              final unreadBookings = auth.unreadBookingsCount;
              final unreadNotif = auth.unreadNotificationsCount;
              final count = isNotifications
                  ? unreadNotif
                  : isBookings
                  ? unreadBookings
                  : 0;
              if (count == 0) return const SizedBox();

              return Container(
                padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
                decoration: BoxDecoration(
                  color: item.accentColor.withOpacity(0.18),
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(
                    color: item.accentColor.withOpacity(0.4),
                    width: 1,
                  ),
                ),
                child: Text(
                  count.toString(),
                  style: TextStyle(
                    color: item.accentColor,
                    fontSize: 9,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              );
            }),
          ],
        ),
      ),
    );
  }
}

// ── Footer ────────────────────────────────────────────────────────────────────

// ignore: must_be_immutable
class _DrawerFooter extends StatelessWidget {
  final VoidCallback onLogout;
  _DrawerFooter({required this.onLogout});
  Authcontroller authController = Get.find<Authcontroller>();

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Container(
          height: 1,
          margin: const EdgeInsets.symmetric(horizontal: 20),
          color: Colors.white.withOpacity(0.05),
        ),
        Padding(
          padding: const EdgeInsets.all(16),
          child: GestureDetector(
            onTap: onLogout,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
              decoration: BoxDecoration(
                color: const Color(0xFFFF5252).withOpacity(0.07),
                borderRadius: BorderRadius.circular(14),
                border: Border.all(
                  color: const Color(0xFFFF5252).withOpacity(0.2),
                ),
              ),
              child: Row(
                children: [
                  const Icon(
                    Icons.logout_rounded,
                    color: Color(0xFFFF5252),
                    size: 18,
                  ),
                  const SizedBox(width: 10),
                  InkWell(
                    onTap: () {
                      authController.logout();
                    },
                    child: Text(
                      'Sign Out',
                      style: TextStyle(
                        color: Color(0xFFFF5252),
                        fontSize: 13,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ),

                  const Spacer(),
                  Icon(
                    Icons.arrow_forward_ios_rounded,
                    color: const Color(0xFFFF5252).withOpacity(0.4),
                    size: 12,
                  ),
                ],
              ),
            ),
          ),
        ),
      ],
    );
  }
}
