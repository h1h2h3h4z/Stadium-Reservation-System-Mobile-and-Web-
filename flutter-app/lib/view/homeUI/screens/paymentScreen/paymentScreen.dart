import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:get/get.dart';
import 'package:stadiumreservationsystem/controllers/playerStadiumcontroller.dart';

class StadiumPaymentsPage extends StatefulWidget {
  final bool embedded;
  const StadiumPaymentsPage({super.key, this.embedded = false});

  @override
  State<StadiumPaymentsPage> createState() => _StadiumPaymentPageState();
}

class _StadiumPaymentPageState extends State<StadiumPaymentsPage>
    with TickerProviderStateMixin {
  final playerController = Get.find<PlayerStadiumcontroller>();

  List _payments = [];
  bool _isLoading = true;
  String _filter = 'all'; // all | verified | pending

  late AnimationController _fadeCtrl;
  late Animation<double> _fadeAnim;

  @override
  void initState() {
    super.initState();
    _fadeCtrl = AnimationController(
        vsync: this, duration: const Duration(milliseconds: 450));
    _fadeAnim =
        CurvedAnimation(parent: _fadeCtrl, curve: Curves.easeOut);
    _load();
  }

  @override
  void dispose() {
    _fadeCtrl.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() => _isLoading = true);
    final data = await playerController.getPayments();
    setState(() {
      _payments = data;
      _isLoading = false;
    });
    _fadeCtrl.forward(from: 0);
  }

  // ── Derived ───────────────────────────────────────────────────────────
  List get _filtered {
    if (_filter == 'all') return _payments;
    return _payments.where((p) => p['status'] == _filter).toList();
  }

  double get _totalPaid => _payments
      .where((p) => p['status'] == 'verified')
      .fold(0.0, (s, p) => s + (double.tryParse(p['amount'].toString()) ?? 0));

  double get _totalPending => _payments
      .where((p) => p['status'] == 'pending')
      .fold(0.0, (s, p) => s + (double.tryParse(p['amount'].toString()) ?? 0));

  int _countOf(String s) =>
      s == 'all' ? _payments.length : _payments.where((p) => p['status'] == s).length;

  // ── Helpers ───────────────────────────────────────────────────────────
  String _formatDate(String? raw) {
    if (raw == null) return '—';
    try {
      final d = DateTime.parse(raw).toLocal();
      const months = ['Jan','Feb','Mar','Apr','May','Jun',
                      'Jul','Aug','Sep','Oct','Nov','Dec'];
      final h = d.hour > 12 ? d.hour - 12 : (d.hour == 0 ? 12 : d.hour);
      final m = d.minute.toString().padLeft(2, '0');
      final period = d.hour >= 12 ? 'PM' : 'AM';
      return '${months[d.month - 1]} ${d.day}, ${d.year}  $h:$m $period';
    } catch (_) {
      return raw.substring(0, 10);
    }
  }

  static _MethodStyle _methodStyle(String? method) {
    switch (method) {
      case 'card':
        return _MethodStyle(
          icon: Icons.credit_card_rounded,
          color: const Color(0xFF60A5FA),
          label: 'Card',
        );
      case 'whish':
        return _MethodStyle(
          icon: Icons.account_balance_wallet_rounded,
          color: const Color(0xFFA78BFA),
          label: 'Whish',
        );
      case 'cash':
        return _MethodStyle(
          icon: Icons.payments_rounded,
          color: const Color(0xFF34D399),
          label: 'Cash',
        );
      default:
        return _MethodStyle(
          icon: Icons.attach_money_rounded,
          color: Colors.white54,
          label: method ?? '—',
        );
    }
  }

  static _StatusStyle _statusStyle(String? status) {
    switch (status) {
      case 'verified':
        return _StatusStyle(
          label: 'PAID',
          color: const Color(0xFF00E676),
          icon: Icons.check_circle_rounded,
        );
      case 'pending':
        return _StatusStyle(
          label: 'PENDING',
          color: const Color(0xFFFBBF24),
          icon: Icons.schedule_rounded,
        );
      case 'failed':
        return _StatusStyle(
          label: 'FAILED',
          color: const Color(0xFFEF4444),
          icon: Icons.cancel_rounded,
        );
      default:
        return _StatusStyle(
          label: status?.toUpperCase() ?? '—',
          color: Colors.white38,
          icon: Icons.help_outline_rounded,
        );
    }
  }

  // ── BUILD ─────────────────────────────────────────────────────────────
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFF0D1117),
      body: Column(
        children: [
          _buildHeader(),
          if (!_isLoading && _payments.isNotEmpty) _buildSummaryCards(),
          _buildFilterBar(),
          Expanded(child: _buildBody()),
        ],
      ),
    );
  }

  // ── Header ────────────────────────────────────────────────────────────
  Widget _buildHeader() {
    return Container(
      padding: EdgeInsets.fromLTRB(
        20,
        widget.embedded ? 10 : MediaQuery.of(context).padding.top + 16,
        20,
        14,
      ),
      decoration: BoxDecoration(
        color: const Color(0xFF0D1117),
        border: Border(
            bottom: BorderSide(color: Colors.white.withOpacity(0.06))),
      ),
      child: Row(
        children: [
          if (!widget.embedded) ...[
            GestureDetector(
              onTap: () => Get.back(),
              child: Container(
                width: 38,
                height: 38,
                decoration: BoxDecoration(
                  color: Colors.white.withOpacity(0.06),
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(
                      color: Colors.white.withOpacity(0.09)),
                ),
                child: const Icon(Icons.arrow_back_ios_new_rounded,
                    color: Colors.white, size: 15),
              ),
            ),
            const SizedBox(width: 14),
          ],
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'PAYMENTS',
                  style: TextStyle(
                    color: const Color(0xFF00E676).withOpacity(0.85),
                    fontSize: 10,
                    fontFamily: 'Rajdhani',
                    fontWeight: FontWeight.w800,
                    letterSpacing: 2.5,
                  ),
                ),
                const Text(
                  'Transaction History',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 18,
                    fontFamily: 'Rajdhani',
                    fontWeight: FontWeight.w800,
                    height: 1.1,
                  ),
                ),
              ],
            ),
          ),
          GestureDetector(
            onTap: _load,
            child: Container(
              width: 36,
              height: 36,
              decoration: BoxDecoration(
                color: Colors.white.withOpacity(0.05),
                borderRadius: BorderRadius.circular(10),
                border:
                    Border.all(color: Colors.white.withOpacity(0.08)),
              ),
              child: const Icon(Icons.refresh_rounded,
                  color: Colors.white38, size: 17),
            ),
          ),
        ],
      ),
    );
  }

  // ── Summary cards ─────────────────────────────────────────────────────
  Widget _buildSummaryCards() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 14, 20, 0),
      child: Row(
        children: [
          // Total paid
          Expanded(
            child: Container(
              padding: const EdgeInsets.symmetric(
                  horizontal: 14, vertical: 14),
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  colors: [
                    const Color(0xFF00E676).withOpacity(0.12),
                    const Color(0xFF00BFA5).withOpacity(0.06),
                  ],
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                ),
                borderRadius: BorderRadius.circular(16),
                border: Border.all(
                    color: const Color(0xFF00E676).withOpacity(0.2)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Container(
                        width: 28,
                        height: 28,
                        decoration: BoxDecoration(
                          color: const Color(0xFF00E676).withOpacity(0.15),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: const Icon(
                            Icons.check_circle_rounded,
                            color: Color(0xFF00E676),
                            size: 14),
                      ),
                      const Spacer(),
                      Text(
                        '${_countOf('verified')} paid',
                        style: TextStyle(
                          color: const Color(0xFF00E676).withOpacity(0.7),
                          fontSize: 10,
                          fontFamily: 'Rajdhani',
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  Text(
                    '\$${_totalPaid.toStringAsFixed(2)}',
                    style: const TextStyle(
                      color: Color(0xFF00E676),
                      fontSize: 22,
                      fontFamily: 'Rajdhani',
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  Text(
                    'Total Paid',
                    style: TextStyle(
                      color: Colors.white.withOpacity(0.35),
                      fontSize: 11,
                      fontFamily: 'Rajdhani',
                    ),
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(width: 12),
          // Total pending
          Expanded(
            child: Container(
              padding: const EdgeInsets.symmetric(
                  horizontal: 14, vertical: 14),
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  colors: [
                    const Color(0xFFFBBF24).withOpacity(0.1),
                    const Color(0xFFF59E0B).withOpacity(0.04),
                  ],
                  begin: Alignment.topLeft,
                  end: Alignment.bottomRight,
                ),
                borderRadius: BorderRadius.circular(16),
                border: Border.all(
                    color: const Color(0xFFFBBF24).withOpacity(0.2)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Container(
                        width: 28,
                        height: 28,
                        decoration: BoxDecoration(
                          color: const Color(0xFFFBBF24).withOpacity(0.15),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: const Icon(Icons.schedule_rounded,
                            color: Color(0xFFFBBF24), size: 14),
                      ),
                      const Spacer(),
                      Text(
                        '${_countOf('pending')} pending',
                        style: TextStyle(
                          color: const Color(0xFFFBBF24).withOpacity(0.7),
                          fontSize: 10,
                          fontFamily: 'Rajdhani',
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  Text(
                    '\$${_totalPending.toStringAsFixed(2)}',
                    style: const TextStyle(
                      color: Color(0xFFFBBF24),
                      fontSize: 22,
                      fontFamily: 'Rajdhani',
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  Text(
                    'Awaiting',
                    style: TextStyle(
                      color: Colors.white.withOpacity(0.35),
                      fontSize: 11,
                      fontFamily: 'Rajdhani',
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }

  // ── Filter bar ────────────────────────────────────────────────────────
  Widget _buildFilterBar() {
    final tabs = [
      {'key': 'all', 'label': 'All'},
      {'key': 'verified', 'label': 'Paid'},
      {'key': 'pending', 'label': 'Pending'},
    ];
    return Container(
      height: 42,
      margin: const EdgeInsets.fromLTRB(20, 14, 0, 8),
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        itemCount: tabs.length,
        separatorBuilder: (_, __) => const SizedBox(width: 8),
        itemBuilder: (_, i) {
          final t = tabs[i];
          final active = _filter == t['key'];
          final count = _countOf(t['key']!);
          return GestureDetector(
            onTap: () => setState(() => _filter = t['key']!),
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 200),
              padding:
                  const EdgeInsets.symmetric(horizontal: 14),
              decoration: BoxDecoration(
                color: active
                    ? const Color(0xFF00E676)
                    : const Color(0xFF141824),
                borderRadius: BorderRadius.circular(11),
                border: Border.all(
                  color: active
                      ? const Color(0xFF00E676)
                      : Colors.white.withOpacity(0.07),
                ),
                boxShadow: active
                    ? [
                        BoxShadow(
                          color: const Color(0xFF00E676).withOpacity(0.25),
                          blurRadius: 10,
                          offset: const Offset(0, 3),
                        )
                      ]
                    : [],
              ),
              child: Row(
                children: [
                  Text(
                    t['label']!,
                    style: TextStyle(
                      color: active
                          ? const Color(0xFF0D1117)
                          : Colors.white.withOpacity(0.5),
                      fontSize: 12,
                      fontFamily: 'Rajdhani',
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                  const SizedBox(width: 6),
                  Container(
                    padding: const EdgeInsets.symmetric(
                        horizontal: 6, vertical: 1),
                    decoration: BoxDecoration(
                      color: active
                          ? const Color(0xFF0D1117).withOpacity(0.2)
                          : Colors.white.withOpacity(0.07),
                      borderRadius: BorderRadius.circular(6),
                    ),
                    child: Text(
                      '$count',
                      style: TextStyle(
                        color: active
                            ? const Color(0xFF0D1117)
                            : Colors.white.withOpacity(0.35),
                        fontSize: 10,
                        fontFamily: 'Rajdhani',
                        fontWeight: FontWeight.w700,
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

  // ── Body ──────────────────────────────────────────────────────────────
  Widget _buildBody() {
    if (_isLoading) {
      return const Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            CircularProgressIndicator(
                color: Color(0xFF00E676), strokeWidth: 2),
            SizedBox(height: 14),
            Text('Loading payments…',
                style: TextStyle(
                    color: Colors.white38, fontFamily: 'Rajdhani')),
          ],
        ),
      );
    }

    final list = _filtered;

    if (list.isEmpty) {
      return FadeTransition(
        opacity: _fadeAnim,
        child: Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Container(
                width: 68,
                height: 68,
                decoration: BoxDecoration(
                  color: Colors.white.withOpacity(0.04),
                  shape: BoxShape.circle,
                ),
                child: Icon(Icons.receipt_long_rounded,
                    color: Colors.white.withOpacity(0.12), size: 28),
              ),
              const SizedBox(height: 14),
              Text(
                'No payments found',
                style: TextStyle(
                  color: Colors.white.withOpacity(0.4),
                  fontSize: 15,
                  fontFamily: 'Rajdhani',
                  fontWeight: FontWeight.w600,
                ),
              ),
              const SizedBox(height: 5),
              Text(
                'Your transactions will appear here',
                style: TextStyle(
                  color: Colors.white.withOpacity(0.2),
                  fontSize: 12,
                  fontFamily: 'Rajdhani',
                ),
              ),
            ],
          ),
        ),
      );
    }

    return FadeTransition(
      opacity: _fadeAnim,
      child: RefreshIndicator(
        color: const Color(0xFF00E676),
        backgroundColor: const Color(0xFF141824),
        onRefresh: _load,
        child: ListView.builder(
          padding: const EdgeInsets.fromLTRB(20, 4, 20, 32),
          itemCount: list.length,
          itemBuilder: (_, i) => _PaymentCard(
            payment: list[i],
            methodStyle: _methodStyle(list[i]['method']?.toString()),
            statusStyle: _statusStyle(list[i]['status']?.toString()),
            formattedDate: _formatDate(list[i]['paid_at']?.toString()),
          ),
        ),
      ),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// PAYMENT CARD
// ═══════════════════════════════════════════════════════════════════════════

class _PaymentCard extends StatefulWidget {
  final Map payment;
  final _MethodStyle methodStyle;
  final _StatusStyle statusStyle;
  final String formattedDate;

  const _PaymentCard({
    required this.payment,
    required this.methodStyle,
    required this.statusStyle,
    required this.formattedDate,
  });

  @override
  State<_PaymentCard> createState() => _PaymentCardState();
}

class _PaymentCardState extends State<_PaymentCard>
    with SingleTickerProviderStateMixin {
  bool _expanded = false;
  late AnimationController _ctrl;
  late Animation<double> _expandAnim;

  @override
  void initState() {
    super.initState();
    _ctrl = AnimationController(
        vsync: this, duration: const Duration(milliseconds: 260));
    _expandAnim =
        CurvedAnimation(parent: _ctrl, curve: Curves.easeInOut);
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

  void _copyTxId() {
    final id = widget.payment['transaction_id']?.toString() ?? '';
    if (id.isEmpty) return;
    Clipboard.setData(ClipboardData(text: id));
    Get.snackbar(
      '',
      'Transaction ID copied',
      titleText: const Row(children: [
        Icon(Icons.copy_rounded, color: Colors.white, size: 14),
        SizedBox(width: 6),
        Text('Copied!',
            style: TextStyle(
                color: Colors.white,
                fontFamily: 'Rajdhani',
                fontWeight: FontWeight.w700)),
      ]),
      messageText: const SizedBox.shrink(),
      backgroundColor: const Color(0xFF1A1F2E),
      snackPosition: SnackPosition.BOTTOM,
      margin: const EdgeInsets.all(16),
      borderRadius: 12,
      duration: const Duration(seconds: 2),
    );
  }

  @override
  Widget build(BuildContext context) {
    final p = widget.payment;
    final m = widget.methodStyle;
    final s = widget.statusStyle;
    final amount =
        double.tryParse(p['amount']?.toString() ?? '') ?? 0;
    final txId = p['transaction_id']?.toString();
    final hasTxId = txId != null && txId.isNotEmpty;

    return Container(
      margin: const EdgeInsets.only(bottom: 12),
      decoration: BoxDecoration(
        color: const Color(0xFF141824),
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: Colors.white.withOpacity(0.06)),
        boxShadow: [
          BoxShadow(
              color: Colors.black.withOpacity(0.28),
              blurRadius: 12,
              offset: const Offset(0, 4)),
        ],
      ),
      child: ClipRRect(
        borderRadius: BorderRadius.circular(18),
        child: Column(
          children: [
            // ── Colored top bar ────────────────────────────────────
            Container(
              height: 3,
              color: m.color.withOpacity(0.55),
            ),

            // ── Main row ──────────────────────────────────────────
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 14, 16, 12),
              child: Column(
                children: [
                  Row(
                    children: [
                      // Method icon
                      Container(
                        width: 48,
                        height: 48,
                        decoration: BoxDecoration(
                          color: m.color.withOpacity(0.1),
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(
                              color: m.color.withOpacity(0.22)),
                        ),
                        child: Icon(m.icon, color: m.color, size: 22),
                      ),

                      const SizedBox(width: 12),

                      // Details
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
                                    fontSize: 15,
                                    fontFamily: 'Rajdhani',
                                    fontWeight: FontWeight.w800,
                                  ),
                                ),
                                const SizedBox(width: 6),
                                Text(
                                  '· Booking #${p['booking_id']}',
                                  style: TextStyle(
                                    color: Colors.white.withOpacity(0.3),
                                    fontSize: 11,
                                    fontFamily: 'Rajdhani',
                                  ),
                                ),
                                const Spacer(),
                                // Status chip
                                Container(
                                  padding: const EdgeInsets.symmetric(
                                      horizontal: 8, vertical: 3),
                                  decoration: BoxDecoration(
                                    color: s.color.withOpacity(0.12),
                                    borderRadius: BorderRadius.circular(7),
                                    border: Border.all(
                                        color: s.color.withOpacity(0.3),
                                        width: 1),
                                  ),
                                  child: Row(
                                    mainAxisSize: MainAxisSize.min,
                                    children: [
                                      Icon(s.icon,
                                          color: s.color, size: 9),
                                      const SizedBox(width: 3),
                                      Text(
                                        s.label,
                                        style: TextStyle(
                                          color: s.color,
                                          fontSize: 9,
                                          fontFamily: 'Rajdhani',
                                          fontWeight: FontWeight.w800,
                                          letterSpacing: 0.5,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 3),
                            Row(
                              children: [
                                Icon(Icons.access_time_rounded,
                                    color: Colors.white.withOpacity(0.25),
                                    size: 11),
                                const SizedBox(width: 4),
                                Text(
                                  widget.formattedDate,
                                  style: TextStyle(
                                    color: Colors.white.withOpacity(0.35),
                                    fontSize: 11,
                                    fontFamily: 'Rajdhani',
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),

                  const SizedBox(height: 12),

                  // ── Amount + expand toggle ────────────────────────
                  Row(
                    children: [
                      // Amount pill
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 14, vertical: 8),
                        decoration: BoxDecoration(
                          color: s.color.withOpacity(0.08),
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(
                              color: s.color.withOpacity(0.18)),
                        ),
                        child: Row(
                          children: [
                            Icon(Icons.attach_money_rounded,
                                color: s.color, size: 14),
                            Text(
                              amount.toStringAsFixed(2),
                              style: TextStyle(
                                color: s.color,
                                fontSize: 16,
                                fontFamily: 'Rajdhani',
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                          ],
                        ),
                      ),

                      const Spacer(),

                      // Expand toggle
                      GestureDetector(
                        onTap: _toggle,
                        child: Row(
                          children: [
                            Text(
                              _expanded ? 'Hide' : 'Details',
                              style: TextStyle(
                                color: Colors.white.withOpacity(0.3),
                                fontSize: 11,
                                fontFamily: 'Rajdhani',
                              ),
                            ),
                            const SizedBox(width: 3),
                            AnimatedRotation(
                              turns: _expanded ? 0.5 : 0,
                              duration: const Duration(milliseconds: 260),
                              child: Icon(
                                Icons.keyboard_arrow_down_rounded,
                                color: Colors.white.withOpacity(0.25),
                                size: 16,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),

            // ── Expandable detail section ─────────────────────────
            SizeTransition(
              sizeFactor: _expandAnim,
              child: Container(
                decoration: BoxDecoration(
                  color: Colors.white.withOpacity(0.02),
                  border: Border(
                    top: BorderSide(
                        color: Colors.white.withOpacity(0.05)),
                  ),
                ),
                padding:
                    const EdgeInsets.fromLTRB(16, 12, 16, 14),
                child: Column(
                  children: [
                    _DetailRow(
                      icon: Icons.tag_rounded,
                      label: 'Payment ID',
                      value: '#${p['id']}',
                    ),
                    _DetailRow(
                      icon: Icons.event_note_rounded,
                      label: 'Booking Ref',
                      value: '#${p['booking_id']}',
                    ),
                    _DetailRow(
                      icon: m.icon,
                      label: 'Method',
                      value: m.label,
                      valueColor: m.color,
                    ),
                    _DetailRow(
                      icon: Icons.monetization_on_rounded,
                      label: 'Amount',
                      value: '\$${amount.toStringAsFixed(2)}',
                      valueColor: s.color,
                    ),
                    _DetailRow(
                      icon: s.icon,
                      label: 'Status',
                      value: s.label,
                      valueColor: s.color,
                    ),
                    _DetailRow(
                      icon: Icons.calendar_today_rounded,
                      label: 'Date',
                      value: widget.formattedDate,
                    ),

                    // Transaction ID row (copyable)
                    if (hasTxId) ...[
                      const SizedBox(height: 8),
                      Container(
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: const Color(0xFF1A1F2E),
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(
                              color: Colors.white.withOpacity(0.07)),
                        ),
                        child: Row(
                          children: [
                            Icon(Icons.receipt_rounded,
                                color: Colors.white.withOpacity(0.3),
                                size: 13),
                            const SizedBox(width: 8),
                            Expanded(
                              child: Text(
                                txId,
                                style: TextStyle(
                                  color: Colors.white.withOpacity(0.45),
                                  fontSize: 10,
                                  fontFamily: 'Rajdhani',
                                  letterSpacing: 0.3,
                                ),
                                overflow: TextOverflow.ellipsis,
                              ),
                            ),
                            const SizedBox(width: 8),
                            GestureDetector(
                              onTap: _copyTxId,
                              child: Container(
                                padding: const EdgeInsets.symmetric(
                                    horizontal: 8, vertical: 4),
                                decoration: BoxDecoration(
                                  color: const Color(0xFF60A5FA)
                                      .withOpacity(0.1),
                                  borderRadius:
                                      BorderRadius.circular(6),
                                  border: Border.all(
                                      color: const Color(0xFF60A5FA)
                                          .withOpacity(0.25)),
                                ),
                                child: const Row(
                                  mainAxisSize: MainAxisSize.min,
                                  children: [
                                    Icon(Icons.copy_rounded,
                                        color: Color(0xFF60A5FA),
                                        size: 10),
                                    SizedBox(width: 4),
                                    Text(
                                      'Copy',
                                      style: TextStyle(
                                        color: Color(0xFF60A5FA),
                                        fontSize: 10,
                                        fontFamily: 'Rajdhani',
                                        fontWeight: FontWeight.w700,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ] else ...[
                      const SizedBox(height: 6),
                      Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 12, vertical: 9),
                        decoration: BoxDecoration(
                          color: const Color(0xFFFBBF24).withOpacity(0.06),
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(
                              color: const Color(0xFFFBBF24)
                                  .withOpacity(0.15)),
                        ),
                        child: Row(
                          children: [
                            const Icon(Icons.info_outline_rounded,
                                color: Color(0xFFFBBF24), size: 13),
                            const SizedBox(width: 8),
                            Expanded(
                              child: Text(
                                p['method'] == 'cash'
                                    ? 'Pay in cash at the stadium before your session.'
                                    : 'Awaiting payment confirmation from admin.',
                                style: TextStyle(
                                  color: const Color(0xFFFBBF24)
                                      .withOpacity(0.75),
                                  fontSize: 11,
                                  fontFamily: 'Rajdhani',
                                  height: 1.4,
                                ),
                              ),
                            ),
                          ],
                        ),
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

// ── Small helpers ─────────────────────────────────────────────────────────

class _DetailRow extends StatelessWidget {
  final IconData icon;
  final String label;
  final String value;
  final Color? valueColor;

  const _DetailRow({
    required this.icon,
    required this.label,
    required this.value,
    this.valueColor,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        children: [
          Icon(icon, color: Colors.white.withOpacity(0.2), size: 12),
          const SizedBox(width: 8),
          Text(label,
              style: TextStyle(
                color: Colors.white.withOpacity(0.38),
                fontSize: 12,
                fontFamily: 'Rajdhani',
              )),
          const Spacer(),
          Text(value,
              style: TextStyle(
                color: valueColor ?? Colors.white.withOpacity(0.75),
                fontSize: 12,
                fontFamily: 'Rajdhani',
                fontWeight: FontWeight.w600,
              )),
        ],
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

class _StatusStyle {
  final String label;
  final Color color;
  final IconData icon;
  const _StatusStyle(
      {required this.label, required this.color, required this.icon});
}