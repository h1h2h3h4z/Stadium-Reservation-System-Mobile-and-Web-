import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:get/get.dart';
import 'package:stadiumreservationsystem/controllers/StorageService.dart';
import 'package:stadiumreservationsystem/controllers/authControllers.dart';
import 'package:stadiumreservationsystem/controllers/playerStadiumcontroller.dart';
import 'package:stadiumreservationsystem/view/homeUI/screens/StadiumDirectionPage/stadiumDirectionPage.dart';
import 'package:stadiumreservationsystem/view/homeUI/screens/explorescreen/exploreScreen.dart';
import 'package:stadiumreservationsystem/view/homeUI/screens/homescreen/homecontent.dart';
import 'package:stadiumreservationsystem/view/homeUI/screens/mybookings/myBookings.dart';
import 'package:stadiumreservationsystem/view/homeUI/screens/notificationsScreen/notificationsscreen.dart';
import 'package:stadiumreservationsystem/view/homeUI/screens/paymentScreen/paymentScreen.dart';
import 'package:stadiumreservationsystem/view/homeUI/screens/profileScreens/profileScreens.dart';
import 'package:stadiumreservationsystem/view/homeUI/screens/reviewScreen/reviewScreen.dart';
import '../models/player_nav_model.dart';
import '../widgets/player_bottom_nav.dart';
import '../widgets/player_drawer.dart';

// ─────────────────────────────────────────────────────────────────────────────
// PLAYER DASHBOARD
// ─────────────────────────────────────────────────────────────────────────────

class PlayerDashboard extends StatefulWidget {
  const PlayerDashboard({super.key});

  @override
  State<PlayerDashboard> createState() => _PlayerDashboardState();
}

class _PlayerDashboardState extends State<PlayerDashboard>
    with SingleTickerProviderStateMixin {
  bool _drawerOpen = false;

  late AnimationController _drawerCtrl;
  late Animation<double> _drawerAnim;
  late Animation<double> _overlayAnim;

  final Authcontroller _auth = Get.find<Authcontroller>();
  final PlayerStadiumcontroller _player = Get.find<PlayerStadiumcontroller>();

  // Pages are built lazily — static list, no Obx needed here
  static const List<Widget> _pages = [
    _PageContent(index: 0),
    _PageContent(index: 1),
    _PageContent(index: 2),
    _PageContent(index: 3),
    _PageContent(index: 4),
    _PageContent(index: 5),
    _PageContent(index: 6),
    _PageContent(index: 7),
  ];

  @override
  void initState() {
    super.initState();
    _auth.loadUser();
    _drawerCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 280),
    );
    _drawerAnim = CurvedAnimation(
      parent: _drawerCtrl,
      curve: Curves.easeOutCubic,
      reverseCurve: Curves.easeInCubic,
    );
    _overlayAnim =
        CurvedAnimation(parent: _drawerCtrl, curve: Curves.easeOut);
  }

  @override
  void dispose() {
    _drawerCtrl.dispose();
    super.dispose();
  }

  void _toggleDrawer() {
    setState(() => _drawerOpen = !_drawerOpen);
    _drawerOpen ? _drawerCtrl.forward() : _drawerCtrl.reverse();
    HapticFeedback.lightImpact();
  }

  void _closeDrawer() {
    if (_drawerOpen) {
      setState(() => _drawerOpen = false);
      _drawerCtrl.reverse();
    }
  }

  void _selectPage(int index) {
    _player.changePage(index);
    if (index == 2) _auth.setTypeAsRead("bookings");
    HapticFeedback.selectionClick();
    _closeDrawer();
  }

  @override
  Widget build(BuildContext context) {
    final drawerWidth = MediaQuery.of(context).size.width * 0.80;

    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle.light,
      child: Scaffold(
        backgroundColor: const Color(0xFF060C12),
        body: Stack(
          children: [
            // ── Main content ───────────────────────────────────────
            AnimatedBuilder(
              animation: _drawerAnim,
              builder: (_, child) => Transform.translate(
                offset: Offset(drawerWidth * 0.12 * _drawerAnim.value, 0),
                child: child,
              ),
              // FIX: Obx wraps only Column — _player.indexPage.value is
              //      read directly inside, so GetX can track it correctly.
              child: Obx(() {
                final idx = _player.indexPage.value;
                return Column(
                  children: [
                    _PlayerTopBar(
                      selectedIndex: idx,
                      onMenuTap: _toggleDrawer,
                    ),
                    // Stats strip only on Home (index 0)
                    if (idx == 0) const _HomeStatsStrip(),
                    Expanded(
                      child: AnimatedSwitcher(
                        duration: const Duration(milliseconds: 280),
                        transitionBuilder: (child, anim) => FadeTransition(
                          opacity: anim,
                          child: SlideTransition(
                            position: Tween<Offset>(
                              begin: const Offset(0.04, 0),
                              end: Offset.zero,
                            ).animate(anim),
                            child: child,
                          ),
                        ),
                        child: KeyedSubtree(
                          key: ValueKey(idx),
                          child: _pages[idx],
                        ),
                      ),
                    ),
                    PlayerBottomNav(
                      selectedIndex: idx,
                      onTap: _selectPage,
                    ),
                  ],
                );
              }),
            ),

            // ── Scrim ──────────────────────────────────────────────
            AnimatedBuilder(
              animation: _overlayAnim,
              builder: (_, __) {
                if (_overlayAnim.value == 0) return const SizedBox.shrink();
                return GestureDetector(
                  onTap: _closeDrawer,
                  child: Container(
                    color: Colors.black
                        .withOpacity(0.65 * _overlayAnim.value),
                  ),
                );
              },
            ),

            // ── Drawer ─────────────────────────────────────────────
            AnimatedBuilder(
              animation: _drawerAnim,
              builder: (_, child) => Transform.translate(
                offset: Offset(drawerWidth * (_drawerAnim.value - 1), 0),
                child: child,
              ),
              // FIX: Obx wraps only PlayerDrawer — reads indexPage inside.
              child: Obx(() => PlayerDrawer(
                    width: drawerWidth,
                    selectedIndex: _player.indexPage.value,
                    onItemTap: _selectPage,
                    onClose: _closeDrawer,
                    onLogout: _closeDrawer,
                  )),
            ),
          ],
        ),
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// PAGE CONTENT  (pure StatelessWidget, no Obx)
// ─────────────────────────────────────────────────────────────────────────────

class _PageContent extends StatelessWidget {
  final int index;
  const _PageContent({required this.index});

  @override
  Widget build(BuildContext context) {
    switch (index) {
      case 0:
        return const HomeContent();
      case 1:
        return const StadiumExplorePage(embedded: true);
      case 2:
        return const StadiumBookingPage(embedded: true);
      case 3:
        return const StadiumDirectionsPage(embedded: true);
      case 4:
        return const StadiumPaymentsPage(embedded: true);
      case 5:
        return const Reviewscreen(embedded: true);
      case 6:
        return const Notificationsscreen(embedded: true);
      case 7:
        return const StadiumProfilePage(embedded: true);
      default:
        return _DefaultPageContent(item: playerNavItems[index]);
    }
  }
}

class _DefaultPageContent extends StatelessWidget {
  final dynamic item;
  const _DefaultPageContent({required this.item});

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Text(
        item.title,
        style: const TextStyle(color: Colors.white),
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// TOP BAR
// ─────────────────────────────────────────────────────────────────────────────

class _PlayerTopBar extends StatelessWidget {
  final int selectedIndex;
  final VoidCallback onMenuTap;

  const _PlayerTopBar({
    required this.selectedIndex,
    required this.onMenuTap,
  });

  static String _initials(String name) {
    if (name.trim().isEmpty) return '?';
    final parts = name.trim().split(' ');
    if (parts.length == 1) return parts[0][0].toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }

  @override
  Widget build(BuildContext context) {
    final item = playerNavItems[selectedIndex];
    final auth = Get.find<Authcontroller>();
    final storage = Get.find<StorageService>();
    final player = Get.find<PlayerStadiumcontroller>();

    return Container(
      color: const Color(0xFF060C12),
      child: SafeArea(
        bottom: false,
        child: Padding(
          padding: const EdgeInsets.fromLTRB(16, 10, 16, 12),
          child: Row(
            children: [
              // ── Hamburger ──────────────────────────────────────
              GestureDetector(
                onTap: onMenuTap,
                child: Container(
                  width: 42,
                  height: 42,
                  decoration: BoxDecoration(
                    color: const Color(0xFF0F1923),
                    borderRadius: BorderRadius.circular(13),
                    border: Border.all(
                      color: Colors.white.withOpacity(0.07),
                    ),
                  ),
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: const [
                      _MenuLine(width: 18),
                      SizedBox(height: 4),
                      _MenuLine(width: 13),
                    ],
                  ),
                ),
              ),

              const SizedBox(width: 14),

              // ── Title ──────────────────────────────────────────
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        Flexible(
                          child: Text(
                            item.title,
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 17,
                              fontWeight: FontWeight.w800,
                              letterSpacing: -0.5,
                            ),
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                        // FIX: dedicated Obx only for the badge
                        if (selectedIndex == 6)
                          Obx(() {
                            final count = auth.unreadNotificationsCount;
                            if (count == 0) return const SizedBox.shrink();
                            return Padding(
                              padding: const EdgeInsets.only(left: 8),
                              child: Container(
                                padding: const EdgeInsets.symmetric(
                                    horizontal: 6, vertical: 2),
                                decoration: BoxDecoration(
                                  color: item.accentColor,
                                  borderRadius: BorderRadius.circular(6),
                                ),
                                child: Text(
                                  count > 99 ? '99+' : '$count',
                                  style: const TextStyle(
                                    color: Colors.black,
                                    fontSize: 9,
                                    fontWeight: FontWeight.w900,
                                  ),
                                ),
                              ),
                            );
                          }),
                      ],
                    ),
                    Text(
                      item.subtitle,
                      style: TextStyle(
                        color: Colors.white.withOpacity(0.32),
                        fontSize: 10.5,
                      ),
                      overflow: TextOverflow.ellipsis,
                    ),
                  ],
                ),
              ),

              // ── Notification bell ──────────────────────────────
              // FIX: own Obx — reads auth.notifications directly
              Obx(() {
                final unread = auth.notifications
                    .where((n) => n['is_read'] == false)
                    .length;
                return _TopBarIconBtn(
                  icon: Icons.notifications_outlined,
                  badgeCount: unread,
                  color: const Color(0xFF00E5FF),
                  onTap: () => player.changePage(6),
                );
              }),

              const SizedBox(width: 8),

              // ── Avatar ────────────────────────────────────────
              // FIX: own Obx — reads auth.user directly
              Obx(() {
                final user = auth.user.value;
                final image = user?['profile_image']?.toString();
                final name = (user?['name'] ?? '').toString();
                return GestureDetector(
                  onTap: () => player.changePage(7),
                  child: Container(
                    width: 38,
                    height: 38,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      gradient: image == null 
                          ? LinearGradient(
                              colors: [
                                item.accentColor,
                                item.accentColor.withOpacity(0.5),
                              ],
                            )
                          : null,
                      image: image != null && image.isNotEmpty
                          ? DecorationImage(
                              image: NetworkImage(
                                  storage.serverPath + image),
                              fit: BoxFit.cover,
                            )
                          : null,
                      boxShadow: [
                        BoxShadow(
                          color: item.accentColor.withOpacity(0.25),
                          blurRadius: 10,
                        ),
                      ],
                    ),
                    child: image == null
                        ? Center(
                            child: Text(
                              _initials(name),
                              style: const TextStyle(
                                color: Colors.black,
                                fontSize: 12,
                                fontWeight: FontWeight.w900,
                              ),
                            ),
                          )
                        : null,
                  ),
                );
              }),
            ],
          ),
        ),
      ),
    );
  }
}

class _MenuLine extends StatelessWidget {
  final double width;
  const _MenuLine({required this.width});

  @override
  Widget build(BuildContext context) {
    return Container(
      width: width,
      height: 2,
      decoration: BoxDecoration(
        color: Colors.white.withOpacity(0.7),
        borderRadius: BorderRadius.circular(1),
      ),
    );
  }
}

class _TopBarIconBtn extends StatelessWidget {
  final IconData icon;
  final int badgeCount;
  final Color color;
  final VoidCallback onTap;

  const _TopBarIconBtn({
    required this.icon,
    required this.badgeCount,
    required this.color,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Stack(
        clipBehavior: Clip.none,
        children: [
          Container(
            width: 38,
            height: 38,
            decoration: BoxDecoration(
              color: const Color(0xFF0F1923),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: Colors.white.withOpacity(0.07)),
            ),
            child: Icon(
              icon,
              color: Colors.white.withOpacity(0.6),
              size: 20,
            ),
          ),
          if (badgeCount > 0)
            Positioned(
              top: -3,
              right: -3,
              child: Container(
                width: 16,
                height: 16,
                decoration: BoxDecoration(
                  color: color,
                  shape: BoxShape.circle,
                  border: Border.all(
                      color: const Color(0xFF060C12), width: 1.5),
                ),
                child: Center(
                  child: Text(
                    '$badgeCount',
                    style: const TextStyle(
                      color: Colors.black,
                      fontSize: 8,
                      fontWeight: FontWeight.w900,
                    ),
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// HOME STATS STRIP  (StatefulWidget — loads payments once)
// ─────────────────────────────────────────────────────────────────────────────

class _HomeStatsStrip extends StatefulWidget {
  const _HomeStatsStrip();

  @override
  State<_HomeStatsStrip> createState() => _HomeStatsStripState();
}

class _HomeStatsStripState extends State<_HomeStatsStrip> {
  final _auth = Get.find<Authcontroller>();
  final _player = Get.find<PlayerStadiumcontroller>();

  List _payments = [];
  bool _loaded = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final data = await _player.getPayments();
    if (!mounted) return;
    setState(() {
      _payments = data ;
      _loaded = true;
    });
  }

  int get _pendingCount =>
      _payments.where((p) => p['status'] == 'pending').length;

  double get _totalSpent => _payments
      .where((p) => p['status'] == 'verified')
      .fold(0.0, (s, p) => s + (double.tryParse(p['amount'].toString()) ?? 0));

  String get _spentLabel {
    if (!_loaded) return '…';
    return _totalSpent >= 1000
        ? '\$${(_totalSpent / 1000).toStringAsFixed(1)}k'
        : '\$${_totalSpent.toStringAsFixed(0)}';
  }

  @override
  Widget build(BuildContext context) {
    // FIX: Obx here reads auth.user.value — a real observable —
    //      so GetX can track it correctly. Nothing else is in this Obx.
    return Obx(() {
      final bookingCount =
          (_auth.user.value?['bookingcount'] ?? 0).toString();

      final stats = [
        {
          'label': 'Bookings',
          'value': bookingCount,
          'icon': Icons.event_note_rounded,
          'color': const Color(0xFFFF6B35),
        },
        {
          'label': 'Pending',
          'value': _loaded ? '$_pendingCount' : '…',
          'icon': Icons.upcoming_rounded,
          'color': const Color(0xFF39FF14),
        },
        {
          'label': 'Spent',
          'value': _spentLabel,
          'icon': Icons.account_balance_wallet_rounded,
          'color': const Color(0xFFFFD600),
        },
        {
          'label': 'Payments',
          'value': _loaded ? '${_payments.length}' : '…',
          'icon': Icons.receipt_long_rounded,
          'color': const Color(0xFF00E5FF),
        },
      ];

      return Padding(
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
        child: Row(
          children: List.generate(stats.length, (i) {
            final s = stats[i];
            final color = s['color'] as Color;
            return Expanded(
              child: Container(
                margin: EdgeInsets.only(right: i < stats.length - 1 ? 8 : 0),
                padding: const EdgeInsets.symmetric(
                    horizontal: 10, vertical: 12),
                decoration: BoxDecoration(
                  color: const Color(0xFF0A1420),
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: color.withOpacity(0.15)),
                ),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(s['icon'] as IconData, color: color, size: 18),
                    const SizedBox(height: 5),
                    AnimatedSwitcher(
                      duration: const Duration(milliseconds: 350),
                      child: Text(
                        s['value'] as String,
                        key: ValueKey(s['value']),
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 15,
                          fontWeight: FontWeight.w800,
                          letterSpacing: -0.5,
                        ),
                      ),
                    ),
                    Text(
                      s['label'] as String,
                      style: TextStyle(
                        color: Colors.white.withOpacity(0.35),
                        fontSize: 9,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ],
                ),
              ),
            );
          }),
        ),
      );
    });
  }
}