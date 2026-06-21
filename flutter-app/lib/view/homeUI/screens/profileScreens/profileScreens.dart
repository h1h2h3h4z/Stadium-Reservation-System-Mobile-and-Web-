import 'package:flutter/material.dart';
import 'package:get/get.dart';
import 'package:stadiumreservationsystem/controllers/authControllers.dart';
import 'package:stadiumreservationsystem/controllers/StorageService.dart';
import 'package:stadiumreservationsystem/controllers/playerPointsController.dart';

// ─────────────────────────────────────────────────────────────────────────────
// PALETTE
// ─────────────────────────────────────────────────────────────────────────────
const _bg = Color(0xFF0D1117);
const _card = Color(0xFF141824);
const _surface = Color(0xFF1A1F2E);
const _green = Color(0xFF00E676);
const _blue = Color(0xFF60A5FA);
const _yellow = Color(0xFFFBBF24);
const _purple = Color(0xFFA78BFA);
const _red = Color(0xFFEF4444);
const _teal = Color(0xFF34D399);
const _gold = Color(0xFFFFD700);

class StadiumProfilePage extends StatefulWidget {
  final bool embedded;
  const StadiumProfilePage({super.key, this.embedded = false});

  @override
  State<StadiumProfilePage> createState() => _StadiumProfilePageState();
}

class _StadiumProfilePageState extends State<StadiumProfilePage>
    with TickerProviderStateMixin {
  final authcontroller = Get.find<Authcontroller>();
  final storage = Get.find<StorageService>();
  final playerPointsController = Get.find<PlayerPointsController>();

  late AnimationController _fadeCtrl;
  late Animation<double> _fadeAnim;
  late AnimationController _avatarCtrl;
  late Animation<double> _avatarScale;

  @override
  void initState() {
    super.initState();
    playerPointsController.fetchPlayerPoints();
    playerPointsController.getSettings();
    _fadeCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 600),
    );
    _fadeAnim = CurvedAnimation(parent: _fadeCtrl, curve: Curves.easeOut);

    _avatarCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 700),
    );
    _avatarScale = CurvedAnimation(
      parent: _avatarCtrl,
      curve: Curves.elasticOut,
    );

    _fadeCtrl.forward();
    Future.delayed(
      const Duration(milliseconds: 120),
      () => _avatarCtrl.forward(),
    );
  }

  @override
  void dispose() {
    _fadeCtrl.dispose();
    _avatarCtrl.dispose();
    super.dispose();
  }

  String _formatDate(String? raw) {
    if (raw == null) return '—';
    try {
      final d = DateTime.parse(raw).toLocal();
      const months = [
        'Jan',
        'Feb',
        'Mar',
        'Apr',
        'May',
        'Jun',
        'Jul',
        'Aug',
        'Sep',
        'Oct',
        'Nov',
        'Dec',
      ];
      return '${months[d.month - 1]} ${d.day}, ${d.year}';
    } catch (_) {
      return raw.substring(0, 10);
    }
  }

  static _LevelStyle _levelStyle(String? level) {
    switch (level?.toLowerCase()) {
      case 'beginner':
        return _LevelStyle(
          color: _teal,
          icon: Icons.sports_rounded,
          gradient: [_teal, const Color(0xFF059669)],
        );
      case 'amateur':
        return _LevelStyle(
          color: _blue,
          icon: Icons.emoji_events_rounded,
          gradient: [_blue, const Color(0xFF2563EB)],
        );
      case 'professional':
        return _LevelStyle(
          color: _yellow,
          icon: Icons.military_tech_rounded,
          gradient: [_yellow, const Color(0xFFD97706)],
        );
      case 'elite':
        return _LevelStyle(
          color: _purple,
          icon: Icons.workspace_premium_rounded,
          gradient: [_purple, const Color(0xFF7C3AED)],
        );
      default:
        return _LevelStyle(
          color: _blue,
          icon: Icons.emoji_events_rounded,
          gradient: [_blue, const Color(0xFF2563EB)],
        );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: _bg,
      body: Obx(() {
        final user = authcontroller.user.value;
        if (user == null) {
          return const Center(
            child: CircularProgressIndicator(color: _green, strokeWidth: 2),
          );
        }
        return FadeTransition(
          opacity: _fadeAnim,
          child: CustomScrollView(
            slivers: [
              SliverToBoxAdapter(child: _buildHero(user)),
              SliverToBoxAdapter(child: _buildStatsStrip(user)),
              // ── NEW: Points & Rewards card ─────────────────────
              SliverToBoxAdapter(child: _buildPointsCard()),
              SliverToBoxAdapter(child: _buildInfoSection(user)),
              SliverToBoxAdapter(child: _buildFavourites(user)),
              SliverToBoxAdapter(child: _buildActions()),
              const SliverToBoxAdapter(child: SizedBox(height: 40)),
            ],
          ),
        );
      }),
    );
  }

  // ── Hero ──────────────────────────────────────────────────────────────
  Widget _buildHero(Map user) {
    final level = user['level']?.toString();
    final lvl = _levelStyle(level);
    final imgPath = user['profile_image']?.toString();
    final hasImg = imgPath != null && imgPath.isNotEmpty;
    final name = (user['name'] ?? 'Player').toString();
    final initials = name
        .trim()
        .split(' ')
        .take(2)
        .map((p) => p.isNotEmpty ? p[0].toUpperCase() : '')
        .join();

    return Container(
      color: _bg,
      child: Stack(
        children: [
          Positioned(
            top: -40,
            left: -40,
            right: -40,
            child: Container(
              height: 220,
              decoration: BoxDecoration(
                gradient: RadialGradient(
                  colors: [lvl.color.withOpacity(0.12), Colors.transparent],
                  radius: 0.85,
                ),
              ),
            ),
          ),
          Positioned.fill(child: CustomPaint(painter: _GridPainter())),
          SafeArea(
            bottom: false,
            child: Padding(
              padding: EdgeInsets.fromLTRB(
                20,
                widget.embedded ? 12 : 14,
                20,
                28,
              ),
              child: Column(
                children: [
                  Row(
                    children: [
                      const SizedBox(width: 38),
                      const Spacer(),
                      GestureDetector(
                        onTap: () {
                          Navigator.pushNamed(
                            context,
                            '/edit-profile',
                            arguments: user,
                          );
                        },
                        child: Container(
                          padding: const EdgeInsets.symmetric(
                            horizontal: 12,
                            vertical: 8,
                          ),
                          decoration: BoxDecoration(
                            color: Colors.white.withOpacity(0.06),
                            borderRadius: BorderRadius.circular(10),
                            border: Border.all(
                              color: Colors.white.withOpacity(0.09),
                            ),
                          ),
                          child: Row(
                            children: [
                              Icon(
                                Icons.edit_rounded,
                                color: Colors.white.withOpacity(0.6),
                                size: 14,
                              ),
                              const SizedBox(width: 5),
                              Text(
                                'Edit',
                                style: TextStyle(
                                  color: Colors.white.withOpacity(0.6),
                                  fontSize: 12,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                    ],
                  ),

                  const SizedBox(height: 20),

                  ScaleTransition(
                    scale: _avatarScale,
                    child: Stack(
                      alignment: Alignment.center,
                      children: [
                        Container(
                          width: 104,
                          height: 104,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            border: Border.all(
                              color: lvl.color.withOpacity(0.4),
                              width: 2,
                            ),
                            boxShadow: [
                              BoxShadow(
                                color: lvl.color.withOpacity(0.25),
                                blurRadius: 20,
                                spreadRadius: 2,
                              ),
                            ],
                          ),
                        ),
                        CircleAvatar(
                          radius: 46,
                          backgroundColor: _surface,
                          backgroundImage: hasImg
                              ? NetworkImage(storage.serverPath + imgPath)
                              : null,
                          child: !hasImg
                              ? Text(
                                  initials,
                                  style: TextStyle(
                                    color: lvl.color,
                                    fontSize: 26,
                                    fontWeight: FontWeight.w800,
                                  ),
                                )
                              : null,
                        ),
                        Positioned(
                          bottom: 2,
                          right: 2,
                          child: Container(
                            width: 26,
                            height: 26,
                            decoration: BoxDecoration(
                              gradient: LinearGradient(
                                colors: lvl.gradient,
                                begin: Alignment.topLeft,
                                end: Alignment.bottomRight,
                              ),
                              shape: BoxShape.circle,
                              border: Border.all(color: _bg, width: 2),
                              boxShadow: [
                                BoxShadow(
                                  color: lvl.color.withOpacity(0.4),
                                  blurRadius: 8,
                                ),
                              ],
                            ),
                            child: Icon(
                              lvl.icon,
                              color: Colors.white,
                              size: 12,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),

                  const SizedBox(height: 14),

                  Text(
                    name,
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 22,
                      fontWeight: FontWeight.w800,
                      letterSpacing: -0.3,
                    ),
                  ),

                  const SizedBox(height: 6),

                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 4,
                        ),
                        decoration: BoxDecoration(
                          gradient: LinearGradient(
                            colors: lvl.gradient
                                .map((c) => c.withOpacity(0.18))
                                .toList(),
                          ),
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(color: lvl.color.withOpacity(0.4)),
                        ),
                        child: Row(
                          mainAxisSize: MainAxisSize.min,
                          children: [
                            Icon(lvl.icon, color: lvl.color, size: 11),
                            const SizedBox(width: 4),
                            Text(
                              level ?? 'Player',
                              style: TextStyle(
                                color: lvl.color,
                                fontSize: 11,
                                fontWeight: FontWeight.w800,
                                letterSpacing: 0.5,
                              ),
                            ),
                          ],
                        ),
                      ),
                      const SizedBox(width: 8),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 4,
                        ),
                        decoration: BoxDecoration(
                          color: Colors.white.withOpacity(0.06),
                          borderRadius: BorderRadius.circular(8),
                          border: Border.all(
                            color: Colors.white.withOpacity(0.1),
                          ),
                        ),
                        child: Text(
                          (user['role'] ?? 'player').toString().toUpperCase(),
                          style: TextStyle(
                            color: Colors.white.withOpacity(0.5),
                            fontSize: 10,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 1.5,
                          ),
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

  // ── Stats strip ───────────────────────────────────────────────────────
  Widget _buildStatsStrip(Map user) {
    final bookingCount =
        int.tryParse(user['bookingcount']?.toString() ?? '0') ?? 0;
    final favCount = (user['favoritestadiums'] as List?)?.length ?? 0;
    final memberSince = _formatDate(user['created_at']?.toString());

    final stats = [
      {
        'icon': Icons.calendar_month_rounded,
        'color': _blue,
        'value': '$bookingCount',
        'label': 'Bookings',
      },
      {
        'icon': Icons.favorite_rounded,
        'color': _red,
        'value': '$favCount',
        'label': 'Favourites',
      },
      {
        'icon': Icons.verified_rounded,
        'color': _green,
        'value': memberSince.split(',')[0],
        'label': 'Member Since',
      },
    ];

    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 0, 20, 20),
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 16),
        decoration: BoxDecoration(
          color: _card,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: Colors.white.withOpacity(0.06)),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withOpacity(0.3),
              blurRadius: 16,
              offset: const Offset(0, 6),
            ),
          ],
        ),
        child: Row(
          children: stats.asMap().entries.map((e) {
            final s = e.value;
            final isLast = e.key == stats.length - 1;
            return Expanded(
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      children: [
                        Container(
                          width: 36,
                          height: 36,
                          decoration: BoxDecoration(
                            color: (s['color'] as Color).withOpacity(0.12),
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: Icon(
                            s['icon'] as IconData,
                            color: s['color'] as Color,
                            size: 17,
                          ),
                        ),
                        const SizedBox(height: 7),
                        Text(
                          s['value'] as String,
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 15,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                        Text(
                          s['label'] as String,
                          style: TextStyle(
                            color: Colors.white.withOpacity(0.35),
                            fontSize: 10,
                          ),
                        ),
                      ],
                    ),
                  ),
                  if (!isLast)
                    Container(
                      width: 1,
                      height: 38,
                      color: Colors.white.withOpacity(0.07),
                    ),
                ],
              ),
            );
          }).toList(),
        ),
      ),
    );
  }

  // ── ★ POINTS & REWARDS CARD ───────────────────────────────────────────
  Widget _buildPointsCard() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 0, 20, 20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Section label
          Row(
            children: [
              Container(
                width: 3,
                height: 12,
                decoration: BoxDecoration(
                  color: _gold,
                  borderRadius: BorderRadius.circular(2),
                ),
              ),
              const SizedBox(width: 7),
              Text(
                'POINTS & REWARDS',
                style: TextStyle(
                  color: Colors.white.withOpacity(0.45),
                  fontSize: 10,
                  fontWeight: FontWeight.w700,
                  letterSpacing: 1.8,
                ),
              ),
            ],
          ),

          const SizedBox(height: 12),

          // Main card
          Obx(() {
            final pts = playerPointsController.points.value;
            // Fetch rules from controller
            // These come from your settings table via playerPointsController
            final rules = playerPointsController.rules; // Map<String,dynamic>

            // ── Values from rules (with safe fallbacks) ──────────
            final earnRate = _ruleVal(rules, 'points_earn_rate', '1');
            final redeemRate = _ruleVal(rules, 'points_redeem_rate', '10');
            final minRedeem = _ruleVal(rules, 'points_min_redeem', '20');
            final maxPct = _ruleVal(
              rules,
              'points_max_redeem_percentage',
              '30',
            );
            final maxEarnPer = _ruleVal(
              rules,
              'points_max_earn_per_booking',
              '500',
            );
            final verifiedOnly = _ruleBool(
              rules,
              'points_on_verified_only',
              true,
            );
            final partialAllowed = _ruleBool(
              rules,
              'allow_partial_payment_with_points',
              true,
            );
            final cancelHours = _ruleVal(
              rules,
              'booking_cancellation_hours',
              '2',
            );
            final pointsEnabled = _ruleBool(rules, 'points_enabled', true);

            // ── Dollar value of current points ───────────────────
            final redeemRateInt = int.tryParse(redeemRate) ?? 10;
            final dollarValue = redeemRateInt > 0
                ? (pts / redeemRateInt).toStringAsFixed(2)
                : '0.00';

            return Container(
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(20),
                border: Border.all(color: _gold.withOpacity(0.25)),
                gradient: LinearGradient(
                  colors: [
                    const Color(0xFF1C1800),
                    const Color(0xFF161400),
                    _card,
                  ],
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                ),
                boxShadow: [
                  BoxShadow(
                    color: _gold.withOpacity(0.08),
                    blurRadius: 20,
                    offset: const Offset(0, 6),
                  ),
                ],
              ),
              child: Column(
                children: [
                  // ── Balance header ─────────────────────────────
                  Padding(
                    padding: const EdgeInsets.fromLTRB(18, 18, 18, 14),
                    child: Row(
                      children: [
                        // Coin glow
                        Container(
                          width: 54,
                          height: 54,
                          decoration: BoxDecoration(
                            shape: BoxShape.circle,
                            color: _gold.withOpacity(0.15),
                            border: Border.all(
                              color: _gold.withOpacity(0.4),
                              width: 1.5,
                            ),
                            boxShadow: [
                              BoxShadow(
                                color: _gold.withOpacity(0.25),
                                blurRadius: 16,
                                spreadRadius: 1,
                              ),
                            ],
                          ),
                          child: const Center(
                            child: Text('⭐', style: TextStyle(fontSize: 24)),
                          ),
                        ),

                        const SizedBox(width: 14),

                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  const Text(
                                    'Your Balance',
                                    style: TextStyle(
                                      color: Colors.white54,
                                      fontSize: 11,
                                    ),
                                  ),
                                  const SizedBox(width: 6),
                                  // Active / Disabled badge
                                  Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 6,
                                      vertical: 2,
                                    ),
                                    decoration: BoxDecoration(
                                      color: pointsEnabled
                                          ? _gold.withOpacity(0.18)
                                          : _red.withOpacity(0.15),
                                      borderRadius: BorderRadius.circular(5),
                                      border: Border.all(
                                        color: pointsEnabled
                                            ? _gold.withOpacity(0.4)
                                            : _red.withOpacity(0.35),
                                      ),
                                    ),
                                    child: Text(
                                      pointsEnabled ? 'ACTIVE' : 'DISABLED',
                                      style: TextStyle(
                                        color: pointsEnabled ? _gold : _red,
                                        fontSize: 8,
                                        fontWeight: FontWeight.w900,
                                        letterSpacing: 0.8,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                              const SizedBox(height: 4),
                              Row(
                                crossAxisAlignment: CrossAxisAlignment.end,
                                children: [
                                  AnimatedSwitcher(
                                    duration: const Duration(milliseconds: 350),
                                    child: Text(
                                      '$pts',
                                      key: ValueKey(pts),
                                      style: const TextStyle(
                                        color: _gold,
                                        fontSize: 32,
                                        fontWeight: FontWeight.w900,
                                        letterSpacing: -1,
                                      ),
                                    ),
                                  ),
                                  Padding(
                                    padding: const EdgeInsets.only(
                                      left: 6,
                                      bottom: 5,
                                    ),
                                    child: Text(
                                      'pts',
                                      style: TextStyle(
                                        color: _gold.withOpacity(0.6),
                                        fontSize: 14,
                                        fontWeight: FontWeight.w700,
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ],
                          ),
                        ),

                        // Dollar equivalent pill
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.end,
                          children: [
                            Text(
                              '≈ value',
                              style: TextStyle(
                                color: Colors.white.withOpacity(0.3),
                                fontSize: 10,
                              ),
                            ),
                            const SizedBox(height: 3),
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 10,
                                vertical: 6,
                              ),
                              decoration: BoxDecoration(
                                color: _green.withOpacity(0.1),
                                borderRadius: BorderRadius.circular(10),
                                border: Border.all(
                                  color: _green.withOpacity(0.3),
                                ),
                              ),
                              child: Text(
                                '\$$dollarValue',
                                style: const TextStyle(
                                  color: _green,
                                  fontSize: 14,
                                  fontWeight: FontWeight.w800,
                                ),
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),

                  // ── Progress toward next milestone ─────────────
                  Padding(
                    padding: const EdgeInsets.fromLTRB(18, 0, 18, 14),
                    child: _PointsProgress(
                      points: pts,
                      maxEarnPerBooking: int.tryParse(maxEarnPer) ?? 500,
                    ),
                  ),

                  // ── Divider ────────────────────────────────────
                  Container(height: 1, color: Colors.white.withOpacity(0.06)),

                  // ── Rules grid ─────────────────────────────────
                  Padding(
                    padding: const EdgeInsets.fromLTRB(16, 14, 16, 16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          'HOW POINTS WORK',
                          style: TextStyle(
                            color: Colors.white.withOpacity(0.3),
                            fontSize: 9,
                            fontWeight: FontWeight.w800,
                            letterSpacing: 1.6,
                          ),
                        ),
                        const SizedBox(height: 10),

                        // 2-column rule tiles
                        _RuleGrid(
                          rules: [
                            _RuleItem(
                              icon: Icons.add_circle_rounded,
                              color: _green,
                              title: 'Earn Rate',
                              value:
                                  '\$1 = $earnRate pt${int.tryParse(earnRate)! > 1 ? 's' : ''}',
                            ),
                            _RuleItem(
                              icon: Icons.redeem_rounded,
                              color: _gold,
                              title: 'Redeem Rate',
                              value: '$redeemRate pts = \$1',
                            ),
                            _RuleItem(
                              icon: Icons.lock_clock_rounded,
                              color: _blue,
                              title: 'Min to Redeem',
                              value: '$minRedeem pts',
                            ),
                            _RuleItem(
                              icon: Icons.pie_chart_rounded,
                              color: _purple,
                              title: 'Max Discount',
                              value: '$maxPct% of total',
                            ),
                            _RuleItem(
                              icon: Icons.star_rounded,
                              color: _yellow,
                              title: 'Max per Booking',
                              value: '$maxEarnPer pts',
                            ),
                            _RuleItem(
                              icon: Icons.cancel_schedule_send_rounded,
                              color: _red,
                              title: 'Cancel Window',
                              value: '$cancelHours hrs before',
                            ),
                          ],
                        ),

                        const SizedBox(height: 10),

                        // Inline notice badges
                        Wrap(
                          spacing: 8,
                          runSpacing: 8,
                          children: [
                            if (verifiedOnly)
                              _NoticeBadge(
                                icon: Icons.verified_rounded,
                                color: _green,
                                text: 'Points only on confirmed bookings',
                              ),
                            if (partialAllowed)
                              _NoticeBadge(
                                icon: Icons.call_split_rounded,
                                color: _blue,
                                text: 'Mix points + payment allowed',
                              ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            );
          }),
        ],
      ),
    );
  }

  String _ruleVal(dynamic rules, String key, String fallback) {
    if (rules == null) return fallback;
    try {
      final v = (rules as Map)[key];
      return v?.toString() ?? fallback;
    } catch (_) {
      return fallback;
    }
  }

  bool _ruleBool(dynamic rules, String key, bool fallback) {
    if (rules == null) return fallback;
    try {
      final v = (rules as Map)[key];
      if (v == null) return fallback;
      if (v is bool) return v;
      return v.toString().toLowerCase() == 'true';
    } catch (_) {
      return fallback;
    }
  }

  // ── Info section ──────────────────────────────────────────────────────
  Widget _buildInfoSection(Map user) {
    final lastLogin = user['last_login'];
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 0, 20, 20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const _SectionLabel(label: 'ACCOUNT INFO'),
          const SizedBox(height: 12),
          Container(
            decoration: BoxDecoration(
              color: _card,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: Colors.white.withOpacity(0.06)),
            ),
            child: Column(
              children: [
                _InfoTile(
                  icon: Icons.person_outline_rounded,
                  color: _blue,
                  label: 'Full Name',
                  value: user['name']?.toString() ?? '—',
                ),
                _Divider(),
                _InfoTile(
                  icon: Icons.mail_outline_rounded,
                  color: _green,
                  label: 'Email',
                  value: user['email']?.toString() ?? '—',
                ),
                _Divider(),
                _InfoTile(
                  icon: Icons.phone_outlined,
                  color: _purple,
                  label: 'Phone',
                  value: user['phone']?.toString() ?? '—',
                ),
                _Divider(),
                _InfoTile(
                  icon: Icons.calendar_today_rounded,
                  color: _yellow,
                  label: 'Joined',
                  value: _formatDate(user['created_at']?.toString()),
                ),
                if (lastLogin != null) ...[
                  _Divider(),
                  _InfoTile(
                    icon: Icons.login_rounded,
                    color: _teal,
                    label: 'Last Login',
                    value: _formatDate(lastLogin.toString()),
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }

  // ── Favourite stadiums ────────────────────────────────────────────────
  Widget _buildFavourites(Map user) {
    final favs = (user['favoritestadiums'] as List?) ?? [];
    if (favs.isEmpty) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 0, 20, 20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const _SectionLabel(label: 'FAVOURITE STADIUMS'),
              const Spacer(),
              Text(
                '${favs.length} saved',
                style: TextStyle(
                  color: Colors.white.withOpacity(0.3),
                  fontSize: 11,
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),
          SizedBox(
            height: 140,
            child: ListView.separated(
              scrollDirection: Axis.horizontal,
              itemCount: favs.length,
              separatorBuilder: (_, __) => const SizedBox(width: 12),
              itemBuilder: (_, i) => _FavouriteCard(
                stadium: favs[i] as Map,
                serverPath: storage.serverPath,
                onTap: () {},
              ),
            ),
          ),
        ],
      ),
    );
  }

  // ── Actions ───────────────────────────────────────────────────────────
  Widget _buildActions() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 0, 20, 0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const _SectionLabel(label: 'ACCOUNT'),
          const SizedBox(height: 12),
          Container(
            decoration: BoxDecoration(
              color: _card,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: Colors.white.withOpacity(0.06)),
            ),
            child: Column(
              children: [
                
                _ActionTile(
                  icon: Icons.lock_outline_rounded,
                  color: _purple,
                  label: 'Change Password',
                  onTap: () {
                   Navigator.pushNamed(
  context,
  '/forgot-password',
);
                  },
                ),
                _Divider(),
                _ActionTile(
                  icon: Icons.help_outline_rounded,
                  color: _teal,
                  label: 'Help & Support',
                  onTap: () {},
                ),
                _Divider(),
                _ActionTile(
                  icon: Icons.logout_rounded,
                  color: _red,
                  label: 'Sign Out',
                  isDestructive: true,
                  onTap: () => _confirmLogout(),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  void _confirmLogout() {
    showModalBottomSheet(
      context: context,
      backgroundColor: Colors.transparent,
      builder: (_) => Container(
        padding: const EdgeInsets.fromLTRB(24, 8, 24, 36),
        decoration: const BoxDecoration(
          color: Color(0xFF0F1420),
          borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
        ),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 38,
              height: 4,
              margin: const EdgeInsets.only(bottom: 24),
              decoration: BoxDecoration(
                color: Colors.white.withOpacity(0.12),
                borderRadius: BorderRadius.circular(4),
              ),
            ),
            Container(
              width: 56,
              height: 56,
              decoration: BoxDecoration(
                color: _red.withOpacity(0.12),
                shape: BoxShape.circle,
              ),
              child: const Icon(Icons.logout_rounded, color: _red, size: 24),
            ),
            const SizedBox(height: 16),
            const Text(
              'Sign Out?',
              style: TextStyle(
                color: Colors.white,
                fontSize: 18,
                fontWeight: FontWeight.w800,
              ),
            ),
            const SizedBox(height: 8),
            Text(
              'You\'ll need to sign in again to access your bookings.',
              textAlign: TextAlign.center,
              style: TextStyle(
                color: Colors.white.withOpacity(0.45),
                fontSize: 13,
                height: 1.5,
              ),
            ),
            const SizedBox(height: 24),
            Row(
              children: [
                Expanded(
                  child: GestureDetector(
                    onTap: () => Navigator.pop(context),
                    child: Container(
                      height: 50,
                      alignment: Alignment.center,
                      decoration: BoxDecoration(
                        color: Colors.white.withOpacity(0.06),
                        borderRadius: BorderRadius.circular(13),
                        border: Border.all(
                          color: Colors.white.withOpacity(0.09),
                        ),
                      ),
                      child: Text(
                        'Cancel',
                        style: TextStyle(
                          color: Colors.white.withOpacity(0.6),
                          fontSize: 14,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: GestureDetector(
                    onTap: () {
                      Navigator.pop(context);
                      authcontroller.logout();
                    },
                    child: Container(
                      height: 50,
                      alignment: Alignment.center,
                      decoration: BoxDecoration(
                        color: _red.withOpacity(0.15),
                        borderRadius: BorderRadius.circular(13),
                        border: Border.all(color: _red.withOpacity(0.4)),
                      ),
                      child: const Text(
                        'Sign Out',
                        style: TextStyle(
                          color: _red,
                          fontSize: 14,
                          fontWeight: FontWeight.w800,
                        ),
                      ),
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

// ═════════════════════════════════════════════════════════════════════════════
// POINTS PROGRESS BAR  — shows progress toward next 100-pt milestone
// ═════════════════════════════════════════════════════════════════════════════

class _PointsProgress extends StatelessWidget {
  final int points;
  final int maxEarnPerBooking;
  const _PointsProgress({
    required this.points,
    required this.maxEarnPerBooking,
  });

  @override
  Widget build(BuildContext context) {
    // Milestone every 100 pts
    const step = 100;
    final next = ((points ~/ step) + 1) * step;
    final pct = (points % step) / step;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Text(
              'Progress to $next pts',
              style: TextStyle(
                color: Colors.white.withOpacity(0.35),
                fontSize: 10,
              ),
            ),
            Text(
              '${points % step}/$step',
              style: const TextStyle(
                color: _gold,
                fontSize: 10,
                fontWeight: FontWeight.w700,
              ),
            ),
          ],
        ),
        const SizedBox(height: 6),
        ClipRRect(
          borderRadius: BorderRadius.circular(4),
          child: Stack(
            children: [
              Container(height: 6, color: Colors.white.withOpacity(0.06)),
              FractionallySizedBox(
                widthFactor: pct.clamp(0.0, 1.0),
                child: Container(
                  height: 6,
                  decoration: BoxDecoration(
                    gradient: const LinearGradient(
                      colors: [_gold, Color(0xFFFFAB00)],
                    ),
                    borderRadius: BorderRadius.circular(4),
                    boxShadow: [
                      BoxShadow(color: _gold.withOpacity(0.4), blurRadius: 6),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ],
    );
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// RULE GRID  — 2-column layout
// ═════════════════════════════════════════════════════════════════════════════

class _RuleItem {
  final IconData icon;
  final Color color;
  final String title, value;
  const _RuleItem({
    required this.icon,
    required this.color,
    required this.title,
    required this.value,
  });
}

class _RuleGrid extends StatelessWidget {
  final List<_RuleItem> rules;
  const _RuleGrid({required this.rules});

  @override
  Widget build(BuildContext context) {
    final rows = <Widget>[];
    for (int i = 0; i < rules.length; i += 2) {
      final left = rules[i];
      final right = i + 1 < rules.length ? rules[i + 1] : null;
      rows.add(
        Padding(
          padding: const EdgeInsets.only(bottom: 8),
          child: Row(
            children: [
              Expanded(child: _RuleTile(item: left)),
              const SizedBox(width: 8),
              Expanded(
                child: right != null
                    ? _RuleTile(item: right)
                    : const SizedBox(),
              ),
            ],
          ),
        ),
      );
    }
    return Column(children: rows);
  }
}

class _RuleTile extends StatelessWidget {
  final _RuleItem item;
  const _RuleTile({required this.item});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
      decoration: BoxDecoration(
        color: item.color.withOpacity(0.07),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: item.color.withOpacity(0.18)),
      ),
      child: Row(
        children: [
          Container(
            width: 28,
            height: 28,
            decoration: BoxDecoration(
              color: item.color.withOpacity(0.15),
              borderRadius: BorderRadius.circular(8),
            ),
            child: Icon(item.icon, color: item.color, size: 14),
          ),
          const SizedBox(width: 8),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  item.title,
                  style: TextStyle(
                    color: Colors.white.withOpacity(0.4),
                    fontSize: 9,
                    fontWeight: FontWeight.w600,
                    letterSpacing: 0.3,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  item.value,
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 11,
                    fontWeight: FontWeight.w800,
                  ),
                  overflow: TextOverflow.ellipsis,
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// NOTICE BADGE
// ═════════════════════════════════════════════════════════════════════════════

class _NoticeBadge extends StatelessWidget {
  final IconData icon;
  final Color color;
  final String text;
  const _NoticeBadge({
    required this.icon,
    required this.color,
    required this.text,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
      decoration: BoxDecoration(
        color: color.withOpacity(0.08),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: color.withOpacity(0.25)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, color: color, size: 12),
          const SizedBox(width: 5),
          Text(
            text,
            style: TextStyle(
              color: color.withOpacity(0.85),
              fontSize: 10,
              fontWeight: FontWeight.w600,
            ),
          ),
        ],
      ),
    );
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// FAVOURITE CARD  (unchanged)
// ═════════════════════════════════════════════════════════════════════════════

class _FavouriteCard extends StatelessWidget {
  final Map stadium;
  final String serverPath;
  final VoidCallback onTap;
  const _FavouriteCard({
    required this.stadium,
    required this.serverPath,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final rating = double.tryParse(stadium['rating']?.toString() ?? '0') ?? 0;
    final imgPath = stadium['image']?.toString() ?? '';
    return GestureDetector(
      onTap: onTap,
      child: Container(
        width: 160,
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: Colors.white.withOpacity(0.07)),
          boxShadow: [
            BoxShadow(
              color: Colors.black.withOpacity(0.3),
              blurRadius: 10,
              offset: const Offset(0, 4),
            ),
          ],
        ),
        child: ClipRRect(
          borderRadius: BorderRadius.circular(14),
          child: Stack(
            fit: StackFit.expand,
            children: [
              imgPath.isNotEmpty
                  ? Image.network(
                      serverPath + imgPath,
                      fit: BoxFit.cover,
                      errorBuilder: (_, __, ___) => Container(
                        color: _surface,
                        child: const Icon(
                          Icons.stadium_rounded,
                          color: _green,
                          size: 32,
                        ),
                      ),
                    )
                  : Container(
                      color: _surface,
                      child: const Icon(
                        Icons.stadium_rounded,
                        color: _green,
                        size: 32,
                      ),
                    ),
              Container(
                decoration: const BoxDecoration(
                  gradient: LinearGradient(
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                    colors: [Colors.transparent, Color(0xDD0D1117)],
                    stops: [0.35, 1.0],
                  ),
                ),
              ),
              Positioned(
                left: 10,
                right: 10,
                bottom: 10,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      (stadium['name'] ?? '').toString(),
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 12,
                        fontWeight: FontWeight.w800,
                      ),
                      overflow: TextOverflow.ellipsis,
                    ),
                    const SizedBox(height: 3),
                    Row(
                      children: [
                        Icon(
                          Icons.location_on_rounded,
                          color: Colors.white.withOpacity(0.5),
                          size: 10,
                        ),
                        const SizedBox(width: 2),
                        Expanded(
                          child: Text(
                            (stadium['location'] ?? '').toString(),
                            style: TextStyle(
                              color: Colors.white.withOpacity(0.5),
                              fontSize: 10,
                            ),
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                        const SizedBox(width: 4),
                        const Icon(
                          Icons.star_rounded,
                          color: _yellow,
                          size: 10,
                        ),
                        Text(
                          ' ${rating.toStringAsFixed(1)}',
                          style: const TextStyle(
                            color: _yellow,
                            fontSize: 10,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
              Positioned(
                top: 8,
                right: 8,
                child: Container(
                  width: 26,
                  height: 26,
                  decoration: BoxDecoration(
                    color: Colors.black.withOpacity(0.45),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: const Icon(
                    Icons.favorite_rounded,
                    color: _red,
                    size: 13,
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// SHARED SMALL WIDGETS
// ═════════════════════════════════════════════════════════════════════════════

class _InfoTile extends StatelessWidget {
  final IconData icon;
  final Color color;
  final String label, value;
  const _InfoTile({
    required this.icon,
    required this.color,
    required this.label,
    required this.value,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 13),
      child: Row(
        children: [
          Container(
            width: 34,
            height: 34,
            decoration: BoxDecoration(
              color: color.withOpacity(0.1),
              borderRadius: BorderRadius.circular(10),
            ),
            child: Icon(icon, color: color, size: 16),
          ),
          const SizedBox(width: 12),
          Text(
            label,
            style: TextStyle(
              color: Colors.white.withOpacity(0.4),
              fontSize: 12,
            ),
          ),
          const Spacer(),
          Text(
            value,
            style: const TextStyle(
              color: Colors.white,
              fontSize: 13,
              fontWeight: FontWeight.w600,
            ),
          ),
        ],
      ),
    );
  }
}

class _ActionTile extends StatelessWidget {
  final IconData icon;
  final Color color;
  final String label;
  final VoidCallback onTap;
  final bool isDestructive;
  const _ActionTile({
    required this.icon,
    required this.color,
    required this.label,
    required this.onTap,
    this.isDestructive = false,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      behavior: HitTestBehavior.opaque,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 13),
        child: Row(
          children: [
            Container(
              width: 34,
              height: 34,
              decoration: BoxDecoration(
                color: color.withOpacity(0.1),
                borderRadius: BorderRadius.circular(10),
              ),
              child: Icon(icon, color: color, size: 16),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Text(
                label,
                style: TextStyle(
                  color: isDestructive ? _red : Colors.white.withOpacity(0.8),
                  fontSize: 13,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
            Icon(
              Icons.chevron_right_rounded,
              color: Colors.white.withOpacity(0.2),
              size: 18,
            ),
          ],
        ),
      ),
    );
  }
}

class _SectionLabel extends StatelessWidget {
  final String label;
  const _SectionLabel({required this.label});

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Container(
          width: 3,
          height: 12,
          decoration: BoxDecoration(
            color: _green,
            borderRadius: BorderRadius.circular(2),
          ),
        ),
        const SizedBox(width: 7),
        Text(
          label,
          style: TextStyle(
            color: Colors.white.withOpacity(0.4),
            fontSize: 10,
            fontWeight: FontWeight.w700,
            letterSpacing: 2,
          ),
        ),
      ],
    );
  }
}

class _Divider extends StatelessWidget {
  @override
  Widget build(BuildContext context) => Container(
    height: 1,
    margin: const EdgeInsets.only(left: 62),
    color: Colors.white.withOpacity(0.05),
  );
}

class _LevelStyle {
  final Color color;
  final IconData icon;
  final List<Color> gradient;
  const _LevelStyle({
    required this.color,
    required this.icon,
    required this.gradient,
  });
}

class _GridPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = const Color(0xFF1A1F2E).withOpacity(0.35)
      ..strokeWidth = 1;
    for (double y = 0; y < size.height; y += 44)
      canvas.drawLine(Offset(0, y), Offset(size.width, y), paint);
    for (double x = 0; x < size.width; x += 44)
      canvas.drawLine(Offset(x, 0), Offset(x, size.height), paint);
  }

  @override
  bool shouldRepaint(covariant CustomPainter _) => false;
}
