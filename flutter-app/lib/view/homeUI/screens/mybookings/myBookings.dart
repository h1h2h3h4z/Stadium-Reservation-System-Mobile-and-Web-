import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:get/get.dart';
import 'package:stadiumreservationsystem/controllers/StorageService.dart';
import 'package:stadiumreservationsystem/controllers/authControllers.dart';
import 'package:stadiumreservationsystem/controllers/reserveStadiumController.dart';

// ─────────────────────────────────────────────────────────────────────────────
// PALETTE
// ─────────────────────────────────────────────────────────────────────────────
const _bg = Color(0xFF0D1117);
const _card = Color(0xFF141824);
const _surface = Color(0xFF1E2535);
const _green = Color(0xFF00E676);
const _blue = Color(0xFF60A5FA);
const _yellow = Color(0xFFFBBF24);
const _red = Color(0xFFEF4444);
const _purple = Color(0xFFA78BFA);

// ─────────────────────────────────────────────────────────────────────────────
// MAIN PAGE
// ─────────────────────────────────────────────────────────────────────────────

class StadiumBookingPage extends StatefulWidget {
  final bool embedded;
  const StadiumBookingPage({super.key, this.embedded = false});

  @override
  State<StadiumBookingPage> createState() => _StadiumBookingPageState();
}

class _StadiumBookingPageState extends State<StadiumBookingPage>
    with TickerProviderStateMixin {
  final _reserveCtrl = Get.find<reserveStadiumcontroller>();
  final _auth = Get.find<Authcontroller>();
  final _storage = Get.find<StorageService>();

  List _bookings = [];
  bool _isLoading = true;
  String _statusFilter = 'all';

  // Main tab: 0 = Upcoming/Active, 1 = Past
  late TabController _tabCtrl;
  late AnimationController _fadeCtrl;
  late Animation<double> _fadeAnim;

  final _statusFilters = const [
    {'key': 'all', 'label': 'All'},
    {'key': 'verified', 'label': 'Confirmed'},
    {'key': 'pending', 'label': 'Pending'},
    {'key': 'cancelled', 'label': 'Cancelled'},
  ];

  @override
  void initState() {
    super.initState();
    _tabCtrl = TabController(length: 2, vsync: this);
    _fadeCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 450),
    );
    _fadeAnim = CurvedAnimation(parent: _fadeCtrl, curve: Curves.easeOut);
    _load();
  }

  @override
  void dispose() {
    _tabCtrl.dispose();
    _fadeCtrl.dispose();
    super.dispose();
  }

  // ── Data ─────────────────────────────────────────────────────────────────

  Future<void> _load() async {
    setState(() => _isLoading = true);
    final user = _auth.getData(_storage.getToken());
    if (user != null) {
      final data = await _reserveCtrl.getMybookings(user['userid']);
      setState(() {
        _bookings = data;
        _isLoading = false;
      });
      _fadeCtrl.forward(from: 0);
    } else {
      setState(() => _isLoading = false);
    }
  }

  // ── Derived lists ─────────────────────────────────────────────────────────

  /// "Upcoming" = booking date is today or in the future
  List get _upcoming => _bookings.where((b) {
    final d = _parseDate(b['booking_date']?.toString());
    if (d == null) return true;
    final today = DateTime.now();
    return !d.isBefore(DateTime(today.year, today.month, today.day));
  }).toList();

  /// "Past" = booking date is strictly before today
  List get _past => _bookings.where((b) {
    final d = _parseDate(b['booking_date']?.toString());
    if (d == null) return false;
    final today = DateTime.now();
    return d.isBefore(DateTime(today.year, today.month, today.day));
  }).toList();

  List get _filteredUpcoming {
    final src = _upcoming;
    if (_statusFilter == 'all') return src;
    return src.where((b) => b['status'] == _statusFilter).toList();
  }

  DateTime? _parseDate(String? raw) {
    if (raw == null) return null;
    try {
      return DateTime.parse(raw).toLocal();
    } catch (_) {
      return null;
    }
  }

  // ── Stats ─────────────────────────────────────────────────────────────────

  int _countOf(String status) => status == 'all'
      ? _bookings.length
      : _bookings.where((b) => b['status'] == status).length;

  double get _totalSpent => _bookings
      .where((b) => b['status'] == 'verified')
      .fold(
        0.0,
        (s, b) =>
            s + (double.tryParse(b['total_price']?.toString() ?? '') ?? 0),
      );

  // ── Formatters ────────────────────────────────────────────────────────────

  String _formatDate(String? raw) {
    if (raw == null) return '—';
    try {
      final d = DateTime.parse(raw).toLocal();
      const m = [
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
      return '${m[d.month - 1]} ${d.day}, ${d.year}';
    } catch (_) {
      return raw.length >= 10 ? raw.substring(0, 10) : raw;
    }
  }

  String _formatTime(String? t) {
    if (t == null) return '—';
    final p = t.split(':');
    if (p.length < 2) return t;
    final h = int.tryParse(p[0]) ?? 0;
    final m = p[1].padLeft(2, '0');
    final pd = h >= 12 ? 'PM' : 'AM';
    final h12 = h == 0 ? 12 : (h > 12 ? h - 12 : h);
    return '$h12:$m $pd';
  }

  String _duration(String? s, String? e) {
    if (s == null || e == null) return '—';
    try {
      final sp = s.split(':');
      final ep = e.split(':');
      final sm = int.parse(sp[0]) * 60 + int.parse(sp[1]);
      final em = int.parse(ep[0]) * 60 + int.parse(ep[1]);
      final d = em - sm;
      if (d <= 0) return '—';
      final h = d ~/ 60, min = d % 60;
      return h > 0 ? (min > 0 ? '${h}h ${min}m' : '${h}h') : '${min}m';
    } catch (_) {
      return '—';
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // BUILD
  // ─────────────────────────────────────────────────────────────────────────

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: _bg,
      body: Column(
        children: [
          if (!widget.embedded) _Header(onRefresh: _load),
          if (!_isLoading && _bookings.isNotEmpty) _buildStats(),
          _TabBar(controller: _tabCtrl),
          Expanded(
            child: TabBarView(
              controller: _tabCtrl,
              children: [
                // ── TAB 0: Upcoming ────────────────────────────────
                Column(
                  children: [
                    _FilterBar(
                      filters: _statusFilters,
                      active: _statusFilter,
                      countOf: _countOf,
                      onSelect: (k) => setState(() => _statusFilter = k),
                    ),
                    Expanded(
                      child: _isLoading
                          ? const _LoadingState()
                          : _BookingList(
                              fadeAnim: _fadeAnim,
                              bookings: _filteredUpcoming,
                              emptyFilter: _statusFilter,
                              isPast: false,
                              formatDate: _formatDate,
                              formatTime: _formatTime,
                              duration: _duration,
                              onRate: (_) {},
                            ),
                    ),
                  ],
                ),
                // ── TAB 1: Past ────────────────────────────────────
                _isLoading
                    ? const _LoadingState()
                    : _BookingList(
                        fadeAnim: _fadeAnim,
                        bookings: _past,
                        emptyFilter: 'past',
                        isPast: true,
                        formatDate: _formatDate,
                        formatTime: _formatTime,
                        duration: _duration,
                        onRate: (b) => _showRatingSheet(b),
                      ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  // ── Stats ─────────────────────────────────────────────────────────────────

  Widget _buildStats() {
    return Container(
      margin: const EdgeInsets.fromLTRB(16, 10, 16, 0),
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: [_green.withOpacity(0.07), _blue.withOpacity(0.04)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: _green.withOpacity(0.14)),
      ),
      child: Row(
        children: [
          _StatBox(
            value: '${_bookings.length}',
            label: 'Total',
            icon: Icons.calendar_month_rounded,
            color: _blue,
          ),
          _StatDivider(),
          _StatBox(
            value: '${_countOf("verified")}',
            label: 'Confirmed',
            icon: Icons.check_circle_rounded,
            color: _green,
          ),
          _StatDivider(),
          _StatBox(
            value: '${_countOf("pending")}',
            label: 'Pending',
            icon: Icons.schedule_rounded,
            color: _yellow,
          ),
          _StatDivider(),
          _StatBox(
            value: '\$${_totalSpent.toStringAsFixed(0)}',
            label: 'Spent',
            icon: Icons.attach_money_rounded,
            color: _purple,
          ),
        ],
      ),
    );
  }

  // ── Rating bottom sheet ───────────────────────────────────────────────────

  void _showRatingSheet(Map booking) {
    reserveStadiumcontroller reserveController =
        Get.find<reserveStadiumcontroller>();

    HapticFeedback.mediumImpact();

    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: Colors.transparent,
      builder: (_) => _RatingSheet(
        booking: booking,
        formatDate: _formatDate,
        onSubmit: (rating, comment) async {
          Navigator.pop(context);

          try {
            await reserveController.submitReview(
              booking['id'],
              booking['stadium_id'],
              rating,
              comment,
            );

            setState(() {
              booking['rated'] = true;
            });

            Get.snackbar(
              'Review Submitted',
              'Thanks for your feedback! ⭐',
              backgroundColor: _green.withOpacity(0.15),
              colorText: _green,
              borderRadius: 12,
              margin: const EdgeInsets.all(16),
              snackPosition: SnackPosition.BOTTOM,
              icon: const Icon(Icons.star_rounded, color: _green),
            );
          } catch (e) {
            Get.snackbar(
              'Error',
              'Failed to submit review: ${e.toString()}',
              backgroundColor: _red.withOpacity(0.15),
              colorText: _red,
              borderRadius: 12,
              margin: const EdgeInsets.all(16),
              snackPosition: SnackPosition.BOTTOM,
              icon: const Icon(Icons.error_outline_rounded, color: _red),
            );
          }
        },
      ),
    );
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// TAB BAR
// ═════════════════════════════════════════════════════════════════════════════

class _TabBar extends StatelessWidget {
  final TabController controller;
  const _TabBar({required this.controller});

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.fromLTRB(16, 12, 16, 0),
      height: 44,
      decoration: BoxDecoration(
        color: _card,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: Colors.white.withOpacity(0.07)),
      ),
      child: TabBar(
        controller: controller,
        indicator: BoxDecoration(
          color: _green,
          borderRadius: BorderRadius.circular(11),
          boxShadow: [
            BoxShadow(
              color: _green.withOpacity(0.3),
              blurRadius: 8,
              offset: const Offset(0, 2),
            ),
          ],
        ),
        indicatorSize: TabBarIndicatorSize.tab,
        dividerColor: Colors.transparent,
        padding: const EdgeInsets.all(4),
        labelStyle: const TextStyle(
          fontSize: 12,
          fontWeight: FontWeight.w800,
          letterSpacing: 0.3,
        ),
        unselectedLabelStyle: const TextStyle(
          fontSize: 12,
          fontWeight: FontWeight.w500,
        ),
        labelColor: _bg,
        unselectedLabelColor: Colors.white.withOpacity(0.4),
        tabs: const [
          Tab(
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(Icons.upcoming_rounded, size: 14),
                SizedBox(width: 6),
                Text('Upcoming'),
              ],
            ),
          ),
          Tab(
            child: Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(Icons.history_rounded, size: 14),
                SizedBox(width: 6),
                Text('Past'),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// FILTER BAR
// ═════════════════════════════════════════════════════════════════════════════

class _FilterBar extends StatelessWidget {
  final List<Map<String, String>> filters;
  final String active;
  final int Function(String) countOf;
  final void Function(String) onSelect;

  const _FilterBar({
    required this.filters,
    required this.active,
    required this.countOf,
    required this.onSelect,
  });

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 44,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
        separatorBuilder: (_, __) => const SizedBox(width: 8),
        itemCount: filters.length,
        itemBuilder: (_, i) {
          final f = filters[i];
          final key = f['key']!;
          final sel = active == key;
          final cnt = countOf(key);

          return GestureDetector(
            onTap: () {
              HapticFeedback.selectionClick();
              onSelect(key);
            },
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 180),
              padding: const EdgeInsets.symmetric(horizontal: 12),
              decoration: BoxDecoration(
                color: sel ? _green : _card,
                borderRadius: BorderRadius.circular(10),
                border: Border.all(
                  color: sel ? _green : Colors.white.withOpacity(0.07),
                ),
                boxShadow: sel
                    ? [
                        BoxShadow(
                          color: _green.withOpacity(0.25),
                          blurRadius: 8,
                        ),
                      ]
                    : [],
              ),
              child: Row(
                children: [
                  Text(
                    f['label']!,
                    style: TextStyle(
                      color: sel ? _bg : Colors.white.withOpacity(0.55),
                      fontSize: 12,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  const SizedBox(width: 5),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 5,
                      vertical: 1,
                    ),
                    decoration: BoxDecoration(
                      color: sel
                          ? _bg.withOpacity(0.2)
                          : Colors.white.withOpacity(0.07),
                      borderRadius: BorderRadius.circular(5),
                    ),
                    child: Text(
                      '$cnt',
                      style: TextStyle(
                        color: sel ? _bg : Colors.white.withOpacity(0.4),
                        fontSize: 9,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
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
// BOOKING LIST
// ═════════════════════════════════════════════════════════════════════════════

class _BookingList extends StatelessWidget {
  final Animation<double> fadeAnim;
  final List bookings;
  final String emptyFilter;
  final bool isPast;
  final String Function(String?) formatDate;
  final String Function(String?) formatTime;
  final String Function(String?, String?) duration;
  final void Function(Map) onRate;

  const _BookingList({
    required this.fadeAnim,
    required this.bookings,
    required this.emptyFilter,
    required this.isPast,
    required this.formatDate,
    required this.formatTime,
    required this.duration,
    required this.onRate,
  });

  @override
  Widget build(BuildContext context) {
    if (bookings.isEmpty) {
      return FadeTransition(
        opacity: fadeAnim,
        child: _EmptyState(filter: emptyFilter, isPast: isPast),
      );
    }

    return FadeTransition(
      opacity: fadeAnim,
      child: ListView.builder(
        padding: const EdgeInsets.fromLTRB(16, 10, 16, 32),
        itemCount: bookings.length,
        itemBuilder: (_, i) => _BookingCard(
          booking: bookings[i],
          isPast: isPast,
          formatDate: formatDate,
          formatTime: formatTime,
          duration: duration,
          onRate: onRate,
        ),
      ),
    );
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// BOOKING CARD
// ═════════════════════════════════════════════════════════════════════════════

class _BookingCard extends StatefulWidget {
  final Map booking;
  final bool isPast;
  final String Function(String?) formatDate;
  final String Function(String?) formatTime;
  final String Function(String?, String?) duration;
  final void Function(Map) onRate;

  const _BookingCard({
    required this.booking,
    required this.isPast,
    required this.formatDate,
    required this.formatTime,
    required this.duration,
    required this.onRate,
  });

  @override
  State<_BookingCard> createState() => _BookingCardState();
}

class _BookingCardState extends State<_BookingCard>
    with SingleTickerProviderStateMixin {
  bool _expanded = false;
  late AnimationController _ctrl;
  late Animation<double> _expandAnim;

  @override
  void initState() {
    super.initState();
    _ctrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 260),
    );
    _expandAnim = CurvedAnimation(parent: _ctrl, curve: Curves.easeInOut);
  }

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  void _toggle() {
    setState(() => _expanded = !_expanded);
    _expanded ? _ctrl.forward() : _ctrl.reverse();
  }

  static _StatusStyle _statusOf(String? s) {
    switch (s) {
      case 'verified':
        return _StatusStyle('CONFIRMED', _green, Icons.check_circle_rounded);
      case 'pending':
        return _StatusStyle('PENDING', _yellow, Icons.schedule_rounded);
      case 'cancelled':
        return _StatusStyle('CANCELLED', _red, Icons.cancel_rounded);
      default:
        return _StatusStyle(
          s?.toUpperCase() ?? 'UNKNOWN',
          Colors.white54,
          Icons.help_outline_rounded,
        );
    }
  }

  @override
  Widget build(BuildContext context) {
    final b = widget.booking;
    final status = _statusOf(b['status']?.toString());
    final id = b['id']?.toString() ?? '—';
    final date = widget.formatDate(b['booking_date']?.toString());
    final start = widget.formatTime(b['start_time']?.toString());
    final end = widget.formatTime(b['end_time']?.toString());
    final dur = widget.duration(
      b['start_time']?.toString(),
      b['end_time']?.toString(),
    );
    final price = double.tryParse(b['total_price']?.toString() ?? '') ?? 0;
    final hasRated = b['rated'] == true; // flag from your backend if available

    return Container(
      margin: const EdgeInsets.only(bottom: 14),
      decoration: BoxDecoration(
        color: widget.isPast ? _card.withOpacity(0.7) : _card,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(
          color: widget.isPast
              ? Colors.white.withOpacity(0.04)
              : Colors.white.withOpacity(0.06),
        ),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.28),
            blurRadius: 12,
            offset: const Offset(0, 4),
          ),
        ],
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(18),
        child: Column(
          children: [
            // ── Status accent line ──────────────────────────────────
            Container(
              height: 3,
              color: widget.isPast
                  ? Colors.white.withOpacity(0.1)
                  : status.color.withOpacity(0.6),
            ),

            Padding(
              padding: const EdgeInsets.fromLTRB(14, 12, 14, 12),
              child: Column(
                children: [
                  // ── Header row ──────────────────────────────────
                  Row(
                    children: [
                      // Icon
                      Container(
                        width: 44,
                        height: 44,
                        decoration: BoxDecoration(
                          color: (widget.isPast ? Colors.white : status.color)
                              .withOpacity(0.08),
                          borderRadius: BorderRadius.circular(12),
                          border: Border.all(
                            color: (widget.isPast ? Colors.white : status.color)
                                .withOpacity(0.18),
                          ),
                        ),
                        child: Icon(
                          widget.isPast
                              ? Icons.history_rounded
                              : Icons.stadium_rounded,
                          color: widget.isPast
                              ? Colors.white.withOpacity(0.35)
                              : status.color,
                          size: 20,
                        ),
                      ),
                      const SizedBox(width: 10),

                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Row(
                              children: [
                                Text(
                                  'Booking #$id',
                                  style: TextStyle(
                                    color: widget.isPast
                                        ? Colors.white.withOpacity(0.6)
                                        : Colors.white,
                                    fontSize: 14,
                                    fontWeight: FontWeight.w800,
                                  ),
                                ),
                                const Spacer(),
                                _StatusChip(
                                  status: status,
                                  dimmed: widget.isPast,
                                ),
                              ],
                            ),
                            const SizedBox(height: 3),
                            Row(
                              children: [
                                Icon(
                                  Icons.calendar_today_rounded,
                                  color: Colors.white.withOpacity(0.25),
                                  size: 10,
                                ),
                                const SizedBox(width: 4),
                                Text(
                                  date,
                                  style: TextStyle(
                                    color: Colors.white.withOpacity(0.38),
                                    fontSize: 11,
                                  ),
                                ),
                                if (widget.isPast) ...[
                                  const SizedBox(width: 8),
                                  Container(
                                    padding: const EdgeInsets.symmetric(
                                      horizontal: 6,
                                      vertical: 1,
                                    ),
                                    decoration: BoxDecoration(
                                      color: Colors.white.withOpacity(0.05),
                                      borderRadius: BorderRadius.circular(5),
                                    ),
                                    child: Text(
                                      'PAST',
                                      style: TextStyle(
                                        color: Colors.white.withOpacity(0.25),
                                        fontSize: 8,
                                        fontWeight: FontWeight.w800,
                                        letterSpacing: 0.8,
                                      ),
                                    ),
                                  ),
                                ],
                              ],
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),

                  const SizedBox(height: 12),

                  // ── Time + Price ─────────────────────────────────
                  Row(
                    children: [
                      Expanded(
                        child: _TimeBox(
                          label: 'START',
                          time: start,
                          color: _green,
                          dimmed: widget.isPast,
                        ),
                      ),
                      Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 6),
                        child: Column(
                          children: [
                            Icon(
                              Icons.arrow_forward_rounded,
                              color: Colors.white.withOpacity(0.15),
                              size: 12,
                            ),
                            const SizedBox(height: 2),
                            Text(
                              dur,
                              style: TextStyle(
                                color: Colors.white.withOpacity(0.25),
                                fontSize: 9,
                              ),
                            ),
                          ],
                        ),
                      ),
                      Expanded(
                        child: _TimeBox(
                          label: 'END',
                          time: end,
                          color: _blue,
                          dimmed: widget.isPast,
                        ),
                      ),
                      const SizedBox(width: 8),
                      _PriceBox(price: price, dimmed: widget.isPast),
                    ],
                  ),

                  const SizedBox(height: 10),

                  // ── Bottom row: expand + rate ────────────────────
                  Row(
                    children: [
                      // Expand toggle
                      GestureDetector(
                        onTap: _toggle,
                        child: Row(
                          children: [
                            Text(
                              _expanded ? 'Less' : 'Details',
                              style: TextStyle(
                                color: Colors.white.withOpacity(0.3),
                                fontSize: 11,
                              ),
                            ),
                            const SizedBox(width: 3),
                            AnimatedRotation(
                              turns: _expanded ? 0.5 : 0,
                              duration: const Duration(milliseconds: 260),
                              child: Icon(
                                Icons.keyboard_arrow_down_rounded,
                                color: Colors.white.withOpacity(0.28),
                                size: 15,
                              ),
                            ),
                          ],
                        ),
                      ),

                      const Spacer(),

                      // Rate button — only on past bookings
                      if (widget.isPast)
                        hasRated
                            ? Row(
                                children: [
                                  const Icon(
                                    Icons.star_rounded,
                                    color: _yellow,
                                    size: 13,
                                  ),
                                  const SizedBox(width: 4),
                                  Text(
                                    'Rated',
                                    style: TextStyle(
                                      color: _yellow.withOpacity(0.7),
                                      fontSize: 11,
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                                ],
                              )
                            : GestureDetector(
                                onTap: () => widget.onRate(b),
                                child: Container(
                                  padding: const EdgeInsets.symmetric(
                                    horizontal: 14,
                                    vertical: 7,
                                  ),
                                  decoration: BoxDecoration(
                                    gradient: LinearGradient(
                                      colors: [
                                        _yellow.withOpacity(0.9),
                                        _orange,
                                      ],
                                    ),
                                    borderRadius: BorderRadius.circular(10),
                                    boxShadow: [
                                      BoxShadow(
                                        color: _yellow.withOpacity(0.3),
                                        blurRadius: 8,
                                        offset: const Offset(0, 3),
                                      ),
                                    ],
                                  ),
                                  child: Row(
                                    children: const [
                                      Icon(
                                        Icons.star_rounded,
                                        color: Colors.black,
                                        size: 13,
                                      ),
                                      SizedBox(width: 5),
                                      Text(
                                        'Rate',
                                        style: TextStyle(
                                          color: Colors.black,
                                          fontSize: 11,
                                          fontWeight: FontWeight.w900,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ),
                    ],
                  ),
                ],
              ),
            ),

            // ── Expandable details ──────────────────────────────────
            SizeTransition(
              sizeFactor: _expandAnim,
              child: Container(
                decoration: BoxDecoration(
                  border: Border(
                    top: BorderSide(color: Colors.white.withOpacity(0.05)),
                  ),
                  color: _bg.withOpacity(0.4),
                ),
                padding: const EdgeInsets.fromLTRB(14, 12, 14, 14),
                child: Column(
                  children: [
                    _DetailRow(
                      label: 'Stadium ID',
                      value: '#${b['stadium_id'] ?? '—'}',
                      icon: Icons.stadium_rounded,
                    ),
                    _DetailRow(
                      label: 'Booking Date',
                      value: date,
                      icon: Icons.event_rounded,
                    ),
                    _DetailRow(
                      label: 'Time Slot',
                      value: '$start → $end',
                      icon: Icons.schedule_rounded,
                    ),
                    _DetailRow(
                      label: 'Duration',
                      value: dur,
                      icon: Icons.timelapse_rounded,
                    ),
                    _DetailRow(
                      label: 'Total Paid',
                      value: '\$${price.toStringAsFixed(2)}',
                      icon: Icons.payments_rounded,
                      valueColor: _green,
                    ),
                    _DetailRow(
                      label: 'Status',
                      value: status.label,
                      icon: status.icon,
                      valueColor: status.color,
                    ),
                    if (b['status'] == 'pending') ...[
                      const SizedBox(height: 8),
                      _InfoBanner(
                        color: _yellow,
                        icon: Icons.info_outline_rounded,
                        text: 'Awaiting payment or admin approval.',
                      ),
                    ],
                    if (widget.isPast && b['status'] == 'verified') ...[
                      const SizedBox(height: 8),
                      _InfoBanner(
                        color: Colors.white.withOpacity(0.3),
                        icon: Icons.check_circle_outline_rounded,
                        text: 'This booking has been completed.',
                      ),
                    ],
                  ],
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// RATING BOTTOM SHEET
// ═════════════════════════════════════════════════════════════════════════════

class _RatingSheet extends StatefulWidget {
  final Map booking;
  final String Function(String?) formatDate;
  final void Function(int rating, String comment) onSubmit;

  const _RatingSheet({
    required this.booking,
    required this.formatDate,
    required this.onSubmit,
  });

  @override
  State<_RatingSheet> createState() => _RatingSheetState();
}

class _RatingSheetState extends State<_RatingSheet> {
  int _rating = 0;
  int _hovered = 0;
  final _commentCtrl = TextEditingController();
  bool _submitting = false;

  static const _labels = ['', 'Terrible', 'Bad', 'Okay', 'Good', 'Excellent'];
  static const _labelColors = [
    Colors.transparent,
    _red,
    _orange,
    _yellow,
    _blue,
    _green,
  ];

  @override
  void dispose() {
    _commentCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final b = widget.booking;
    final id = b['id']?.toString() ?? '—';
    final date = widget.formatDate(b['booking_date']?.toString());

    return Container(
      decoration: const BoxDecoration(
        color: _card,
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      padding: EdgeInsets.only(
        bottom: MediaQuery.of(context).viewInsets.bottom,
      ),
      child: SingleChildScrollView(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(20, 0, 20, 32),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              // Handle
              Center(
                child: Container(
                  margin: const EdgeInsets.only(top: 14, bottom: 20),
                  width: 36,
                  height: 4,
                  decoration: BoxDecoration(
                    color: Colors.white.withOpacity(0.15),
                    borderRadius: BorderRadius.circular(2),
                  ),
                ),
              ),

              // Title
              const Text(
                'Rate Your Experience',
                style: TextStyle(
                  color: Colors.white,
                  fontSize: 18,
                  fontWeight: FontWeight.w800,
                  letterSpacing: -0.5,
                ),
              ),
              const SizedBox(height: 4),
              Text(
                'Booking #$id  ·  $date',
                style: TextStyle(
                  color: Colors.white.withOpacity(0.35),
                  fontSize: 12,
                ),
              ),

              const SizedBox(height: 28),

              // Stars
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: List.generate(5, (i) {
                  final n = i + 1;
                  final filled = n <= (_hovered > 0 ? _hovered : _rating);
                  return GestureDetector(
                    onTap: () {
                      setState(() => _rating = n);
                      HapticFeedback.selectionClick();
                    },
                    onLongPressStart: (_) => setState(() => _hovered = n),
                    onLongPressEnd: (_) => setState(() => _hovered = 0),
                    child: AnimatedScale(
                      scale: filled ? 1.15 : 1.0,
                      duration: const Duration(milliseconds: 150),
                      child: Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 6),
                        child: Icon(
                          filled
                              ? Icons.star_rounded
                              : Icons.star_outline_rounded,
                          color: filled
                              ? _yellow
                              : Colors.white.withOpacity(0.2),
                          size: 42,
                        ),
                      ),
                    ),
                  );
                }),
              ),

              const SizedBox(height: 10),

              // Label
              AnimatedSwitcher(
                duration: const Duration(milliseconds: 180),
                child: _rating > 0
                    ? Text(
                        _labels[_rating],
                        key: ValueKey(_rating),
                        style: TextStyle(
                          color: _labelColors[_rating],
                          fontSize: 15,
                          fontWeight: FontWeight.w700,
                        ),
                      )
                    : Text(
                        'Tap a star to rate',
                        key: const ValueKey(0),
                        style: TextStyle(
                          color: Colors.white.withOpacity(0.25),
                          fontSize: 13,
                        ),
                      ),
              ),

              const SizedBox(height: 24),

              // Quick tags
              _QuickTags(
                onTagTap: (tag) {
                  final cur = _commentCtrl.text;
                  _commentCtrl.text = cur.isEmpty ? tag : '$cur, $tag';
                  _commentCtrl.selection = TextSelection.fromPosition(
                    TextPosition(offset: _commentCtrl.text.length),
                  );
                },
              ),

              const SizedBox(height: 14),

              // Comment field
              Container(
                decoration: BoxDecoration(
                  color: _surface,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: Colors.white.withOpacity(0.08)),
                ),
                child: TextField(
                  controller: _commentCtrl,
                  maxLines: 4,
                  style: const TextStyle(color: Colors.white, fontSize: 13),
                  decoration: InputDecoration(
                    hintText: 'Share more about your experience...',
                    hintStyle: TextStyle(
                      color: Colors.white.withOpacity(0.2),
                      fontSize: 13,
                    ),
                    border: InputBorder.none,
                    contentPadding: const EdgeInsets.all(14),
                  ),
                ),
              ),

              const SizedBox(height: 20),

              // Submit
              GestureDetector(
                onTap: _rating == 0 || _submitting
                    ? null
                    : () async {
                        setState(() => _submitting = true);
                        HapticFeedback.mediumImpact();
                        await Future.delayed(const Duration(milliseconds: 300));
                        widget.onSubmit(_rating, _commentCtrl.text.trim());
                      },
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 200),
                  width: double.infinity,
                  height: 52,
                  decoration: BoxDecoration(
                    gradient: _rating > 0
                        ? const LinearGradient(
                            colors: [_green, Color(0xFF00BFA5)],
                          )
                        : null,
                    color: _rating == 0 ? Colors.white.withOpacity(0.06) : null,
                    borderRadius: BorderRadius.circular(16),
                    boxShadow: _rating > 0
                        ? [
                            BoxShadow(
                              color: _green.withOpacity(0.35),
                              blurRadius: 14,
                              offset: const Offset(0, 5),
                            ),
                          ]
                        : [],
                  ),
                  child: Center(
                    child: _submitting
                        ? const SizedBox(
                            width: 20,
                            height: 20,
                            child: CircularProgressIndicator(
                              color: Colors.black,
                              strokeWidth: 2,
                            ),
                          )
                        : Text(
                            _rating == 0
                                ? 'Select a rating first'
                                : 'Submit Review',
                            style: TextStyle(
                              color: _rating > 0
                                  ? Colors.black
                                  : Colors.white.withOpacity(0.25),
                              fontSize: 14,
                              fontWeight: FontWeight.w800,
                              letterSpacing: -0.2,
                            ),
                          ),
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
// QUICK TAGS
// ═════════════════════════════════════════════════════════════════════════════

class _QuickTags extends StatefulWidget {
  final void Function(String) onTagTap;
  const _QuickTags({required this.onTagTap});

  @override
  State<_QuickTags> createState() => _QuickTagsState();
}

class _QuickTagsState extends State<_QuickTags> {
  final Set<String> _selected = {};

  static const _tags = [
    'Clean facilities',
    'Great pitch',
    'Good lighting',
    'Easy booking',
    'Fair price',
    'On time',
    'Friendly staff',
    'Would return',
  ];

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'Quick tags  (tap to add to comment)',
          style: TextStyle(
            color: Colors.white.withOpacity(0.3),
            fontSize: 11,
            fontWeight: FontWeight.w600,
          ),
        ),
        const SizedBox(height: 8),
        Wrap(
          spacing: 7,
          runSpacing: 7,
          children: _tags.map((tag) {
            final sel = _selected.contains(tag);
            return GestureDetector(
              onTap: () {
                setState(() {
                  if (sel) {
                    _selected.remove(tag);
                  } else {
                    _selected.add(tag);
                  }
                });
                widget.onTagTap(tag);
                HapticFeedback.selectionClick();
              },
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 160),
                padding: const EdgeInsets.symmetric(
                  horizontal: 11,
                  vertical: 6,
                ),
                decoration: BoxDecoration(
                  color: sel
                      ? _green.withOpacity(0.15)
                      : Colors.white.withOpacity(0.05),
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(
                    color: sel
                        ? _green.withOpacity(0.45)
                        : Colors.white.withOpacity(0.08),
                  ),
                ),
                child: Text(
                  tag,
                  style: TextStyle(
                    color: sel ? _green : Colors.white.withOpacity(0.45),
                    fontSize: 11,
                    fontWeight: sel ? FontWeight.w700 : FontWeight.w400,
                  ),
                ),
              ),
            );
          }).toList(),
        ),
      ],
    );
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// HELPERS
// ═════════════════════════════════════════════════════════════════════════════

const _orange = Color(0xFFFF9800);

class _StatusStyle {
  final String label;
  final Color color;
  final IconData icon;
  const _StatusStyle(this.label, this.color, this.icon);
}

class _StatusChip extends StatelessWidget {
  final _StatusStyle status;
  final bool dimmed;
  const _StatusChip({required this.status, this.dimmed = false});

  @override
  Widget build(BuildContext context) {
    final c = dimmed ? Colors.white.withOpacity(0.3) : status.color;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
      decoration: BoxDecoration(
        color: c.withOpacity(0.1),
        borderRadius: BorderRadius.circular(6),
        border: Border.all(color: c.withOpacity(0.3)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(status.icon, color: c, size: 9),
          const SizedBox(width: 3),
          Text(
            status.label,
            style: TextStyle(
              color: c,
              fontSize: 9,
              fontWeight: FontWeight.w800,
              letterSpacing: 0.6,
            ),
          ),
        ],
      ),
    );
  }
}

class _TimeBox extends StatelessWidget {
  final String label, time;
  final Color color;
  final bool dimmed;
  const _TimeBox({
    required this.label,
    required this.time,
    required this.color,
    this.dimmed = false,
  });

  @override
  Widget build(BuildContext context) {
    final c = dimmed ? color.withOpacity(0.4) : color;
    return Container(
      padding: const EdgeInsets.symmetric(vertical: 9, horizontal: 9),
      decoration: BoxDecoration(
        color: c.withOpacity(0.07),
        borderRadius: BorderRadius.circular(11),
        border: Border.all(color: c.withOpacity(0.15)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            label,
            style: TextStyle(
              color: c.withOpacity(0.55),
              fontSize: 9,
              fontWeight: FontWeight.w700,
              letterSpacing: 0.6,
            ),
          ),
          const SizedBox(height: 3),
          Text(
            time,
            style: TextStyle(
              color: c,
              fontSize: 12,
              fontWeight: FontWeight.w800,
            ),
          ),
        ],
      ),
    );
  }
}

class _PriceBox extends StatelessWidget {
  final double price;
  final bool dimmed;
  const _PriceBox({required this.price, this.dimmed = false});

  @override
  Widget build(BuildContext context) {
    final c = dimmed ? Colors.white.withOpacity(0.3) : _green;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 11, vertical: 9),
      decoration: BoxDecoration(
        color: _surface,
        borderRadius: BorderRadius.circular(11),
        border: Border.all(color: Colors.white.withOpacity(0.06)),
      ),
      child: Column(
        children: [
          Text(
            '\$${price.toStringAsFixed(2)}',
            style: TextStyle(
              color: c,
              fontSize: 14,
              fontWeight: FontWeight.w900,
            ),
          ),
          Text(
            'TOTAL',
            style: TextStyle(
              color: Colors.white.withOpacity(0.25),
              fontSize: 8,
              letterSpacing: 0.5,
            ),
          ),
        ],
      ),
    );
  }
}

class _DetailRow extends StatelessWidget {
  final String label, value;
  final IconData icon;
  final Color? valueColor;
  const _DetailRow({
    required this.label,
    required this.value,
    required this.icon,
    this.valueColor,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        children: [
          Icon(icon, color: Colors.white.withOpacity(0.18), size: 12),
          const SizedBox(width: 7),
          Text(
            label,
            style: TextStyle(
              color: Colors.white.withOpacity(0.38),
              fontSize: 12,
            ),
          ),
          const Spacer(),
          Text(
            value,
            style: TextStyle(
              color: valueColor ?? Colors.white.withOpacity(0.75),
              fontSize: 12,
              fontWeight: FontWeight.w600,
            ),
          ),
        ],
      ),
    );
  }
}

class _InfoBanner extends StatelessWidget {
  final Color color;
  final IconData icon;
  final String text;
  const _InfoBanner({
    required this.color,
    required this.icon,
    required this.text,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(10),
      decoration: BoxDecoration(
        color: color.withOpacity(0.06),
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: color.withOpacity(0.18)),
      ),
      child: Row(
        children: [
          Icon(icon, color: color, size: 13),
          const SizedBox(width: 8),
          Expanded(
            child: Text(
              text,
              style: TextStyle(
                color: color.withOpacity(0.75),
                fontSize: 11,
                height: 1.4,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _StatBox extends StatelessWidget {
  final String value, label;
  final IconData icon;
  final Color color;
  const _StatBox({
    required this.value,
    required this.label,
    required this.icon,
    required this.color,
  });

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Column(
        children: [
          Icon(icon, color: color, size: 15),
          const SizedBox(height: 4),
          Text(
            value,
            style: TextStyle(
              color: color,
              fontSize: 14,
              fontWeight: FontWeight.w800,
            ),
          ),
          Text(
            label,
            style: TextStyle(
              color: Colors.white.withOpacity(0.28),
              fontSize: 9,
            ),
          ),
        ],
      ),
    );
  }
}

class _StatDivider extends StatelessWidget {
  @override
  Widget build(BuildContext context) =>
      Container(width: 1, height: 32, color: Colors.white.withOpacity(0.06));
}

class _Header extends StatelessWidget {
  final VoidCallback onRefresh;
  const _Header({required this.onRefresh});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: EdgeInsets.fromLTRB(
        20,
        MediaQuery.of(context).padding.top + 14,
        20,
        14,
      ),
      decoration: BoxDecoration(
        color: _bg,
        border: Border(
          bottom: BorderSide(color: Colors.white.withOpacity(0.05)),
        ),
      ),
      child: Row(
        children: [
          GestureDetector(
            onTap: () => Get.back(),
            child: Container(
              width: 38,
              height: 38,
              decoration: BoxDecoration(
                color: Colors.white.withOpacity(0.06),
                borderRadius: BorderRadius.circular(10),
                border: Border.all(color: Colors.white.withOpacity(0.08)),
              ),
              child: const Icon(
                Icons.arrow_back_ios_new_rounded,
                color: Colors.white,
                size: 15,
              ),
            ),
          ),
          const SizedBox(width: 14),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'MY BOOKINGS',
                style: TextStyle(
                  color: _green.withOpacity(0.85),
                  fontSize: 10,
                  fontWeight: FontWeight.w800,
                  letterSpacing: 2.2,
                ),
              ),
              const Text(
                'Reservation History',
                style: TextStyle(
                  color: Colors.white,
                  fontSize: 17,
                  fontWeight: FontWeight.w800,
                ),
              ),
            ],
          ),
          const Spacer(),
          GestureDetector(
            onTap: onRefresh,
            child: Container(
              width: 38,
              height: 38,
              decoration: BoxDecoration(
                color: Colors.white.withOpacity(0.06),
                borderRadius: BorderRadius.circular(10),
                border: Border.all(color: Colors.white.withOpacity(0.07)),
              ),
              child: const Icon(
                Icons.refresh_rounded,
                color: Colors.white54,
                size: 18,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _LoadingState extends StatelessWidget {
  const _LoadingState();

  @override
  Widget build(BuildContext context) {
    return const Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          CircularProgressIndicator(color: _green, strokeWidth: 2),
          SizedBox(height: 14),
          Text(
            'Loading bookings…',
            style: TextStyle(color: Colors.white38, fontSize: 13),
          ),
        ],
      ),
    );
  }
}

class _EmptyState extends StatelessWidget {
  final String filter;
  final bool isPast;
  const _EmptyState({required this.filter, required this.isPast});

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Container(
            width: 70,
            height: 70,
            decoration: BoxDecoration(
              color: Colors.white.withOpacity(0.04),
              shape: BoxShape.circle,
            ),
            child: Icon(
              isPast ? Icons.history_rounded : Icons.calendar_today_rounded,
              color: Colors.white.withOpacity(0.12),
              size: 30,
            ),
          ),
          const SizedBox(height: 14),
          Text(
            isPast ? 'No past bookings' : 'No upcoming bookings',
            style: TextStyle(
              color: Colors.white.withOpacity(0.4),
              fontSize: 15,
              fontWeight: FontWeight.w600,
            ),
          ),
          const SizedBox(height: 6),
          Text(
            isPast
                ? 'Completed bookings will appear here'
                : 'Book a stadium to get started!',
            style: TextStyle(
              color: Colors.white.withOpacity(0.2),
              fontSize: 12,
            ),
          ),
          if (!isPast) ...[
            const SizedBox(height: 22),
            GestureDetector(
              onTap: () => Get.toNamed('/explore'),
              child: Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 22,
                  vertical: 12,
                ),
                decoration: BoxDecoration(
                  gradient: const LinearGradient(
                    colors: [_green, Color(0xFF00BFA5)],
                  ),
                  borderRadius: BorderRadius.circular(12),
                ),
                child: const Text(
                  'Explore Stadiums',
                  style: TextStyle(
                    color: _bg,
                    fontSize: 13,
                    fontWeight: FontWeight.w800,
                  ),
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }
}
