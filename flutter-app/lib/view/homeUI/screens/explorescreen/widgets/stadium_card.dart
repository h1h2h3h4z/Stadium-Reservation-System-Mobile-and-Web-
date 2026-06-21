import 'package:flutter/material.dart';

class StadiumCard extends StatelessWidget {
  final Map stadium;
  final String serverPath;
  final double? distanceKm;
  final VoidCallback onBook;
  final VoidCallback onTap;

  const StadiumCard({
    super.key,
    required this.stadium,
    required this.serverPath,
    required this.onBook,
    required this.onTap,
    this.distanceKm,
  });

  // Map icon name string to IconData
  static IconData _featureIcon(String icon) {
    switch (icon) {
      case 'local_parking':
        return Icons.local_parking_rounded;
      case 'room':
        return Icons.door_sliding_rounded;
      case 'lightbulb':
        return Icons.lightbulb_rounded;
      case 'grass':
        return Icons.grass_rounded;
      case 'wifi':
        return Icons.wifi_rounded;
      case 'chair':
        return Icons.chair_rounded;
      default:
        return Icons.check_circle_outline_rounded;
    }
  }

  @override
  Widget build(BuildContext context) {
    final images = (stadium['images'] as List?) ?? [];
    final features = (stadium['features'] as List?) ?? [];
    final rating = double.tryParse(stadium['rating'].toString()) ?? 0;
    final price = stadium['price_per_hour'] ?? '—';
    final isActive = stadium['is_active'] == true;

    return GestureDetector(
      onTap: onTap,
      child: Container(
        margin: const EdgeInsets.only(bottom: 14),
        decoration: BoxDecoration(
          color: const Color(0xFF141824),
          borderRadius: BorderRadius.circular(18),
          border:
              Border.all(color: Colors.white.withOpacity(0.06), width: 1),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withOpacity(0.35),
              blurRadius: 16,
              offset: const Offset(0, 6),
            ),
          ],
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // ── Image ─────────────────────────────────────────────
            ClipRRect(
              borderRadius:
                  const BorderRadius.vertical(top: Radius.circular(18)),
              child: Stack(
                children: [
                  images.isNotEmpty
                      ? Image.network(
                          serverPath + images[0].toString(),
                          height: 160,
                          width: double.infinity,
                          fit: BoxFit.cover,
                          errorBuilder: (_, __, ___) => _PlaceholderImage(),
                        )
                      : _PlaceholderImage(),

                  // gradient
                  Positioned(
                    bottom: 0,
                    left: 0,
                    right: 0,
                    child: Container(
                      height: 80,
                      decoration: const BoxDecoration(
                        gradient: LinearGradient(
                          begin: Alignment.topCenter,
                          end: Alignment.bottomCenter,
                          colors: [
                            Colors.transparent,
                            Color(0xFF141824),
                          ],
                        ),
                      ),
                    ),
                  ),

                  // Status badge
                  Positioned(
                    top: 10,
                    left: 10,
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 9, vertical: 4),
                      decoration: BoxDecoration(
                        color: isActive
                            ? const Color(0xFF00E676).withOpacity(0.15)
                            : Colors.red.withOpacity(0.15),
                        borderRadius: BorderRadius.circular(8),
                        border: Border.all(
                          color: isActive
                              ? const Color(0xFF00E676).withOpacity(0.35)
                              : Colors.red.withOpacity(0.35),
                        ),
                        // blur-like effect via backdrop
                      ),
                      child: Text(
                        isActive ? 'OPEN' : 'CLOSED',
                        style: TextStyle(
                          color: isActive
                              ? const Color(0xFF00E676)
                              : Colors.redAccent,
                          fontSize: 10,
                          fontFamily: 'Rajdhani',
                          fontWeight: FontWeight.w800,
                          letterSpacing: 1.5,
                        ),
                      ),
                    ),
                  ),

                  // Distance badge
                  if (distanceKm != null)
                    Positioned(
                      top: 10,
                      right: 10,
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 9, vertical: 4),
                        decoration: BoxDecoration(
                          color: Colors.black.withOpacity(0.55),
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(
                              color: Colors.white.withOpacity(0.1)),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(Icons.near_me_rounded,
                                color: Colors.white.withOpacity(0.7),
                                size: 10),
                            const SizedBox(width: 3),
                            Text(
                              '${distanceKm!.toStringAsFixed(1)} km',
                              style: TextStyle(
                                color: Colors.white.withOpacity(0.85),
                                fontSize: 10,
                                fontFamily: 'Rajdhani',
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),

                  // Image count
                  if (images.length > 1)
                    Positioned(
                      bottom: 10,
                      right: 10,
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 7, vertical: 3),
                        decoration: BoxDecoration(
                          color: Colors.black.withOpacity(0.5),
                          borderRadius: BorderRadius.circular(6),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(Icons.photo_library_rounded,
                                color: Colors.white70, size: 10),
                            const SizedBox(width: 3),
                            Text(
                              '${images.length}',
                              style: const TextStyle(
                                  color: Colors.white70,
                                  fontSize: 10,
                                  fontFamily: 'Rajdhani'),
                            ),
                          ],
                        ),
                      ),
                    ),
                ],
              ),
            ),

            // ── Info ──────────────────────────────────────────────
            Padding(
              padding:
                  const EdgeInsets.fromLTRB(14, 12, 14, 12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Name row
                  Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Expanded(
                        child: Text(
                          (stadium['name'] ?? '').toString(),
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 16,
                            fontFamily: 'Rajdhani',
                            fontWeight: FontWeight.w800,
                            letterSpacing: -0.2,
                          ),
                        ),
                      ),
                      // Price
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.end,
                        children: [
                          Text(
                            '\$$price',
                            style: const TextStyle(
                              color: Color(0xFF00E676),
                              fontSize: 17,
                              fontFamily: 'Rajdhani',
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                          Text(
                            '/hr',
                            style: TextStyle(
                              color: Colors.white.withOpacity(0.35),
                              fontSize: 10,
                              fontFamily: 'Rajdhani',
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),

                  const SizedBox(height: 5),

                  // Location + rating
                  Row(
                    children: [
                      Icon(Icons.location_on_rounded,
                          color: Colors.white.withOpacity(0.35), size: 12),
                      const SizedBox(width: 2),
                      Text(
                        (stadium['location'] ?? '').toString(),
                        style: TextStyle(
                          color: Colors.white.withOpacity(0.4),
                          fontSize: 12,
                          fontFamily: 'Rajdhani',
                        ),
                      ),
                      const Spacer(),
                      // Rating stars
                      ...List.generate(5, (i) {
                        return Icon(
                          i < rating.floor()
                              ? Icons.star_rounded
                              : (i < rating
                                  ? Icons.star_half_rounded
                                  : Icons.star_outline_rounded),
                          color: const Color(0xFFFBBF24),
                          size: 13,
                        );
                      }),
                      const SizedBox(width: 4),
                      Text(
                        rating.toStringAsFixed(1),
                        style: const TextStyle(
                          color: Color(0xFFFBBF24),
                          fontSize: 11,
                          fontFamily: 'Rajdhani',
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
                  ),

                  // Features chips
                  if (features.isNotEmpty) ...[
                    const SizedBox(height: 10),
                    Wrap(
                      spacing: 6,
                      runSpacing: 6,
                      children: features.take(4).map<Widget>((f) {
                        return Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 7, vertical: 4),
                          decoration: BoxDecoration(
                            color: Colors.white.withOpacity(0.05),
                            borderRadius: BorderRadius.circular(6),
                            border: Border.all(
                                color:
                                    Colors.white.withOpacity(0.08)),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(
                                  _featureIcon(
                                      f['icon']?.toString() ?? ''),
                                  color: Colors.white.withOpacity(0.5),
                                  size: 10),
                              const SizedBox(width: 4),
                              Text(
                                (f['name'] ?? '').toString(),
                                style: TextStyle(
                                  color:
                                      Colors.white.withOpacity(0.55),
                                  fontSize: 10,
                                  fontFamily: 'Rajdhani',
                                ),
                              ),
                            ],
                          ),
                        );
                      }).toList(),
                    ),
                  ],

                  const SizedBox(height: 12),

                  // Book button
                  SizedBox(
                    width: double.infinity,
                    height: 44,
                    child: GestureDetector(
                      onTap: onBook,
                      child: Container(
                        alignment: Alignment.center,
                        decoration: BoxDecoration(
                          gradient: const LinearGradient(
                            colors: [
                              Color(0xFF00E676),
                              Color(0xFF00BFA5)
                            ],
                          ),
                          borderRadius: BorderRadius.circular(12),
                          boxShadow: [
                            BoxShadow(
                              color: const Color(0xFF00E676)
                                  .withOpacity(0.25),
                              blurRadius: 12,
                              offset: const Offset(0, 4),
                            ),
                          ],
                        ),
                        child: const Text(
                          'BOOK NOW',
                          style: TextStyle(
                            color: Color(0xFF0D1117),
                            fontSize: 13,
                            fontFamily: 'Rajdhani',
                            fontWeight: FontWeight.w800,
                            letterSpacing: 1.5,
                          ),
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _PlaceholderImage extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Container(
      height: 160,
      width: double.infinity,
      color: const Color(0xFF1A1F2E),
      child: const Icon(Icons.stadium_rounded,
          color: Color(0xFF00E676), size: 48),
    );
  }
}
