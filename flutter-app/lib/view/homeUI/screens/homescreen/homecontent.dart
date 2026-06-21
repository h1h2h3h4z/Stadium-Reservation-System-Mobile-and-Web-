// ─────────────────────────────────────────────────────────────────────────────
// home_content.dart
// ─────────────────────────────────────────────────────────────────────────────

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:get/get.dart';
import 'package:stadiumreservationsystem/controllers/playerStadiumcontroller.dart';
import 'package:stadiumreservationsystem/controllers/StorageService.dart';

// ═════════════════════════════════════════════════════════════════════════════
// PALETTE
// ═════════════════════════════════════════════════════════════════════════════
const _card = Color(0xFF0A1420);
const _surface = Color(0xFF0F1A26);
const _green = Color(0xFF39FF14);
const _cyan = Color(0xFF00E5FF);
const _orange = Color(0xFFFF6B35);
const _yellow = Color(0xFFFFD600);
const _purple = Color(0xFFB47AFF);
const _red = Color(0xFFFF4757);

// ═════════════════════════════════════════════════════════════════════════════
// HOME CONTENT
// ═════════════════════════════════════════════════════════════════════════════

class HomeContent extends StatefulWidget {
  const HomeContent({super.key});

  @override
  State<HomeContent> createState() => _HomeContentState();
}

class _HomeContentState extends State<HomeContent> {
  final PlayerStadiumcontroller playerController =
      Get.find<PlayerStadiumcontroller>();

  List _all = [];
  List _filtered = [];
  List _payments = [];
  bool _isLoading = true;
  String _query = '';
  String _activeFilter = 'All';
  final _searchCtrl = TextEditingController();

  final List<String> _filters = ['All', 'Nearby', 'Open Now', 'Top Rated'];

  @override
  void initState() {
    super.initState();
    _loadAll();
  }

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  Future<void> _loadAll() async {
    if (!mounted) return;
    setState(() => _isLoading = true);
    try {
      // Run both requests in parallel with explicit typed futures
      final stadiumFuture = playerController.showStadiums();
      final paymentFuture = playerController.getPayments();
      final stadiums = await stadiumFuture;
      final payments = await paymentFuture;
      if (!mounted) return;
      setState(() {
        _all = stadiums;
        _payments = payments;
        _applyFilter();
        _isLoading = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() => _isLoading = false);
    }
  }

  void _applyFilter() {
    var list = List.from(_all);
    if (_query.isNotEmpty) {
      list = list.where((s) {
        final name = (s['name'] ?? '').toString().toLowerCase();
        final loc = (s['location'] ?? '').toString().toLowerCase();
        return name.contains(_query) || loc.contains(_query);
      }).toList();
    }
    if (_activeFilter == 'Top Rated') {
      list.sort((a, b) {
        final ra = double.tryParse(a['rating']?.toString() ?? '0') ?? 0;
        final rb = double.tryParse(b['rating']?.toString() ?? '0') ?? 0;
        return rb.compareTo(ra);
      });
    }
    if (_activeFilter == 'Open Now') {
      list = list.where((s) => s['is_active'] == true).toList();
    }
    setState(() => _filtered = list);
  }

  // ── Payment helpers ───────────────────────────────────────────────────
  double get _totalPaid => _payments
      .where((p) => p['status'] == 'verified')
      .fold(0.0, (s, p) => s + (double.tryParse(p['amount'].toString()) ?? 0));

  int get _pendingCount =>
      _payments.where((p) => p['status'] == 'pending').length;

  List get _recentPayments => _payments.take(3).toList();

  // ── Build ─────────────────────────────────────────────────────────────
  @override
  Widget build(BuildContext context) {
    return RefreshIndicator(
      color: _green,
      backgroundColor: _surface,
      onRefresh: _loadAll,
      child: CustomScrollView(
        physics: const AlwaysScrollableScrollPhysics(),
        slivers: [
          // Greeting + search
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  _GreetingRow(),
                  const SizedBox(height: 16),
                  _SearchBar(
                    controller: _searchCtrl,
                    onChanged: (v) {
                      _query = v.toLowerCase();
                      _applyFilter();
                    },
                  ),
                  const SizedBox(height: 16),
                ],
              ),
            ),
          ),

         
          // Quick actions
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 20, 16, 0),
              child: _QuickActionsRow(
                onBookNow: () => playerController.changePage(1),
                onMyBookings: () => playerController.changePage(2),
                onPayments: () => playerController.changePage(4),
                onNearby: () => playerController.changePage(1),
              ),
            ),
          ),

          // Payments summary strip (only when data loaded)
          if (!_isLoading && _payments.isNotEmpty)
            SliverToBoxAdapter(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(16, 22, 16, 0),
                child: _PaymentsSummary(
                  totalPaid: _totalPaid,
                  pendingCount: _pendingCount,
                  recentPayments: _recentPayments,
                  onViewAll: () => playerController.changePage(4),
                ),
              ),
            ),

          // Section header + filter chips
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 24, 16, 0),
              child: _SectionHeader(
                title: 'Available Stadiums',
                count: _filtered.length,
              ),
            ),
          ),

          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.only(top: 12),
              child: _FilterChipsRow(
                filters: _filters,
                active: _activeFilter,
                onSelect: (f) {
                  setState(() => _activeFilter = f);
                  _applyFilter();
                  HapticFeedback.selectionClick();
                },
              ),
            ),
          ),

          // Stadium list / skeleton / empty
          if (_isLoading)
            const SliverToBoxAdapter(
              child: Padding(
                padding: EdgeInsets.only(top: 40),
                child: _StadiumSkeleton(),
              ),
            )
          else if (_filtered.isEmpty)
            SliverToBoxAdapter(
              child: _EmptyState(
                isSearch: _query.isNotEmpty,
                onReset: () {
                  _searchCtrl.clear();
                  _query = '';
                  _activeFilter = 'All';
                  _applyFilter();
                },
              ),
            )
          else
            SliverPadding(
              padding: const EdgeInsets.fromLTRB(16, 12, 16, 100),
              sliver: SliverList(
                delegate: SliverChildBuilderDelegate(
                  (context, index) {
                    final s = _filtered[index];
                    return _StadiumCard(
                      data: s,
                      onTap: () =>
                          Get.toNamed('/stadiumdetails', arguments: s),
                    );
                  },
                  childCount: _filtered.length,
                ),
              ),
            ),
        ],
      ),
    );
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// PAYMENTS SUMMARY STRIP
// ═════════════════════════════════════════════════════════════════════════════

class _PaymentsSummary extends StatelessWidget {
  final double totalPaid;
  final int pendingCount;
  final List recentPayments;
  final VoidCallback onViewAll;

  const _PaymentsSummary({
    required this.totalPaid,
    required this.pendingCount,
    required this.recentPayments,
    required this.onViewAll,
  });

  static _MethodStyle _methodStyle(String? method) {
    switch (method) {
      case 'card':
        return _MethodStyle(
            icon: Icons.credit_card_rounded, color: _cyan, label: 'Card');
      case 'whish':
        return _MethodStyle(
            icon: Icons.account_balance_wallet_rounded,
            color: _purple,
            label: 'Whish');
      case 'cash':
        return _MethodStyle(
            icon: Icons.payments_rounded, color: _green, label: 'Cash');
      default:
        return _MethodStyle(
            icon: Icons.attach_money_rounded,
            color: Colors.white38,
            label: '—');
    }
  }
String _timeAgo(String? raw) {
  if (raw == null || raw.isEmpty) return '';
  print('Parsing ===============================================date: $raw');
  try {
    final dt = DateTime.parse(raw).toLocal();
    final diff = DateTime.now().difference(dt);
    if (diff.isNegative) {
      return 'Just now';
    }

    if (diff.inMinutes < 60) {
      return '${diff.inMinutes}m ago';
    }

    if (diff.inHours < 24) {
      return '${diff.inHours}h ago';
    }

    return '${diff.inDays}d ago';
  } catch (e) {
    return '';
  }
}

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: _card,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: Colors.white.withOpacity(0.06)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.25),
            blurRadius: 14,
            offset: const Offset(0, 5),
          ),
        ],
      ),
      child: Column(
        children: [
          // Header row
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 14, 16, 0),
            child: Row(
              children: [
                Container(
                  width: 3,
                  height: 14,
                  decoration: BoxDecoration(
                    color: _yellow,
                    borderRadius: BorderRadius.circular(2),
                  ),
                ),
                const SizedBox(width: 8),
                const Text(
                  'Recent Payments',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 14,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -0.3,
                  ),
                ),
                const Spacer(),
                GestureDetector(
                  onTap: onViewAll,
                  child: Text(
                    'View all',
                    style: TextStyle(
                      color: _cyan.withOpacity(0.7),
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                    ),
                  ),
                ),
              ],
            ),
          ),

          // Totals row
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
            child: Row(
              children: [
                _MiniStat(
                  label: 'Total Paid',
                  value: '\$${totalPaid.toStringAsFixed(2)}',
                  color: _green,
                  icon: Icons.check_circle_rounded,
                ),
                const SizedBox(width: 10),
                _MiniStat(
                  label: 'Pending',
                  value: '$pendingCount transactions',
                  color: _yellow,
                  icon: Icons.schedule_rounded,
                ),
              ],
            ),
          ),

          // Divider
          Divider(
            height: 1,
            color: Colors.white.withOpacity(0.05),
            indent: 16,
            endIndent: 16,
          ),

          // Recent payment rows
          ...recentPayments.asMap().entries.map((e) {
            final p = e.value as Map;
            final m = _methodStyle(p['method']?.toString());
            final isVerified = p['status'] == 'verified';
            final amount =
                double.tryParse(p['amount']?.toString() ?? '') ?? 0;
            final isLast = e.key == recentPayments.length - 1;

            return Column(
              children: [
                Padding(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 16, vertical: 11),
                  child: Row(
                    children: [
                      // Method icon
                      Container(
                        width: 36,
                        height: 36,
                        decoration: BoxDecoration(
                          color: m.color.withOpacity(0.1),
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(
                              color: m.color.withOpacity(0.2)),
                        ),
                        child: Icon(m.icon, color: m.color, size: 16),
                      ),
                      const SizedBox(width: 10),
                      // Info
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Text(
                                  m.label,
                                  style: const TextStyle(
                                    color: Colors.white,
                                    fontSize: 12,
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                                const SizedBox(width: 6),
                                Text(
                                  '· Booking #${p['booking_id']}',
                                  style: TextStyle(
                                    color: Colors.white.withOpacity(0.3),
                                    fontSize: 10,
                                  ),
                                ),
                              ],
                            ),
                            Text(
                              _timeAgo(p['paid_at']?.toString()),
                              style: TextStyle(
                                color: Colors.white.withOpacity(0.25),
                                fontSize: 10,
                              ),
                            ),
                          ],
                        ),
                      ),
                      // Amount + status
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.end,
                        children: [
                          Text(
                            '\$${amount.toStringAsFixed(2)}',
                            style: TextStyle(
                              color: isVerified ? _green : _yellow,
                              fontSize: 13,
                              fontWeight: FontWeight.w800,
                            ),
                          ),
                          Container(
                            padding: const EdgeInsets.symmetric(
                                horizontal: 6, vertical: 2),
                            decoration: BoxDecoration(
                              color: (isVerified ? _green : _yellow)
                                  .withOpacity(0.1),
                              borderRadius: BorderRadius.circular(5),
                            ),
                            child: Text(
                              isVerified ? 'PAID' : 'PENDING',
                              style: TextStyle(
                                color: isVerified ? _green : _yellow,
                                fontSize: 8,
                                fontWeight: FontWeight.w800,
                                letterSpacing: 0.5,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ],
                  ),
                ),
                if (!isLast)
                  Divider(
                    height: 1,
                    color: Colors.white.withOpacity(0.04),
                    indent: 62,
                    endIndent: 16,
                  ),
              ],
            );
          }),

          const SizedBox(height: 4),
        ],
      ),
    );
  }
}

class _MiniStat extends StatelessWidget {
  final String label;
  final String value;
  final Color color;
  final IconData icon;

  const _MiniStat({
    required this.label,
    required this.value,
    required this.color,
    required this.icon,
  });

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 9),
        decoration: BoxDecoration(
          color: color.withOpacity(0.07),
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: color.withOpacity(0.18)),
        ),
        child: Row(
          children: [
            Icon(icon, color: color, size: 14),
            const SizedBox(width: 7),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    value,
                    style: TextStyle(
                      color: color,
                      fontSize: 12,
                      fontWeight: FontWeight.w800,
                    ),
                    overflow: TextOverflow.ellipsis,
                  ),
                  Text(
                    label,
                    style: TextStyle(
                      color: Colors.white.withOpacity(0.3),
                      fontSize: 9,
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

class _MethodStyle {
  final IconData icon;
  final Color color;
  final String label;
  const _MethodStyle(
      {required this.icon, required this.color, required this.label});
}

// ═════════════════════════════════════════════════════════════════════════════
// GREETING ROW
// ═════════════════════════════════════════════════════════════════════════════

class _GreetingRow extends StatelessWidget {
  String _greeting() {
    final h = DateTime.now().hour;
    if (h < 12) return 'Good morning ☀️';
    if (h < 17) return 'Good afternoon ⚽';
    return 'Good evening 🌙';
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          _greeting(),
          style: TextStyle(
            color: Colors.white.withOpacity(0.4),
            fontSize: 12,
            letterSpacing: 0.2,
          ),
        ),
        const SizedBox(height: 2),
        const Text(
          'Find your stadium',
          style: TextStyle(
            color: Colors.white,
            fontSize: 22,
            fontWeight: FontWeight.w800,
            letterSpacing: -0.7,
          ),
        ),
      ],
    );
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// SEARCH BAR
// ═════════════════════════════════════════════════════════════════════════════

class _SearchBar extends StatelessWidget {
  final TextEditingController controller;
  final void Function(String) onChanged;

  const _SearchBar({required this.controller, required this.onChanged});

  @override
  Widget build(BuildContext context) {
    return Container(
      height: 50,
      decoration: BoxDecoration(
        color: _surface,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: Colors.white.withOpacity(0.07)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.2),
            blurRadius: 12,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: Row(
        children: [
          const SizedBox(width: 14),
          Icon(Icons.search_rounded,
              color: Colors.white.withOpacity(0.35), size: 20),
          const SizedBox(width: 10),
          Expanded(
            child: TextField(
              controller: controller,
              onChanged: onChanged,
              style: const TextStyle(
                  color: Colors.white, fontSize: 14, letterSpacing: -0.2),
              decoration: InputDecoration(
                hintText: 'Search by name or city...',
                hintStyle: TextStyle(
                    color: Colors.white.withOpacity(0.22), fontSize: 13),
                border: InputBorder.none,
                isDense: true,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// FEATURED BANNER
// ═════════════════════════════════════════════════════════════════════════════


// ═════════════════════════════════════════════════════════════════════════════
// QUICK ACTIONS  — navigation callbacks injected
// ═════════════════════════════════════════════════════════════════════════════

class _QuickActionsRow extends StatelessWidget {
  final VoidCallback onBookNow;
  final VoidCallback onMyBookings;
  final VoidCallback onPayments;
  final VoidCallback onNearby;

  const _QuickActionsRow({
    required this.onBookNow,
    required this.onMyBookings,
    required this.onPayments,
    required this.onNearby,
  });

  @override
  Widget build(BuildContext context) {
    final actions = [
      _QA(
          label: 'Book Now',
          icon: Icons.flash_on_rounded,
          color: _orange,
          onTap: onBookNow),
      _QA(
          label: 'My Bookings',
          icon: Icons.event_note_rounded,
          color: _green,
          onTap: onMyBookings),
      _QA(
          label: 'Nearby',
          icon: Icons.near_me_rounded,
          color: _cyan,
          onTap: onNearby),
      _QA(
          label: 'Payments',
          icon: Icons.account_balance_wallet_rounded,
          color: _yellow,
          onTap: onPayments),
    ];

    return Row(
      children: actions.asMap().entries.map((e) {
        final a = e.value;
        final isLast = e.key == actions.length - 1;
        return Expanded(
          child: GestureDetector(
            onTap: () {
              HapticFeedback.selectionClick();
              a.onTap();
            },
            child: Container(
              margin: EdgeInsets.only(right: isLast ? 0 : 10),
              padding: const EdgeInsets.symmetric(vertical: 14),
              decoration: BoxDecoration(
                color: a.color.withOpacity(0.08),
                borderRadius: BorderRadius.circular(16),
                border: Border.all(color: a.color.withOpacity(0.2)),
              ),
              child: Column(
                children: [
                  Container(
                    width: 34,
                    height: 34,
                    decoration: BoxDecoration(
                      color: a.color.withOpacity(0.15),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Icon(a.icon, color: a.color, size: 18),
                  ),
                  const SizedBox(height: 7),
                  Text(
                    a.label,
                    style: TextStyle(
                      color: Colors.white.withOpacity(0.75),
                      fontSize: 9.5,
                      fontWeight: FontWeight.w600,
                    ),
                    textAlign: TextAlign.center,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                  ),
                ],
              ),
            ),
          ),
        );
      }).toList(),
    );
  }
}

class _QA {
  final String label;
  final IconData icon;
  final Color color;
  final VoidCallback onTap;
  const _QA(
      {required this.label,
      required this.icon,
      required this.color,
      required this.onTap});
}

// ═════════════════════════════════════════════════════════════════════════════
// SECTION HEADER
// ═════════════════════════════════════════════════════════════════════════════

class _SectionHeader extends StatelessWidget {
  final String title;
  final int count;

  const _SectionHeader({required this.title, required this.count});

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Container(
          width: 3,
          height: 18,
          decoration: BoxDecoration(
              color: _green, borderRadius: BorderRadius.circular(2)),
        ),
        const SizedBox(width: 8),
        Text(
          title,
          style: const TextStyle(
            color: Colors.white,
            fontSize: 16,
            fontWeight: FontWeight.w800,
            letterSpacing: -0.4,
          ),
        ),
        const SizedBox(width: 8),
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
          decoration: BoxDecoration(
            color: _green.withOpacity(0.12),
            borderRadius: BorderRadius.circular(10),
            border: Border.all(color: _green.withOpacity(0.25)),
          ),
          child: Text('$count',
              style: const TextStyle(
                  color: _green, fontSize: 10, fontWeight: FontWeight.w800)),
        ),
        const Spacer(),
        Text('See all',
            style: TextStyle(
                color: _cyan.withOpacity(0.7),
                fontSize: 12,
                fontWeight: FontWeight.w600)),
      ],
    );
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// FILTER CHIPS
// ═════════════════════════════════════════════════════════════════════════════

class _FilterChipsRow extends StatelessWidget {
  final List<String> filters;
  final String active;
  final void Function(String) onSelect;

  const _FilterChipsRow(
      {required this.filters, required this.active, required this.onSelect});

  Color _chipColor(String f) {
    switch (f) {
      case 'Nearby':
        return _cyan;
      case 'Open Now':
        return _green;
      case 'Top Rated':
        return _yellow;
      default:
        return _purple;
    }
  }

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 36,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 16),
        separatorBuilder: (_, __) => const SizedBox(width: 8),
        itemCount: filters.length,
        itemBuilder: (_, i) {
          final f = filters[i];
          final sel = f == active;
          final c = _chipColor(f);
          return GestureDetector(
            onTap: () => onSelect(f),
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 180),
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 7),
              decoration: BoxDecoration(
                color: sel ? c.withOpacity(0.15) : _surface,
                borderRadius: BorderRadius.circular(20),
                border: Border.all(
                  color: sel
                      ? c.withOpacity(0.5)
                      : Colors.white.withOpacity(0.06),
                ),
              ),
              child: Text(
                f,
                style: TextStyle(
                  color: sel ? c : Colors.white.withOpacity(0.38),
                  fontSize: 12,
                  fontWeight: sel ? FontWeight.w700 : FontWeight.w400,
                ),
              ),
            ),
          );
        },
      ),
    );
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// STADIUM CARD
// ═════════════════════════════════════════════════════════════════════════════
class _StadiumCard extends StatefulWidget {
  final Map data;
  final VoidCallback onTap;

  const _StadiumCard({required this.data, required this.onTap});

  @override
  State<_StadiumCard> createState() => _StadiumCardState();
}

class _StadiumCardState extends State<_StadiumCard> {
  final StorageService storage = Get.find<StorageService>();

  bool _pressed = false;

  bool get _isActive => widget.data['is_active'] == true;

  double get _rating =>
      double.tryParse(widget.data['rating']?.toString() ?? '0') ?? 0;

  double get _price =>
      double.tryParse(widget.data['price_per_hour']?.toString() ?? '0') ?? 0;

  String? get _imageUrl {
    final imgs = widget.data['images'];
    if (imgs is List && imgs.isNotEmpty) {
      return storage.serverPath + imgs[0].toString();
    }
    return null;
  }

  List get _availability {
    final av = widget.data['availability'];
    return av is List ? av : [];
  }

  List get _discounts {
    final d = widget.data['discounts'];
    return d is List ? d : [];
  }

  String _todayLabel() {
    final days = [
      'Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'
    ];

    final today = days[DateTime.now().weekday - 1];

    final slot = _availability.firstWhere(
      (a) => (a['day'] ?? '').toString().toLowerCase() == today.toLowerCase(),
      orElse: () => null,
    );

    if (slot == null) return 'Closed today';

    String open = (slot['openTime'] ?? slot['open'] ?? '').toString();
    String close = (slot['closeTime'] ?? slot['close'] ?? '').toString();

    if (open.length > 5) open = open.substring(0, 5);
    if (close.length > 5) close = close.substring(0, 5);

    return 'Today $open – $close';
  }

  Widget _discountSection() {
    if (_discounts.isEmpty) return const SizedBox();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const SizedBox(height: 10),

        const Text(
          "Available Discounts",
          style: TextStyle(
            color: Colors.white,
            fontSize: 12,
            fontWeight: FontWeight.w800,
          ),
        ),

        const SizedBox(height: 8),

        ..._discounts.map((d) {
          final name = d['name'] ?? 'Discount';
          final percent = d['discountPercent'] ?? 0;
          final start = d['startTime'] ?? '';
          final end = d['endTime'] ?? '';
          final day = d['day_of_week'] ?? 'All days';

          return Container(
            margin: const EdgeInsets.only(bottom: 8),
            padding: const EdgeInsets.all(10),
            decoration: BoxDecoration(
              color: _green.withOpacity(0.06),
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: _green.withOpacity(0.15)),
            ),
            child: Row(
              children: [
                Container(
                  padding: const EdgeInsets.all(6),
                  decoration: BoxDecoration(
                    color: _green.withOpacity(0.15),
                    borderRadius: BorderRadius.circular(8),
                  ),
                  child: Text(
                    "-$percent%",
                    style: const TextStyle(
                      color: _green,
                      fontSize: 12,
                      fontWeight: FontWeight.w900,
                    ),
                  ),
                ),

                const SizedBox(width: 10),

                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        name,
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        "$day • $start - $end",
                        style: TextStyle(
                          color: Colors.white.withOpacity(0.4),
                          fontSize: 10,
                        ),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          );
        }).toList(),
      ],
    );
  }

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTapDown: (_) => setState(() => _pressed = true),
      onTapUp: (_) {
        setState(() => _pressed = false);
        widget.onTap();
      },
      onTapCancel: () => setState(() => _pressed = false),
      child: AnimatedScale(
        scale: _pressed ? 0.97 : 1.0,
        duration: const Duration(milliseconds: 110),
        child: Container(
          margin: const EdgeInsets.only(bottom: 16),
          decoration: BoxDecoration(
            color: _card,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(
              color: _isActive
                  ? _green.withOpacity(0.14)
                  : Colors.white.withOpacity(0.05),
            ),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withOpacity(0.28),
                blurRadius: 14,
                offset: const Offset(0, 5),
              )
            ],
          ),
          child: Column(
            children: [
              _CardImage(imageUrl: _imageUrl, isActive: _isActive),

              Padding(
                padding: const EdgeInsets.fromLTRB(14, 12, 14, 14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                widget.data['name'] ?? 'Stadium',
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontSize: 15,
                                  fontWeight: FontWeight.w800,
                                ),
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                              ),
                              const SizedBox(height: 4),
                              Row(
                                children: [
                                  Icon(Icons.place_rounded,
                                      color: _cyan.withOpacity(0.7), size: 12),
                                  const SizedBox(width: 3),
                                  Text(
                                    widget.data['location'] ?? '—',
                                    style: TextStyle(
                                      color: Colors.white.withOpacity(0.4),
                                      fontSize: 11,
                                    ),
                                  ),
                                ],
                              ),
                            ],
                          ),
                        ),

                        Column(
                          crossAxisAlignment: CrossAxisAlignment.end,
                          children: [
                            Text(
                              '\$${_price.toStringAsFixed(0)}',
                              style: const TextStyle(
                                color: _yellow,
                                fontSize: 18,
                                fontWeight: FontWeight.w900,
                              ),
                            ),
                            Text(
                              '/ hour',
                              style: TextStyle(
                                color: Colors.white.withOpacity(0.3),
                                fontSize: 9,
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),

                    const SizedBox(height: 12),

                    Row(
                      children: [
                        _StarRating(rating: _rating),

                        const SizedBox(width: 10),

                        Expanded(
                          child: Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 8,
                              vertical: 4,
                            ),
                            decoration: BoxDecoration(
                              color: _isActive
                                  ? _green.withOpacity(0.08)
                                  : _red.withOpacity(0.08),
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: Text(
                              _todayLabel(),
                              style: TextStyle(
                                color: _isActive ? _green : _red,
                                fontSize: 9.5,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ),
                        ),

                        const SizedBox(width: 8),

                        GestureDetector(
                          onTap: widget.onTap,
                          child: Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 14,
                              vertical: 8,
                            ),
                            decoration: BoxDecoration(
                              gradient: const LinearGradient(
                                colors: [_green, Color(0xFF00C853)],
                              ),
                              borderRadius: BorderRadius.circular(10),
                            ),
                            child: const Text(
                              'Book',
                              style: TextStyle(
                                color: Colors.black,
                                fontSize: 11,
                                fontWeight: FontWeight.w900,
                              ),
                            ),
                          ),
                        ),
                      ],
                    ),

                    // 🔥 DISCOUNTS SECTION
                    _discountSection(),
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

class _CardImage extends StatelessWidget {
  final String? imageUrl;
  final bool isActive;

  const _CardImage({required this.imageUrl, required this.isActive});

  @override
  Widget build(BuildContext context) {
    return ClipRRect(
      borderRadius: const BorderRadius.vertical(top: Radius.circular(20)),
      child: Stack(
        children: [
          SizedBox(
            height: 150,
            width: double.infinity,
            child: imageUrl != null
                ? Image.network(
                    imageUrl!,
                    fit: BoxFit.cover,
                    errorBuilder: (_, __, ___) => _ImgPlaceholder(),
                    loadingBuilder: (_, child, p) =>
                        p == null ? child : _ImgPlaceholder(),
                  )
                : _ImgPlaceholder(),
          ),
          Positioned.fill(
            child: DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [Colors.transparent, _card.withOpacity(0.8)],
                  stops: const [0.5, 1.0],
                ),
              ),
            ),
          ),
          Positioned(
            top: 10,
            right: 10,
            child: Container(
              padding:
                  const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
              decoration: BoxDecoration(
                color: isActive
                    ? _green.withOpacity(0.15)
                    : _red.withOpacity(0.15),
                borderRadius: BorderRadius.circular(20),
                border: Border.all(
                    color: isActive
                        ? _green.withOpacity(0.5)
                        : _red.withOpacity(0.5)),
                boxShadow: [
                  BoxShadow(
                      color: (isActive ? _green : _red).withOpacity(0.2),
                      blurRadius: 8)
                ],
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Container(
                      width: 5,
                      height: 5,
                      decoration: BoxDecoration(
                          color: isActive ? _green : _red,
                          shape: BoxShape.circle)),
                  const SizedBox(width: 4),
                  Text(isActive ? 'Open' : 'Closed',
                      style: TextStyle(
                          color: isActive ? _green : _red,
                          fontSize: 10,
                          fontWeight: FontWeight.w700)),
                ],
              ),
            ),
          ),
          Positioned(
            top: 10,
            left: 10,
            child: Container(
              width: 32,
              height: 32,
              decoration: BoxDecoration(
                  color: Colors.black.withOpacity(0.45),
                  borderRadius: BorderRadius.circular(9)),
              child: Icon(Icons.favorite_border_rounded,
                  color: Colors.white.withOpacity(0.6), size: 16),
            ),
          ),
        ],
      ),
    );
  }
}

class _ImgPlaceholder extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Container(
      height: 150,
      color: _surface,
      child: Center(
        child: Icon(Icons.stadium_rounded,
            color: Colors.white.withOpacity(0.08), size: 44),
      ),
    );
  }
}

class _StarRating extends StatelessWidget {
  final double rating;
  const _StarRating({required this.rating});

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        const Icon(Icons.star_rounded, color: _yellow, size: 14),
        const SizedBox(width: 3),
        Text(rating.toStringAsFixed(1),
            style: const TextStyle(
                color: _yellow, fontSize: 11, fontWeight: FontWeight.w700)),
      ],
    );
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// SKELETON
// ═════════════════════════════════════════════════════════════════════════════

class _StadiumSkeleton extends StatefulWidget {
  const _StadiumSkeleton();

  @override
  State<_StadiumSkeleton> createState() => _StadiumSkeletonState();
}

class _StadiumSkeletonState extends State<_StadiumSkeleton>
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
          padding: const EdgeInsets.symmetric(horizontal: 16),
          child: Column(
            children: List.generate(
              3,
              (_) => Container(
                margin: const EdgeInsets.only(bottom: 16),
                decoration: BoxDecoration(
                    color: _card, borderRadius: BorderRadius.circular(20)),
                child: Column(
                  children: [
                    box(double.infinity, 150, r: 20),
                    Padding(
                      padding: const EdgeInsets.all(14),
                      child: Column(children: [
                        Row(children: [
                          Expanded(child: box(null, 13, r: 6)),
                          const SizedBox(width: 40),
                          box(50, 20, r: 6),
                        ]),
                        const SizedBox(height: 8),
                        box(double.infinity, 9, r: 5),
                      ]),
                    ),
                  ],
                ),
              ),
            ),
          ),
        );
      },
    );
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// EMPTY STATE
// ═════════════════════════════════════════════════════════════════════════════

class _EmptyState extends StatelessWidget {
  final bool isSearch;
  final VoidCallback onReset;

  const _EmptyState({required this.isSearch, required this.onReset});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(top: 60),
      child: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 70,
              height: 70,
              decoration: BoxDecoration(
                color: _green.withOpacity(0.07),
                shape: BoxShape.circle,
                border: Border.all(color: _green.withOpacity(0.18)),
              ),
              child: Icon(
                isSearch
                    ? Icons.search_off_rounded
                    : Icons.stadium_rounded,
                color: _green.withOpacity(0.5),
                size: 32,
              ),
            ),
            const SizedBox(height: 16),
            Text(
              isSearch ? 'No results found' : 'No stadiums yet',
              style: const TextStyle(
                  color: Colors.white,
                  fontSize: 15,
                  fontWeight: FontWeight.w700),
            ),
            const SizedBox(height: 6),
            Text(
              isSearch
                  ? 'Try a different name or city'
                  : 'Check back soon for new listings',
              style:
                  TextStyle(color: Colors.white.withOpacity(0.32), fontSize: 12),
            ),
            if (isSearch) ...[
              const SizedBox(height: 18),
              GestureDetector(
                onTap: onReset,
                child: Container(
                  padding: const EdgeInsets.symmetric(
                      horizontal: 20, vertical: 10),
                  decoration: BoxDecoration(
                    color: _green.withOpacity(0.1),
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: _green.withOpacity(0.3)),
                  ),
                  child: const Text('Clear search',
                      style: TextStyle(
                          color: _green,
                          fontWeight: FontWeight.w700,
                          fontSize: 13)),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}