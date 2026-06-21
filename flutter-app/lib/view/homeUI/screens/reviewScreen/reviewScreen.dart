// ─────────────────────────────────────────────────────────────────────────────
// review_screen.dart
// ─────────────────────────────────────────────────────────────────────────────

import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:get/get.dart';
import 'package:stadiumreservationsystem/controllers/playerStadiumcontroller.dart';

// ═════════════════════════════════════════════════════════════════════════════
// PALETTE  (mirrors home_content.dart)
// ═════════════════════════════════════════════════════════════════════════════
const _bg      = Color(0xFF070E17);
const _card    = Color(0xFF0A1420);
const _surface = Color(0xFF0F1A26);
const _green   = Color(0xFF39FF14);
const _cyan    = Color(0xFF00E5FF);
const _orange  = Color(0xFFFF6B35);
const _yellow  = Color(0xFFFFD600);
const _purple  = Color(0xFFB47AFF);
const _red     = Color(0xFFFF4757);

// ═════════════════════════════════════════════════════════════════════════════
// REVIEW SCREEN
// ═════════════════════════════════════════════════════════════════════════════
class Reviewscreen extends StatefulWidget {
  /// Pass [embedded] = true when placing inside a parent scaffold (no AppBar).
  const Reviewscreen({super.key, this.embedded = false});

  final bool embedded;

  @override
  State<Reviewscreen> createState() => _ReviewscreenState();
}

class _ReviewscreenState extends State<Reviewscreen>
    with SingleTickerProviderStateMixin {
  final _ctrl = Get.find<PlayerStadiumcontroller>();

  // ── State ─────────────────────────────────────────────────────────────────
  int    _totalReviews    = 0;
  double _averageRating   = 0;
  List   _allReviews      = [];
  List   _filtered        = [];
  bool   _loading         = true;
  int    _activeFilter    = 0; // 0 = All, 1-5 = star filter
  late   AnimationController _fadeCtrl;
  late   Animation<double>   _fadeAnim;

  // ── Rating distribution counts ────────────────────────────────────────────
  final _dist = <int, int>{5: 0, 4: 0, 3: 0, 2: 0, 1: 0};

  @override
  void initState() {
    super.initState();
    _fadeCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 600),
    );
    _fadeAnim = CurvedAnimation(parent: _fadeCtrl, curve: Curves.easeOut);
    _fetchReviews();
  }

  @override
  void dispose() {
    _fadeCtrl.dispose();
    super.dispose();
  }

  Future<void> _fetchReviews() async {
    if (!mounted) return;
    setState(() => _loading = true);
    try {
      // getReviews() returns the parsed JSON — either a List or a Map with
      // a 'reviews' key depending on the endpoint.
      final raw = await _ctrl.getReviews();

     List reviews = [];
int total = 0;
double avg = 0;

if (raw is List && raw.isNotEmpty) {
  final Map<String, dynamic> block =
      Map<String, dynamic>.from(raw[0]);

  total = block['total_reviews'] ?? 0;
  avg = (block['average_given_rating'] as num?)?.toDouble() ?? 0;
  reviews = block['reviews'] as List? ?? [];
}
else if (raw is Map) {
  final Map<String, dynamic> block =
      Map<String, dynamic>.from(raw as Map<dynamic, dynamic>);

  total = block['total_reviews'] ?? 0;
  avg = (block['average_given_rating'] as num?)?.toDouble() ?? 0;
  reviews = block['reviews'] as List? ?? [];
}

      // Build distribution
      for (final k in _dist.keys) _dist[k] = 0;
      for (final r in reviews) {
        final star = int.tryParse(r['rating']?.toString() ?? '0') ?? 0;
        if (star >= 1 && star <= 5) _dist[star] = (_dist[star] ?? 0) + 1;
      }

      if (!mounted) return;
      setState(() {
        _totalReviews  = total;
        _averageRating = avg;
        _allReviews    = reviews;
        _filtered      = reviews;
        _loading       = false;
      });
      _fadeCtrl.forward(from: 0);
    } catch (e) {
      if (!mounted) return;
      setState(() => _loading = false);
    }
  }

  void _applyFilter(int star) {
    setState(() {
      _activeFilter = star;
      _filtered = star == 0
          ? List.from(_allReviews)
          : _allReviews.where((r) {
              return (int.tryParse(r['rating']?.toString() ?? '0') ?? 0) == star;
            }).toList();
    });
    _fadeCtrl.forward(from: 0);
  }

  // ── Helpers ───────────────────────────────────────────────────────────────
  Color _ratingColor(double r) {
    if (r >= 4.5) return _green;
    if (r >= 3.5) return _cyan;
    if (r >= 2.5) return _yellow;
    if (r >= 1.5) return _orange;
    return _red;
  }

  String _timeAgo(String? raw) {
    if (raw == null) return '';
    try {
      final dt   = DateTime.parse(raw).toLocal();
      final diff = DateTime.now().difference(dt);
      if (diff.inMinutes < 1)  return 'just now';
      if (diff.inMinutes < 60) return '${diff.inMinutes}m ago';
      if (diff.inHours < 24)   return '${diff.inHours}h ago';
      if (diff.inDays < 7)     return '${diff.inDays}d ago';
      return '${(diff.inDays / 7).floor()}w ago';
    } catch (_) {
      return '';
    }
  }

  // ── Build ─────────────────────────────────────────────────────────────────
  @override
  Widget build(BuildContext context) {
    final body = RefreshIndicator(
      color: _green,
      backgroundColor: _surface,
      onRefresh: _fetchReviews,
      child: CustomScrollView(
        physics: const BouncingScrollPhysics(
            parent: AlwaysScrollableScrollPhysics()),
        slivers: [
          // ── Hero rating summary ──────────────────────────────────────────
          SliverToBoxAdapter(
            child: _loading
                ? const _HeroSkeleton()
                : _RatingHero(
                    average: _averageRating,
                    total: _totalReviews,
                    dist: _dist,
                    color: _ratingColor(_averageRating),
                  ),
          ),

          // ── Filter chips ─────────────────────────────────────────────────
          if (!_loading)
            SliverToBoxAdapter(
              child: _FilterRow(
                active: _activeFilter,
                dist: _dist,
                total: _totalReviews,
                onSelect: _applyFilter,
              ),
            ),

          // ── Review list / empty / skeleton ───────────────────────────────
          if (_loading)
            const SliverToBoxAdapter(child: _ReviewSkeleton())
          else if (_filtered.isEmpty)
            SliverToBoxAdapter(child: _EmptyReviews(star: _activeFilter))
          else
            SliverPadding(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 100),
              sliver: SliverList(
                delegate: SliverChildBuilderDelegate(
                  (ctx, i) => FadeTransition(
                    opacity: _fadeAnim,
                    child: _ReviewCard(
                      data: _filtered[i] as Map,
                      timeAgo: _timeAgo(
                          (_filtered[i] as Map)['created_at']?.toString()),
                      index: i,
                    ),
                  ),
                  childCount: _filtered.length,
                ),
              ),
            ),
        ],
      ),
    );

    if (widget.embedded) return body;

    return Scaffold(
      backgroundColor: _bg,
      appBar: AppBar(
        backgroundColor: _bg,
        elevation: 0,
        leading: GestureDetector(
          onTap: () => Get.back(),
          child: Container(
            margin: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: _surface,
              borderRadius: BorderRadius.circular(10),
              border: Border.all(color: Colors.white.withOpacity(0.07)),
            ),
            child: const Icon(Icons.arrow_back_ios_new_rounded,
                color: Colors.white, size: 16),
          ),
        ),
        title: const Text(
          'My Reviews',
          style: TextStyle(
            color: Colors.white,
            fontSize: 16,
            fontWeight: FontWeight.w800,
            letterSpacing: -0.4,
          ),
        ),
        actions: [
          Padding(
            padding: const EdgeInsets.only(right: 16),
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
              decoration: BoxDecoration(
                color: _green.withOpacity(0.1),
                borderRadius: BorderRadius.circular(10),
                border: Border.all(color: _green.withOpacity(0.25)),
              ),
              child: Row(
                children: [
                  const Icon(Icons.reviews_rounded, color: _green, size: 14),
                  const SizedBox(width: 5),
                  Text(
                    '$_totalReviews',
                    style: const TextStyle(
                        color: _green,
                        fontSize: 12,
                        fontWeight: FontWeight.w800),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
      body: body,
    );
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// RATING HERO
// ═════════════════════════════════════════════════════════════════════════════
class _RatingHero extends StatelessWidget {
  final double average;
  final int total;
  final Map<int, int> dist;
  final Color color;

  const _RatingHero({
    required this.average,
    required this.total,
    required this.dist,
    required this.color,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
      child: Container(
        decoration: BoxDecoration(
          color: _card,
          borderRadius: BorderRadius.circular(24),
          border: Border.all(color: color.withOpacity(0.12)),
          boxShadow: [
            BoxShadow(
              color: color.withOpacity(0.06),
              blurRadius: 24,
              offset: const Offset(0, 8),
            ),
          ],
        ),
        child: Padding(
          padding: const EdgeInsets.all(20),
          child: Row(
            crossAxisAlignment: CrossAxisAlignment.center,
            children: [
              // ── Glowing arc ring ─────────────────────────────────────────
              _RatingRing(value: average, maxValue: 5, color: color),
              const SizedBox(width: 24),

              // ── Distribution bars ────────────────────────────────────────
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'Rating Breakdown',
                      style: TextStyle(
                        color: Colors.white.withOpacity(0.4),
                        fontSize: 10,
                        fontWeight: FontWeight.w600,
                        letterSpacing: 0.8,
                      ),
                    ),
                    const SizedBox(height: 10),
                    ...List.generate(5, (i) {
                      final star = 5 - i;
                      final count = dist[star] ?? 0;
                      final pct   = total > 0 ? count / total : 0.0;
                      final barColor = star == 5
                          ? _green
                          : star == 4
                              ? _cyan
                              : star == 3
                                  ? _yellow
                                  : star == 2
                                      ? _orange
                                      : _red;
                      return Padding(
                        padding: const EdgeInsets.only(bottom: 5),
                        child: Row(
                          children: [
                            SizedBox(
                              width: 8,
                              child: Text(
                                '$star',
                                style: TextStyle(
                                  color: Colors.white.withOpacity(0.35),
                                  fontSize: 9,
                                  fontWeight: FontWeight.w700,
                                ),
                              ),
                            ),
                            const SizedBox(width: 4),
                            const Icon(Icons.star_rounded,
                                color: _yellow, size: 9),
                            const SizedBox(width: 6),
                            Expanded(
                              child: Stack(
                                children: [
                                  Container(
                                    height: 6,
                                    decoration: BoxDecoration(
                                      color: Colors.white.withOpacity(0.05),
                                      borderRadius: BorderRadius.circular(3),
                                    ),
                                  ),
                                  FractionallySizedBox(
                                    widthFactor: pct.toDouble(),
                                    child: Container(
                                      height: 6,
                                      decoration: BoxDecoration(
                                        color: barColor.withOpacity(0.7),
                                        borderRadius: BorderRadius.circular(3),
                                        boxShadow: [
                                          BoxShadow(
                                            color: barColor.withOpacity(0.4),
                                            blurRadius: 4,
                                          ),
                                        ],
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            const SizedBox(width: 6),
                            SizedBox(
                              width: 16,
                              child: Text(
                                '$count',
                                textAlign: TextAlign.right,
                                style: TextStyle(
                                  color: Colors.white.withOpacity(0.35),
                                  fontSize: 9,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            ),
                          ],
                        ),
                      );
                    }),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

// ── Glowing ring around average ───────────────────────────────────────────────
class _RatingRing extends StatelessWidget {
  final double value;
  final double maxValue;
  final Color color;

  const _RatingRing({
    required this.value,
    required this.maxValue,
    required this.color,
  });

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: 100,
      height: 100,
      child: CustomPaint(
        painter: _RingPainter(
          fraction: (value / maxValue).clamp(0, 1),
          color: color,
        ),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Text(
              value.toStringAsFixed(1),
              style: TextStyle(
                color: color,
                fontSize: 28,
                fontWeight: FontWeight.w900,
                letterSpacing: -1,
              ),
            ),
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: List.generate(5, (i) {
                final filled = i < value.round();
                return Icon(
                  Icons.star_rounded,
                  color: filled ? _yellow : Colors.white.withOpacity(0.12),
                  size: 10,
                );
              }),
            ),
          ],
        ),
      ),
    );
  }
}

class _RingPainter extends CustomPainter {
  final double fraction;
  final Color color;

  _RingPainter({required this.fraction, required this.color});

  @override
  void paint(Canvas canvas, Size size) {
    final cx = size.width / 2;
    final cy = size.height / 2;
    final r  = math.min(cx, cy) - 6;
    final rect = Rect.fromCircle(center: Offset(cx, cy), radius: r);

    // Track
    canvas.drawArc(
      rect,
      -math.pi / 2,
      math.pi * 2,
      false,
      Paint()
        ..color  = Colors.white.withOpacity(0.06)
        ..strokeWidth = 6
        ..style  = PaintingStyle.stroke
        ..strokeCap = StrokeCap.round,
    );

    // Progress
    if (fraction > 0) {
      final sweepPaint = Paint()
        ..strokeWidth = 6
        ..style = PaintingStyle.stroke
        ..strokeCap = StrokeCap.round
        ..shader = SweepGradient(
          startAngle: -math.pi / 2,
          endAngle: -math.pi / 2 + math.pi * 2 * fraction,
          colors: [color.withOpacity(0.6), color],
          tileMode: TileMode.clamp,
        ).createShader(rect);

      canvas.drawArc(
        rect,
        -math.pi / 2,
        math.pi * 2 * fraction,
        false,
        sweepPaint,
      );

      // Glow
      canvas.drawArc(
        rect,
        -math.pi / 2,
        math.pi * 2 * fraction,
        false,
        Paint()
          ..color = color.withOpacity(0.18)
          ..strokeWidth = 12
          ..style = PaintingStyle.stroke
          ..strokeCap = StrokeCap.round
          ..maskFilter = const MaskFilter.blur(BlurStyle.normal, 6),
      );
    }
  }

  @override
  bool shouldRepaint(_RingPainter old) =>
      old.fraction != fraction || old.color != color;
}

// ═════════════════════════════════════════════════════════════════════════════
// FILTER ROW
// ═════════════════════════════════════════════════════════════════════════════
class _FilterRow extends StatelessWidget {
  final int active;
  final Map<int, int> dist;
  final int total;
  final void Function(int) onSelect;

  const _FilterRow({
    required this.active,
    required this.dist,
    required this.total,
    required this.onSelect,
  });

  @override
  Widget build(BuildContext context) {
    final chips = [
      (0, 'All', total, Colors.white),
      (5, '5★',  dist[5] ?? 0, _green),
      (4, '4★',  dist[4] ?? 0, _cyan),
      (3, '3★',  dist[3] ?? 0, _yellow),
      (2, '2★',  dist[2] ?? 0, _orange),
      (1, '1★',  dist[1] ?? 0, _red),
    ];

    return SizedBox(
      height: 38,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
        separatorBuilder: (_, __) => const SizedBox(width: 8),
        itemCount: chips.length,
        itemBuilder: (_, i) {
          final (star, label, count, color) = chips[i];
          final sel = active == star;
          return GestureDetector(
            onTap: () => onSelect(star),
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 180),
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 0),
              decoration: BoxDecoration(
                color: sel ? color.withOpacity(0.15) : _surface,
                borderRadius: BorderRadius.circular(20),
                border: Border.all(
                  color: sel
                      ? color.withOpacity(0.5)
                      : Colors.white.withOpacity(0.07),
                ),
                boxShadow: sel
                    ? [
                        BoxShadow(
                          color: color.withOpacity(0.15),
                          blurRadius: 8,
                        )
                      ]
                    : [],
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Text(
                    label,
                    style: TextStyle(
                      color: sel ? color : Colors.white.withOpacity(0.35),
                      fontSize: 12,
                      fontWeight: sel ? FontWeight.w800 : FontWeight.w500,
                    ),
                  ),
                  if (count > 0) ...[
                    const SizedBox(width: 5),
                    Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 5, vertical: 1),
                      decoration: BoxDecoration(
                        color: (sel ? color : Colors.white).withOpacity(0.1),
                        borderRadius: BorderRadius.circular(6),
                      ),
                      child: Text(
                        '$count',
                        style: TextStyle(
                          color:
                              sel ? color : Colors.white.withOpacity(0.25),
                          fontSize: 9,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
                    ),
                  ],
                ],
              ),
            ),
          );
        },
      ),
    );
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// REVIEW CARD
// ═════════════════════════════════════════════════════════════════════════════
class _ReviewCard extends StatelessWidget {
  final Map  data;
  final String timeAgo;
  final int  index;

  const _ReviewCard({
    required this.data,
    required this.timeAgo,
    required this.index,
  });

  // Split comma-separated comments into tag chips
  List<String> get _tags {
    final raw = data['comment']?.toString() ?? '';
    return raw.split(',').map((t) => t.trim()).where((t) => t.isNotEmpty).toList();
  }

  int get _rating => int.tryParse(data['rating']?.toString() ?? '0') ?? 0;

  Color get _rColor {
    if (_rating >= 5) return _green;
    if (_rating >= 4) return _cyan;
    if (_rating >= 3) return _yellow;
    if (_rating >= 2) return _orange;
    return _red;
  }

  // Avatar colour cycles through palette
  static const _avatarColors = [_cyan, _purple, _orange, _green, _yellow];
  Color get _avatarColor => _avatarColors[index % _avatarColors.length];

  String get _stadiumInitial {
    final name = data['stadium_name']?.toString() ?? 'S';
    return name.isNotEmpty ? name[0].toUpperCase() : 'S';
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      decoration: BoxDecoration(
        color: _card,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(
          color: _rColor.withOpacity(0.08),
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.22),
            blurRadius: 10,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // ── Header row ─────────────────────────────────────────────────
            Row(
              children: [
                // Avatar
                Container(
                  width: 40,
                  height: 40,
                  decoration: BoxDecoration(
                    color: _avatarColor.withOpacity(0.12),
                    shape: BoxShape.circle,
                    border: Border.all(
                        color: _avatarColor.withOpacity(0.25)),
                  ),
                  child: Center(
                    child: Text(
                      _stadiumInitial,
                      style: TextStyle(
                        color: _avatarColor,
                        fontSize: 16,
                        fontWeight: FontWeight.w900,
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 10),

                // Stadium + time
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        data['stadium_name']?.toString() ?? '—',
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 13,
                          fontWeight: FontWeight.w700,
                          letterSpacing: -0.2,
                        ),
                        overflow: TextOverflow.ellipsis,
                      ),
                      const SizedBox(height: 2),
                      Row(
                        children: [
                          Text(
                            'Booking #${data['booking_id']}',
                            style: TextStyle(
                              color: Colors.white.withOpacity(0.28),
                              fontSize: 10,
                            ),
                          ),
                          if (timeAgo.isNotEmpty) ...[
                            Text(
                              '  ·  ',
                              style: TextStyle(
                                  color: Colors.white.withOpacity(0.15),
                                  fontSize: 10),
                            ),
                            Text(
                              timeAgo,
                              style: TextStyle(
                                color: Colors.white.withOpacity(0.28),
                                fontSize: 10,
                              ),
                            ),
                          ],
                        ],
                      ),
                    ],
                  ),
                ),

                // Star rating badge
                _RatingBadge(rating: _rating, color: _rColor),
              ],
            ),

            // ── Tag chips ──────────────────────────────────────────────────
            if (_tags.isNotEmpty) ...[
              const SizedBox(height: 12),
              Wrap(
                spacing: 7,
                runSpacing: 7,
                children: _tags.map((tag) {
                  return Container(
                    padding: const EdgeInsets.symmetric(
                        horizontal: 10, vertical: 5),
                    decoration: BoxDecoration(
                      color: _rColor.withOpacity(0.07),
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(
                          color: _rColor.withOpacity(0.15)),
                    ),
                    child: Text(
                      tag,
                      style: TextStyle(
                        color: _rColor.withOpacity(0.85),
                        fontSize: 11,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  );
                }).toList(),
              ),
            ],

            // ── Stars row ──────────────────────────────────────────────────
            const SizedBox(height: 10),
            Row(
              children: [
                ...List.generate(5, (i) {
                  return Padding(
                    padding: const EdgeInsets.only(right: 2),
                    child: Icon(
                      i < _rating
                          ? Icons.star_rounded
                          : Icons.star_outline_rounded,
                      color: i < _rating
                          ? _yellow
                          : Colors.white.withOpacity(0.12),
                      size: 16,
                    ),
                  );
                }),
                const Spacer(),
                // Review ID pill
                Container(
                  padding: const EdgeInsets.symmetric(
                      horizontal: 8, vertical: 3),
                  decoration: BoxDecoration(
                    color: Colors.white.withOpacity(0.04),
                    borderRadius: BorderRadius.circular(6),
                  ),
                  child: Text(
                    '#${data['review_id']}',
                    style: TextStyle(
                      color: Colors.white.withOpacity(0.2),
                      fontSize: 9,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

// ── Star rating badge ─────────────────────────────────────────────────────────
class _RatingBadge extends StatelessWidget {
  final int rating;
  final Color color;

  const _RatingBadge({required this.rating, required this.color});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: color.withOpacity(0.1),
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: color.withOpacity(0.25)),
        boxShadow: [
          BoxShadow(
            color: color.withOpacity(0.12),
            blurRadius: 8,
          ),
        ],
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(Icons.star_rounded, color: color, size: 13),
          const SizedBox(width: 4),
          Text(
            '$rating',
            style: TextStyle(
              color: color,
              fontSize: 13,
              fontWeight: FontWeight.w900,
            ),
          ),
        ],
      ),
    );
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// HERO SKELETON
// ═════════════════════════════════════════════════════════════════════════════
class _HeroSkeleton extends StatefulWidget {
  const _HeroSkeleton();

  @override
  State<_HeroSkeleton> createState() => _HeroSkeletonState();
}

class _HeroSkeletonState extends State<_HeroSkeleton>
    with SingleTickerProviderStateMixin {
  late AnimationController _ctrl;
  late Animation<double> _anim;

  @override
  void initState() {
    super.initState();
    _ctrl = AnimationController(
        vsync: this, duration: const Duration(milliseconds: 1100))
      ..repeat(reverse: true);
    _anim = CurvedAnimation(parent: _ctrl, curve: Curves.easeInOut);
  }

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _anim,
      builder: (_, __) {
        final op = 0.04 + 0.05 * _anim.value;
        Widget box(double? w, double h, {double r = 8}) => Container(
              width: w,
              height: h,
              decoration: BoxDecoration(
                  color: Colors.white.withOpacity(op),
                  borderRadius: BorderRadius.circular(r)),
            );
        return Padding(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
          child: Container(
            height: 140,
            decoration: BoxDecoration(
                color: _card, borderRadius: BorderRadius.circular(24)),
            padding: const EdgeInsets.all(20),
            child: Row(
              children: [
                box(100, 100, r: 50),
                const SizedBox(width: 24),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: List.generate(5, (i) => Padding(
                      padding: const EdgeInsets.only(bottom: 8),
                      child: Row(children: [
                        box(24, 6, r: 3),
                        const SizedBox(width: 6),
                        Expanded(child: box(null, 6, r: 3)),
                      ]),
                    )),
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// REVIEW SKELETON
// ═════════════════════════════════════════════════════════════════════════════
class _ReviewSkeleton extends StatefulWidget {
  const _ReviewSkeleton();

  @override
  State<_ReviewSkeleton> createState() => _ReviewSkeletonState();
}

class _ReviewSkeletonState extends State<_ReviewSkeleton>
    with SingleTickerProviderStateMixin {
  late AnimationController _ctrl;
  late Animation<double> _anim;

  @override
  void initState() {
    super.initState();
    _ctrl = AnimationController(
        vsync: this, duration: const Duration(milliseconds: 1100))
      ..repeat(reverse: true);
    _anim = CurvedAnimation(parent: _ctrl, curve: Curves.easeInOut);
  }

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _anim,
      builder: (_, __) {
        final op = 0.04 + 0.05 * _anim.value;
        Widget box(double? w, double h, {double r = 8}) => Container(
              width: w,
              height: h,
              decoration: BoxDecoration(
                  color: Colors.white.withOpacity(op),
                  borderRadius: BorderRadius.circular(r)),
            );
        return Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
          child: Column(
            children: List.generate(3, (_) => Container(
              margin: const EdgeInsets.only(bottom: 12),
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                  color: _card,
                  borderRadius: BorderRadius.circular(18)),
              child: Column(
                children: [
                  Row(children: [
                    box(40, 40, r: 20),
                    const SizedBox(width: 10),
                    Expanded(child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        box(120, 11, r: 5),
                        const SizedBox(height: 6),
                        box(80, 8, r: 4),
                      ],
                    )),
                    box(46, 28, r: 10),
                  ]),
                  const SizedBox(height: 12),
                  Row(children: [
                    box(70, 26, r: 10),
                    const SizedBox(width: 7),
                    box(90, 26, r: 10),
                  ]),
                ],
              ),
            )),
          ),
        );
      },
    );
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// EMPTY STATE
// ═════════════════════════════════════════════════════════════════════════════
class _EmptyReviews extends StatelessWidget {
  final int star;
  const _EmptyReviews({required this.star});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(top: 60),
      child: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 72,
              height: 72,
              decoration: BoxDecoration(
                color: _green.withOpacity(0.06),
                shape: BoxShape.circle,
                border: Border.all(color: _green.withOpacity(0.16)),
              ),
              child: Icon(
                Icons.rate_review_outlined,
                color: _green.withOpacity(0.45),
                size: 30,
              ),
            ),
            const SizedBox(height: 16),
            Text(
              star == 0
                  ? 'No reviews yet'
                  : 'No $star-star reviews',
              style: const TextStyle(
                  color: Colors.white,
                  fontSize: 15,
                  fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 6),
            Text(
              star == 0
                  ? 'Your reviews will appear here'
                  : 'Try a different rating filter',
              style: TextStyle(
                  color: Colors.white.withOpacity(0.3), fontSize: 12),
            ),
          ],
        ),
      ),
    );
  }
}