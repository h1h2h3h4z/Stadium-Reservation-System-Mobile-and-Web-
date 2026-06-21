import 'dart:ui';
import 'package:flutter/material.dart';
import 'package:get/get.dart';
import 'package:stadiumreservationsystem/controllers/StorageService.dart';
import 'package:stadiumreservationsystem/controllers/authControllers.dart';
import 'package:stadiumreservationsystem/controllers/playerStadiumcontroller.dart';
import 'package:stadiumreservationsystem/view/widgets/stadium_buttons.dart';
import 'amenity_chip.dart';

/// Shows the full stadium details bottom sheet.
void showStadiumDetailsSheet(BuildContext context, dynamic data) {
  showModalBottomSheet(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    builder: (_) => _StadiumDetailsSheet(data),
  );
}

class _StadiumDetailsSheet extends StatefulWidget {
  final dynamic data;
  const _StadiumDetailsSheet(this.data);

  @override
  State<_StadiumDetailsSheet> createState() => _StadiumDetailsSheetState();
}

class _StadiumDetailsSheetState extends State<_StadiumDetailsSheet>
    with TickerProviderStateMixin {
  final StorageService storage = Get.find<StorageService>();
final playerController = Get.find<PlayerStadiumcontroller>();
final auth = Get.find<Authcontroller>();
  int _imageIndex = 0;
  late AnimationController _saveCtrl;
  late Animation<double> _saveScale;

  @override
  void initState() {
    super.initState();
    _saveCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 300),
    );
    _saveScale = TweenSequence<double>([
      TweenSequenceItem(
        tween: Tween(
          begin: 1.0,
          end: 1.35,
        ).chain(CurveTween(curve: Curves.easeOut)),
        weight: 50,
      ),
      TweenSequenceItem(
        tween: Tween(
          begin: 1.35,
          end: 1.0,
        ).chain(CurveTween(curve: Curves.elasticOut)),
        weight: 50,
      ),
    ]).animate(_saveCtrl);

  final user = auth.getData(storage.getToken());
  playerController.loadFavorites(user!['userid']);
  }

  @override
  void dispose() {
    _saveCtrl.dispose();
    super.dispose();
  }

void _toggleSave() async {
  _saveCtrl.forward(from: 0);

  final user = auth.getData(storage.getToken());
  final userId = user!['userid'];
  final stadiumId = widget.data['id'];

  await playerController.toggleFavorite(stadiumId);
}
  List<dynamic> get _images {
    final imgs = widget.data['images'];
    return (imgs is List && imgs.isNotEmpty) ? imgs : [];
  }

  double get _rating {
    try {
      return double.parse(widget.data['rating'].toString());
    } catch (_) {
      return 0;
    }
  }

  IconData _getFeatureIcon(String icon) {
    switch (icon) {
      case 'local_parking':
        return Icons.local_parking_rounded;
      case 'room':
        return Icons.meeting_room_rounded;
      case 'lightbulb':
        return Icons.lightbulb_rounded;
      case 'grass':
        return Icons.park_rounded;
      case 'wifi':
        return Icons.wifi_rounded;
      case 'security':
        return Icons.security_rounded;
      case 'food':
        return Icons.restaurant_rounded;
      case 'shower':
        return Icons.shower_rounded;
      default:
        return Icons.check_circle_rounded;
    }
  }

  Color _getFeatureColor(String icon) {
    switch (icon) {
      case 'local_parking':
        return const Color(0xFF60A5FA);
      case 'room':
        return const Color(0xFF818CF8);
      case 'lightbulb':
        return const Color(0xFFFBBF24);
      case 'grass':
        return const Color(0xFF00E676);
      case 'wifi':
        return const Color(0xFF34D399);
      case 'security':
        return const Color(0xFFFB7185);
      default:
        return Colors.white70;
    }
  }
List<Map<String, dynamic>> get _discounts {
  final d = widget.data['discounts'];
  return (d is List)
      ? List<Map<String, dynamic>>.from(d)
      : [];
}
  @override
  Widget build(BuildContext context) {
    final data = widget.data;
    final bottom = MediaQuery.of(context).viewInsets.bottom;
    
    final features = (data['features'] is List)
        ? List<Map<String, dynamic>>.from(data['features'])
        : [];
        
    return Container(
      constraints: BoxConstraints(
        maxHeight: MediaQuery.of(context).size.height * 0.82,
      ),
      margin: EdgeInsets.only(bottom: bottom),
      decoration: const BoxDecoration(
        color: Color(0xFF0F1420),
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          // ── Handle ──────────────────────────────────────────────
          Padding(
            padding: const EdgeInsets.only(top: 10, bottom: 4),
            child: Container(
              width: 38,
              height: 4,
              decoration: BoxDecoration(
                color: Colors.white.withOpacity(0.15),
                borderRadius: BorderRadius.circular(4),
              ),
            ),
          ),

          Flexible(
            child: SingleChildScrollView(
              padding: const EdgeInsets.fromLTRB(20, 8, 20, 28),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // ── Image carousel ──────────────────────────────
                  if (_images.isNotEmpty)
                    Stack(
                      children: [
                        GestureDetector(
                          onHorizontalDragEnd: (d) {
                            if (d.primaryVelocity != null) {
                              if (d.primaryVelocity! < 0 &&
                                  _imageIndex < _images.length - 1) {
                                setState(() => _imageIndex++);
                              } else if (d.primaryVelocity! > 0 &&
                                  _imageIndex > 0) {
                                setState(() => _imageIndex--);
                              }
                            }
                          },
                          child: ClipRRect(
                            borderRadius: BorderRadius.circular(18),
                            child: AnimatedSwitcher(
                              duration: const Duration(milliseconds: 300),
                              transitionBuilder: (child, anim) =>
                                  FadeTransition(opacity: anim, child: child),
                              child: Image.network(
                                storage.serverPath +
                                    _images[_imageIndex].toString(),
                                key: ValueKey(_imageIndex),
                                height: 200,
                                width: double.infinity,
                                fit: BoxFit.cover,
                                errorBuilder: (_, __, ___) => Container(
                                  height: 200,
                                  decoration: BoxDecoration(
                                    color: const Color(0xFF1A1F2E),
                                    borderRadius: BorderRadius.circular(18),
                                  ),
                                  child: const Icon(
                                    Icons.stadium_rounded,
                                    color: Color(0xFF00E676),
                                    size: 48,
                                  ),
                                ),
                              ),
                            ),
                          ),
                        ),

                        // Dark gradient overlay at bottom of image
                        Positioned(
                          bottom: 0,
                          left: 0,
                          right: 0,
                          child: ClipRRect(
                            borderRadius: const BorderRadius.vertical(
                              bottom: Radius.circular(18),
                            ),
                            child: Container(
                              height: 70,
                              decoration: BoxDecoration(
                                gradient: LinearGradient(
                                  begin: Alignment.topCenter,
                                  end: Alignment.bottomCenter,
                                  colors: [
                                    Colors.transparent,
                                    const Color(0xFF0F1420).withOpacity(0.85),
                                  ],
                                ),
                              ),
                            ),
                          ),
                        ),

                        // Dot indicators
                        if (_images.length > 1)
                          Positioned(
                            bottom: 12,
                            left: 0,
                            right: 0,
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.center,
                              children: List.generate(
                                _images.length,
                                (i) => AnimatedContainer(
                                  duration: const Duration(milliseconds: 250),
                                  margin: const EdgeInsets.symmetric(
                                    horizontal: 3,
                                  ),
                                  width: i == _imageIndex ? 20 : 6,
                                  height: 6,
                                  decoration: BoxDecoration(
                                    color: i == _imageIndex
                                        ? const Color(0xFF00E676)
                                        : Colors.white.withOpacity(0.4),
                                    borderRadius: BorderRadius.circular(3),
                                  ),
                                ),
                              ),
                            ),
                          ),

                        // Save button
                        Positioned(
                          top: 12,
                          right: 12,
                          child: GestureDetector(
                            onTap: _toggleSave,
                            child: ScaleTransition(
                              scale: _saveScale,
                              child: Container(
                                width: 38,
                                height: 38,
                                decoration: BoxDecoration(
                                  color: Colors.black.withOpacity(0.45),
                                  borderRadius: BorderRadius.circular(10),
                                  border: Border.all(
                                    color: Colors.white.withOpacity(0.1),
                                  ),
                                ),
                                child: Obx(() {
  final isFav = playerController.isFavorite(widget.data['id']);

  return GestureDetector(
    onTap: _toggleSave,
    child: ScaleTransition(
      scale: _saveScale,
      child: Container(
        width: 38,
        height: 38,
        decoration: BoxDecoration(
          color: Colors.black.withOpacity(0.45),
          borderRadius: BorderRadius.circular(10),
          border: Border.all(color: Colors.white.withOpacity(0.1)),
        ),
        child: Icon(
          isFav
              ? Icons.favorite_rounded
              : Icons.favorite_border_rounded,
          color: isFav
              ? const Color(0xFFFF5252) // 🔥 RED HEART
              : Colors.white,
          size: 18,
        ),
      ),
    ),
  );
})
                              ),
                            ),
                          ),
                        ),

                        // Share button
                        Positioned(
                          top: 12,
                          right: 58,
                          child: Container(
                            width: 38,
                            height: 38,
                            decoration: BoxDecoration(
                              color: Colors.black.withOpacity(0.45),
                              borderRadius: BorderRadius.circular(10),
                              border: Border.all(
                                color: Colors.white.withOpacity(0.1),
                              ),
                            ),
                            child: Icon(
                              Icons.share_rounded,
                              color: Colors.white,
                              size: 16,
                            ),
                          ),
                        ),
                      ],
                    ),

                  const SizedBox(height: 16),

                  // ── Name + Status ──────────────────────────────
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              (data['name'] ?? 'Stadium').toString(),
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 20,
                                fontWeight: FontWeight.w800,
                                fontFamily: 'Rajdhani',
                                letterSpacing: -0.3,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Row(
                              children: [
                                Icon(
                                  Icons.location_on_rounded,
                                  color: Colors.white.withOpacity(0.45),
                                  size: 13,
                                ),
                                const SizedBox(width: 3),
                                Flexible(
                                  child: Text(
                                    (data['address'] ??
                                            data['location'] ??
                                            'View on map')
                                        .toString(),
                                    style: TextStyle(
                                      color: Colors.white.withOpacity(0.45),
                                      fontSize: 12,
                                      fontFamily: 'Rajdhani',
                                    ),
                                    overflow: TextOverflow.ellipsis,
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                      // Status badge
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 5,
                        ),
                        decoration: BoxDecoration(
                          color: const Color(0xFF00E676).withOpacity(0.12),
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(
                            color: const Color(0xFF00E676).withOpacity(0.25),
                          ),
                        ),
                        child: const Text(
                          'AVAILABLE',
                          style: TextStyle(
                            color: Color(0xFF00E676),
                            fontSize: 10,
                            fontFamily: 'Rajdhani',
                            fontWeight: FontWeight.w800,
                            letterSpacing: 1.5,
                          ),
                        ),
                      ),
                    ],
                  ),

                  const SizedBox(height: 14),

                  // ── Stats row ─────────────────────────────────
                  Row(
                    children: [
                      _StatCard(
                        icon: Icons.star_rounded,
                        color: const Color(0xFFFBBF24),
                        value: _rating.toStringAsFixed(1),
                        label: 'Rating',
                      ),
                      const SizedBox(width: 10),
                      _StatCard(
                        icon: Icons.people_rounded,
                        color: const Color(0xFF60A5FA),
                        value: (data['capacity'] ?? '—').toString(),
                        label: 'Capacity',
                      ),
                      const SizedBox(width: 10),
                      _StatCard(
                        icon: Icons.attach_money_rounded,
                        color: const Color(0xFF00E676),
                        value: '\$${data['price_per_hour'] ?? '—'}',
                        label: 'Per seat',
                      ),
                    ],
                  ),

                  const SizedBox(height: 16),

                  // ── Description ────────────────────────────────
                  if (data['description'] != null) ...[
                    Text(
                      'About',
                      style: TextStyle(
                        color: Colors.white.withOpacity(0.55),
                        fontSize: 11,
                        fontFamily: 'Rajdhani',
                        fontWeight: FontWeight.w700,
                        letterSpacing: 1.5,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      data['description'].toString(),
                      style: TextStyle(
                        color: Colors.white.withOpacity(0.65),
                        fontSize: 13,
                        fontFamily: 'Rajdhani',
                        height: 1.55,
                      ),
                      maxLines: 3,
                      overflow: TextOverflow.ellipsis,
                    ),
                    const SizedBox(height: 14),
                  ],

                  // ── Amenities ──────────────────────────────────
                  Text(
                    'Amenities',
                    style: TextStyle(
                      color: Colors.white.withOpacity(0.55),
                      fontSize: 11,
                      fontFamily: 'Rajdhani',
                      fontWeight: FontWeight.w700,
                      letterSpacing: 1.5,
                    ),
                  ),
                  const SizedBox(height: 8),

                  if (features.isEmpty)
                    const Text(
                      "No amenities available",
                      style: TextStyle(color: Colors.white54, fontSize: 12),
                    )
                  else
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: features.map<Widget>((f) {
                        final name = (f['name'] ?? '').toString();
                        final icon = (f['icon'] ?? '').toString();

                        return AmenityChip(
                          icon: _getFeatureIcon(icon),
                          label: name,
                          color: _getFeatureColor(icon),
                        );
                      }).toList(),
                    ),
                  const SizedBox(height: 22),
if (_discounts.isNotEmpty) ...[
  const SizedBox(height: 18),

  Text(
    'Discounts',
    style: TextStyle(
      color: Colors.white.withOpacity(0.55),
      fontSize: 11,
      fontFamily: 'Rajdhani',
      fontWeight: FontWeight.w700,
      letterSpacing: 1.5,
    ),
  ),

  const SizedBox(height: 10),

  Column(
    children: _discounts.map((d) {
      final name = (d['name'] ?? 'Discount').toString();
      final percent = (d['discountPercent'] ?? 0).toString();
      final start = (d['startTime'] ?? '').toString();
      final end = (d['endTime'] ?? '').toString();
      final day = (d['day_of_week'] ?? 'All days').toString();
      final isActive = d['isActive'] == true;

      return Container(
        margin: const EdgeInsets.only(bottom: 10),
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: const Color(0xFF1A1F2E),
          borderRadius: BorderRadius.circular(14),
          border: Border.all(
            color: isActive
                ? const Color(0xFF00E676).withOpacity(0.3)
                : Colors.white.withOpacity(0.06),
          ),
        ),
        child: Row(
          children: [
            // LEFT BADGE
            Container(
              width: 42,
              height: 42,
              decoration: BoxDecoration(
                color: const Color(0xFF00E676).withOpacity(0.1),
                borderRadius: BorderRadius.circular(10),
              ),
              child: Center(
                child: Text(
                  '-$percent%',
                  style: const TextStyle(
                    color: Color(0xFF00E676),
                    fontWeight: FontWeight.w900,
                    fontSize: 11,
                  ),
                ),
              ),
            ),

            const SizedBox(width: 10),

            // INFO
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    name,
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 13,
                      fontWeight: FontWeight.w800,
                    ),
                  ),

                  const SizedBox(height: 4),

                  Text(
                    'Day: $day • $start - $end',
                    style: TextStyle(
                      color: Colors.white.withOpacity(0.45),
                      fontSize: 11,
                    ),
                  ),
                ],
              ),
            ),

            // STATUS
            Container(
              padding: const EdgeInsets.symmetric(
                  horizontal: 8, vertical: 4),
              decoration: BoxDecoration(
                color: isActive
                    ? const Color(0xFF00E676).withOpacity(0.12)
                    : Colors.white.withOpacity(0.05),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Text(
                isActive ? 'ACTIVE' : 'UPCOMING',
                style: TextStyle(
                  color: isActive
                      ? const Color(0xFF00E676)
                      : Colors.white54,
                  fontSize: 9,
                  fontWeight: FontWeight.w800,
                ),
              ),
            ),
          ],
        ),
      );
    }).toList(),
  ),
],
                  // ── CTAs ────────────────────────────────────────
                  Row(
                    children: [
                      Expanded(
                        child: StadiumPrimaryButton(
                          label: 'Book Now',
                          icon: Icons.calendar_today_rounded,
                          onPressed: () {
                            Navigator.pop(context);
                            Get.toNamed(
                              '/stadiumreservationpage',
                              arguments: data,
                            );
                          },
                        ),
                      ),
                      const SizedBox(width: 10),
                      // Direction button
                      Container(
                        width: 54,
                        height: 54,
                        decoration: BoxDecoration(
                          color: const Color(0xFF1A1F2E),
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(
                            color: Colors.white.withOpacity(0.1),
                          ),
                        ),
                        child: IconButton(
                          icon: const Icon(
                            Icons.directions_rounded,
                            color: Color(0xFF60A5FA),
                            size: 22,
                          ),
                          onPressed: () {},
                          tooltip: 'Directions',
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _StatCard extends StatelessWidget {
  final IconData icon;
  final Color color;
  final String value;
  final String label;

  const _StatCard({
    required this.icon,
    required this.color,
    required this.value,
    required this.label,
  });

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 10),
        decoration: BoxDecoration(
          color: const Color(0xFF1A1F2E),
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: Colors.white.withOpacity(0.07)),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Icon(icon, color: color, size: 16),
            const SizedBox(height: 6),
            Text(
              value,
              style: const TextStyle(
                color: Colors.white,
                fontSize: 15,
                fontWeight: FontWeight.w800,
                fontFamily: 'Rajdhani',
              ),
            ),
            Text(
              label,
              style: TextStyle(
                color: Colors.white.withOpacity(0.4),
                fontSize: 10,
                fontFamily: 'Rajdhani',
                letterSpacing: 0.5,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
