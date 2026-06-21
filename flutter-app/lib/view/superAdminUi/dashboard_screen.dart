import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:get/get.dart';
import 'package:stadiumreservationsystem/controllers/authControllers.dart';
import 'package:stadiumreservationsystem/view/superAdminUi/pages/bookings_page.dart';
import 'package:stadiumreservationsystem/view/superAdminUi/pages/overview_page.dart';
import 'package:stadiumreservationsystem/view/superAdminUi/pages/stadiums_page.dart';
import '../../models/nav_model.dart';
import '../widgets/nav_tile.dart';
import '../widgets/stat_card.dart';

class DashboardScreen extends StatefulWidget {
  const DashboardScreen({super.key});

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen>
    with SingleTickerProviderStateMixin {
  int _selectedIndex = 0;
  bool _sidebarOpen = false;
  late AnimationController _drawerController;
  late Animation<double> _drawerAnimation;
  late Animation<double> _overlayAnimation;
  @override
  void initState() {
    super.initState();
    _drawerController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 300),
    );
    _drawerAnimation = CurvedAnimation(
      parent: _drawerController,
      curve: Curves.easeOutCubic,
      reverseCurve: Curves.easeInCubic,
    );
    _overlayAnimation = CurvedAnimation(
      parent: _drawerController,
      curve: Curves.easeOut,
    );
  }

  @override
  void dispose() {
    _drawerController.dispose();
    super.dispose();
  }

  void _toggleSidebar() {
    setState(() => _sidebarOpen = !_sidebarOpen);
    if (_sidebarOpen) {
      _drawerController.forward();
    } else {
      _drawerController.reverse();
    }
    HapticFeedback.lightImpact();
  }

  void _closeSidebar() {
    if (_sidebarOpen) {
      setState(() => _sidebarOpen = false);
      _drawerController.reverse();
    }
  }

  void _selectItem(int index) {
    setState(() => _selectedIndex = index);
    HapticFeedback.selectionClick();
    _closeSidebar();
  }

  @override
  Widget build(BuildContext context) {
    final size = MediaQuery.of(context).size;
    final drawerWidth = size.width * 0.82;

    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle.light,
      child: Scaffold(
        backgroundColor: const Color(0xFF070D14),
        body: Stack(
          children: [
            // ── Main content ──────────────────────────────────────────
            _MainContent(
              selectedIndex: _selectedIndex,
              onMenuTap: _toggleSidebar,
              drawerAnimation: _drawerAnimation,
              drawerWidth: drawerWidth,
              onItemSelected: _selectItem,
            ),

            // ── Scrim overlay ────────────────────────────────────────
            AnimatedBuilder(
              animation: _overlayAnimation,
              builder: (context, _) {
                if (_overlayAnimation.value == 0) {
                  return const SizedBox.shrink();
                }
                return GestureDetector(
                  onTap: _closeSidebar,
                  child: Container(
                    // ignore: deprecated_member_use
                    color: Colors.black.withOpacity(
                      0.6 * _overlayAnimation.value,
                    ),
                  ),
                );
              },
            ),

            // ── Sidebar drawer ────────────────────────────────────────
            AnimatedBuilder(
              animation: _drawerAnimation,
              builder: (context, child) {
                final offset = drawerWidth * (_drawerAnimation.value - 1);
                return Transform.translate(
                  offset: Offset(offset, 0),
                  child: child,
                );
              },
              child: _Sidebar(
                width: drawerWidth,
                selectedIndex: _selectedIndex,
                onItemTap: _selectItem,
                onClose: _closeSidebar,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN CONTENT
// ─────────────────────────────────────────────────────────────────────────────

class _MainContent extends StatelessWidget {
  final int selectedIndex;
  final VoidCallback onMenuTap;
  final Animation<double> drawerAnimation;
  final double drawerWidth;
  final Function(int) onItemSelected;
  const _MainContent({
    required this.selectedIndex,
    required this.onMenuTap,
    required this.drawerAnimation,
    required this.drawerWidth,
    required this.onItemSelected,
  });
  final List<Widget> _pages = const [
    OverviewPage(),
    StadiumsPage(),
    BookingsPage(),
  ];
  @override
  Widget build(BuildContext context) {
    final item = navItems[selectedIndex];

    return AnimatedBuilder(
      animation: drawerAnimation,
      builder: (context, child) {
        return Transform.translate(
          offset: Offset(drawerWidth * 0.15 * drawerAnimation.value, 0),
          child: child,
        );
      },
      child: SafeArea(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            // Top bar
            _TopBar(item: item, onMenuTap: onMenuTap),

            // Quick stats
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
              child: GridView.count(
                crossAxisCount: 2,
                shrinkWrap: true,
                physics: const NeverScrollableScrollPhysics(),
                mainAxisSpacing: 8,
                crossAxisSpacing: 8,
                childAspectRatio: 2.4,
                children: const [
                  StatCard(
                    label: 'Active Stadiums',
                    value: '24',
                    icon: Icons.stadium_rounded,
                    color: Color(0xFF69FF47),
                  ),
                  StatCard(
                    label: 'Today\'s Bookings',
                    value: '138',
                    icon: Icons.event_available_rounded,
                    color: Color(0xFFFF6B35),
                  ),
                  StatCard(
                    label: 'Revenue Today',
                    value: '\$9.4K',
                    icon: Icons.payments_rounded,
                    color: Color(0xFF00E5FF),
                  ),
                ],
              ),
            ),

            const SizedBox(height: 20),

            // Section header
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 20),
              child: Text(
                'NAVIGATION',
                style: TextStyle(
                  // ignore: deprecated_member_use
                  color: Colors.white.withOpacity(0.25),
                  fontSize: 10,
                  fontWeight: FontWeight.w700,
                  letterSpacing: 2.0,
                ),
              ),
            ),
            const SizedBox(height: 8),

            // Bottom nav tabs (horizontal scroll)
            SizedBox(
              height: 48,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 16),
                itemCount: navItems.length,
                separatorBuilder: (_, __) => const SizedBox(width: 8),
                itemBuilder: (context, index) {
                  final n = navItems[index];
                  final sel = index == selectedIndex;
                  return GestureDetector(
                    onTap: () {
                      onItemSelected(index);
                      // Notify parent via callback isn't available here
                      // so we use a workaround via key or just show nav
                    },
                    child: AnimatedContainer(
                      duration: const Duration(milliseconds: 200),
                      padding: const EdgeInsets.symmetric(
                        horizontal: 14,
                        vertical: 8,
                      ),
                      decoration: BoxDecoration(
                        color: sel
                            // ignore: deprecated_member_use
                            ? n.accentColor.withOpacity(0.15)
                            : const Color(0xFF0F1923),
                        borderRadius: BorderRadius.circular(24),
                        border: Border.all(
                          color: sel
                              // ignore: deprecated_member_use
                              ? n.accentColor.withOpacity(0.5)
                              // ignore: deprecated_member_use
                              : Colors.white.withOpacity(0.07),
                          width: 1,
                        ),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(
                            n.icon,
                            color: sel
                                ? n.accentColor
                                // ignore: deprecated_member_use
                                : Colors.white.withOpacity(0.35),
                            size: 15,
                          ),
                          if (sel) ...[
                            const SizedBox(width: 6),
                            Text(
                              n.title.split(' ').first,
                              style: TextStyle(
                                color: n.accentColor,
                                fontSize: 11,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ],
                        ],
                      ),
                    ),
                  );
                },
              ),
            ),

            const SizedBox(height: 24),
            Expanded(
              child: AnimatedSwitcher(
                duration: const Duration(milliseconds: 300),
                transitionBuilder: (child, animation) {
                  return FadeTransition(
                    opacity: animation,
                    child: SlideTransition(
                      position: Tween<Offset>(
                        begin: const Offset(0.05, 0),
                        end: Offset.zero,
                      ).animate(animation),
                      child: child,
                    ),
                  );
                },
                child: _pages[selectedIndex],
              ),
            ),
          ],

          // Content placeholder
        ),
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// TOP BAR
// ─────────────────────────────────────────────────────────────────────────────

class _TopBar extends StatelessWidget {
  final NavItem item;
  final VoidCallback onMenuTap;

  const _TopBar({required this.item, required this.onMenuTap});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 10, 16, 0),
      child: Row(
        children: [
          // Menu button
          GestureDetector(
            onTap: onMenuTap,
            child: Container(
              width: 40,
              height: 40,
              decoration: BoxDecoration(
                color: const Color(0xFF0F1923),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(
                  // ignore: deprecated_member_use
                  color: Colors.white.withOpacity(0.08),
                  width: 1,
                ),
              ),
              child: Icon(
                Icons.menu_rounded,
                // ignore: deprecated_member_use
                color: Colors.white.withOpacity(0.8),
                size: 20,
              ),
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
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 16,
                    fontWeight: FontWeight.w700,
                    letterSpacing: -0.4,
                  ),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
                Text(
                  'Stadium Reservation System',
                  style: TextStyle(
                    // ignore: deprecated_member_use
                    color: Colors.white.withOpacity(0.35),
                    fontSize: 10,
                    letterSpacing: 0.2,
                  ),
                ),
              ],
            ),
          ),

          // Avatar
          Container(
            width: 36,
            height: 36,
            decoration: BoxDecoration(
              gradient: LinearGradient(
                // ignore: deprecated_member_use
                colors: [item.accentColor, item.accentColor.withOpacity(0.4)],
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
              ),
              borderRadius: BorderRadius.circular(10),
            ),
            child: const Center(
              child: Text(
                'AD',
                style: TextStyle(
                  color: Colors.black,
                  fontSize: 12,
                  fontWeight: FontWeight.w800,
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
// CONTENT PLACEHOLDER
// ─────────────────────────────────────────────────────────────────────────────

// class _ContentPlaceholder extends StatelessWidget {
//   final NavItem item;

//   const _ContentPlaceholder({required this.item});

//   @override
//   Widget build(BuildContext context) {
//     return Container(
//       margin: const EdgeInsets.fromLTRB(16, 0, 16, 16),
//       decoration: BoxDecoration(
//         color: const Color(0xFF0A1320),
//         borderRadius: BorderRadius.circular(20),
//         border: Border.all(
//           color: item.accentColor.withOpacity(0.15),
//           width: 1,
//         ),
//       ),
//       child: Column(
//         mainAxisAlignment: MainAxisAlignment.center,
//         children: [
//           Container(
//             width: 64,
//             height: 64,
//             decoration: BoxDecoration(
//               color: item.accentColor.withOpacity(0.1),
//               shape: BoxShape.circle,
//               border: Border.all(
//                 color: item.accentColor.withOpacity(0.3),
//                 width: 1.5,
//               ),
//             ),
//             child: Icon(item.icon, color: item.accentColor, size: 30),
//           ),
//           const SizedBox(height: 16),
//           Text(
//             item.title,
//             style: const TextStyle(
//               color: Colors.white,
//               fontSize: 16,
//               fontWeight: FontWeight.w600,
//               letterSpacing: -0.3,
//             ),
//           ),
//           const SizedBox(height: 6),
//           Text(
//             'Screen content goes here',
//             style: TextStyle(
//               color: Colors.white.withOpacity(0.3),
//               fontSize: 12,
//             ),
//           ),
//         ],
//       ),
//     );
//   }
// }

// ─────────────────────────────────────────────────────────────────────────────
// SIDEBAR
// ─────────────────────────────────────────────────────────────────────────────

// ignore: must_be_immutable
class _Sidebar extends StatelessWidget {
  final double width;
  final int selectedIndex;
  final void Function(int) onItemTap;
  final VoidCallback onClose;

  _Sidebar({
    required this.width,
    required this.selectedIndex,
    required this.onItemTap,
    required this.onClose,
  });
  Authcontroller authcontroller = Get.find<Authcontroller>();

  @override
  Widget build(BuildContext context) {
    return Align(
      alignment: Alignment.centerLeft,
      child: Container(
        width: width,
        height: double.infinity,
        decoration: BoxDecoration(
          color: const Color(0xFF08111A),
          boxShadow: [
            BoxShadow(
              // ignore: deprecated_member_use
              color: Colors.black.withOpacity(0.6),
              blurRadius: 30,
              offset: const Offset(8, 0),
            ),
          ],
        ),
        child: SafeArea(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              // Sidebar header
              Padding(
                padding: const EdgeInsets.fromLTRB(20, 14, 16, 20),
                child: Row(
                  children: [
                    // Logo mark
                    Container(
                      width: 36,
                      height: 36,
                      decoration: BoxDecoration(
                        gradient: const LinearGradient(
                          colors: [Color(0xFF00E5FF), Color(0xFF69FF47)],
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                        ),
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: const Icon(
                        Icons.stadium_rounded,
                        color: Colors.black,
                        size: 20,
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'StadiumOS',
                            style: TextStyle(
                              color: Colors.white,
                              fontSize: 15,
                              fontWeight: FontWeight.w800,
                              letterSpacing: -0.5,
                            ),
                          ),
                          Text(
                            'Admin Panel',
                            style: TextStyle(
                              // ignore: deprecated_member_use
                              color: Colors.white.withOpacity(0.35),
                              fontSize: 10,
                              letterSpacing: 0.5,
                            ),
                          ),
                        ],
                      ),
                    ),
                    GestureDetector(
                      onTap: onClose,
                      child: Container(
                        width: 30,
                        height: 30,
                        decoration: BoxDecoration(
                          // ignore: deprecated_member_use
                          color: Colors.white.withOpacity(0.06),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Icon(
                          Icons.close_rounded,
                          // ignore: deprecated_member_use
                          color: Colors.white.withOpacity(0.5),
                          size: 16,
                        ),
                      ),
                    ),
                  ],
                ),
              ),

              // Divider
              Container(
                height: 1,
                margin: const EdgeInsets.symmetric(horizontal: 16),
                // ignore: deprecated_member_use
                color: Colors.white.withOpacity(0.06),
              ),
              const SizedBox(height: 10),

              // Nav items
              Expanded(
                child: ListView.builder(
                  padding: EdgeInsets.zero,
                  itemCount: navItems.length,
                  itemBuilder: (context, index) {
                    return NavTile(
                      item: navItems[index],
                      isSelected: index == selectedIndex,
                      index: index,
                      onTap: () => onItemTap(index),
                    );
                  },
                ),
              ),

              // Bottom profile strip
              Container(
                height: 1,
                margin: const EdgeInsets.symmetric(horizontal: 16),
                // ignore: deprecated_member_use
                color: Colors.white.withOpacity(0.06),
              ),
              Padding(
                padding: const EdgeInsets.all(16),
                child: Row(
                  children: [
                    Container(
                      width: 36,
                      height: 36,
                      decoration: BoxDecoration(
                        gradient: const LinearGradient(
                          colors: [Color(0xFFB47AFF), Color(0xFF00E5FF)],
                        ),
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: const Center(
                        child: Text(
                          'AD',
                          style: TextStyle(
                            color: Colors.black,
                            fontSize: 12,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'Admin User',
                            style: TextStyle(
                              color: Colors.white,
                              fontSize: 13,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                          Text(
                            'admin@stadiumos.com',
                            style: TextStyle(
                              // ignore: deprecated_member_use
                              color: Colors.white.withOpacity(0.35),
                              fontSize: 10,
                            ),
                            overflow: TextOverflow.ellipsis,
                          ),
                        ],
                      ),
                    ),
                    IconButton(
                      onPressed: () {
                        authcontroller.logout();
                      },
                      icon: Icon(Icons.logout_rounded, size: 18),
                      // ignore: deprecated_member_use
                      color: Colors.white.withOpacity(0.3),
                    ),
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
