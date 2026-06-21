import 'package:flutter/material.dart';
import 'package:get/get.dart';
import 'package:stadiumreservationsystem/controllers/authControllers.dart';
import 'package:stadiumreservationsystem/controllers/playerStadiumcontroller.dart';

class Notificationsscreen extends StatefulWidget {
  final bool embedded;
  const Notificationsscreen({super.key, this.embedded = false});

  @override
  State<Notificationsscreen> createState() => _NotificationsState();
}

class _NotificationsState extends State<Notificationsscreen>
    with TickerProviderStateMixin {
  final authcontroller = Get.find<Authcontroller>();

  String _filter = 'all'; // all | unread | read

  late AnimationController _fadeCtrl;
  late Animation<double> _fadeAnim;

  @override
  void initState() {
    super.initState();
    _fadeCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 450),
    );
    _fadeAnim = CurvedAnimation(parent: _fadeCtrl, curve: Curves.easeOut);
    _load();
  }

  @override
  void dispose() {
    _fadeCtrl.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    authcontroller.isLoading.value = true;

    final data = await authcontroller.getNotifications();
    authcontroller.setNotifications(data);

    authcontroller.isLoading.value = false;

    _fadeCtrl.forward(from: 0);
  }

  int get _unreadCount =>
      authcontroller.notifications.where((n) => n['is_read'] == false).length;
  void _markAllRead() {
    for (var i = 0; i < authcontroller.notifications.length; i++) {
      authcontroller.notifications[i]['is_read'] = true;
    }
    authcontroller.notifications.refresh(); // 🔥 REQUIRED
  }

  void _markOneRead(int id) {
    authcontroller.markAsReadLocal(id);
    authcontroller.markAsRead(id);
  }

  void _deleteOne(int id) {
    authcontroller.deleteNotificationLocal(id);
    authcontroller.deleteNotifications(id);
  }

  // ── Helpers ───────────────────────────────────────────────────────────
  String _timeAgo(String? raw) {
    if (raw == null) return '';
    try {
      final dt = DateTime.parse(raw).toLocal();
      final diff = DateTime.now().difference(dt);
      if (diff.inSeconds < 60) return 'Just now';
      if (diff.inMinutes < 60) return '${diff.inMinutes}m ago';
      if (diff.inHours < 24) return '${diff.inHours}h ago';
      if (diff.inDays < 7) return '${diff.inDays}d ago';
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
      return '${months[dt.month - 1]} ${dt.day}';
    } catch (_) {
      return '';
    }
  }

  static _NotifStyle _styleFor(String? type) {
    switch (type) {
      case 'bookings':
        return _NotifStyle(
          icon: Icons.calendar_today_rounded,
          color: const Color(0xFF60A5FA),
          label: 'Booking',
        );
      case 'payment':
        return _NotifStyle(
          icon: Icons.payments_rounded,
          color: const Color(0xFF00E676),
          label: 'Payment',
        );
      case 'review':
        return _NotifStyle(
          icon: Icons.star_rounded,
          color: const Color(0xFFFBBF24),
          label: 'Review',
        );
      case 'alert':
        return _NotifStyle(
          icon: Icons.warning_rounded,
          color: const Color(0xFFEF4444),
          label: 'Alert',
        );
      case 'system':
        return _NotifStyle(
          icon: Icons.settings_rounded,
          color: const Color(0xFFA78BFA),
          label: 'System',
        );
      default:
        return _NotifStyle(
          icon: Icons.notifications_rounded,
          color: const Color(0xFF00E676),
          label: type ?? 'Info',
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
          Obx(() {
            return _buildFilterBar();
          }),
          Expanded(
            child: Obx(() {
              return _buildBody(authcontroller.notifications);
            }),
          ),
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
          bottom: BorderSide(color: Colors.white.withOpacity(0.06)),
        ),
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
                  border: Border.all(color: Colors.white.withOpacity(0.09)),
                ),
                child: const Icon(
                  Icons.arrow_back_ios_new_rounded,
                  color: Colors.white,
                  size: 15,
                ),
              ),
            ),
            const SizedBox(width: 14),
          ],
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'NOTIFICATIONS',
                  style: TextStyle(
                    color: const Color(0xFF00E676).withOpacity(0.9),
                    fontSize: 10,
                    fontFamily: 'Rajdhani',
                    fontWeight: FontWeight.w800,
                    letterSpacing: 2.5,
                  ),
                ),
                Row(
                  children: [
                    const Text(
                      'Updates',
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 18,
                        fontFamily: 'Rajdhani',
                        fontWeight: FontWeight.w800,
                        height: 1.1,
                      ),
                    ),
                    if (_unreadCount > 0) ...[
                      const SizedBox(width: 8),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 8,
                          vertical: 2,
                        ),
                        decoration: BoxDecoration(
                          color: const Color(0xFFEF4444),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Text(
                          '$_unreadCount new',
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 10,
                            fontFamily: 'Rajdhani',
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                    ],
                  ],
                ),
              ],
            ),
          ),

          // Mark all read
          if (_unreadCount > 0)
            GestureDetector(
              onTap: _markAllRead,
              child: Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 11,
                  vertical: 8,
                ),
                decoration: BoxDecoration(
                  color: const Color(0xFF00E676).withOpacity(0.1),
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(
                    color: const Color(0xFF00E676).withOpacity(0.25),
                  ),
                ),
                child: const Text(
                  'Mark all read',
                  style: TextStyle(
                    color: Color(0xFF00E676),
                    fontSize: 11,
                    fontFamily: 'Rajdhani',
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            ),

          const SizedBox(width: 8),

          // Refresh
          GestureDetector(
            onTap: _load,
            child: Container(
              width: 36,
              height: 36,
              decoration: BoxDecoration(
                color: Colors.white.withOpacity(0.05),
                borderRadius: BorderRadius.circular(10),
                border: Border.all(color: Colors.white.withOpacity(0.08)),
              ),
              child: const Icon(
                Icons.refresh_rounded,
                color: Colors.white38,
                size: 17,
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
      {
        'key': 'all',
        'label': 'All',
        'count': authcontroller.notifications.length,
      },
      {'key': 'unread', 'label': 'Unread', 'count': _unreadCount},
      {
        'key': 'read',
        'label': 'Read',
        'count': authcontroller.notifications.length - _unreadCount,
      },
    ];

    return Container(
      height: 42,
      margin: const EdgeInsets.fromLTRB(20, 10, 0, 6),
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        itemCount: tabs.length,
        separatorBuilder: (_, __) => const SizedBox(width: 8),
        itemBuilder: (_, i) {
          final t = tabs[i];
          final active = _filter == t['key'];
          return GestureDetector(
            onTap: () => setState(() => _filter = t['key'] as String),
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 200),
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 0),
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
                        ),
                      ]
                    : [],
              ),
              child: Row(
                children: [
                  Text(
                    t['label'] as String,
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
                      horizontal: 6,
                      vertical: 1,
                    ),
                    decoration: BoxDecoration(
                      color: active
                          ? const Color(0xFF0D1117).withOpacity(0.2)
                          : Colors.white.withOpacity(0.07),
                      borderRadius: BorderRadius.circular(6),
                    ),
                    child: Text(
                      '${t['count']}',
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
  Widget _buildBody(List list) {
    if (authcontroller.isLoading.value) {
      return const Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            CircularProgressIndicator(color: Color(0xFF00E676), strokeWidth: 2),
            SizedBox(height: 14),
            Text(
              'Loading notifications…',
              style: TextStyle(color: Colors.white38, fontFamily: 'Rajdhani'),
            ),
          ],
        ),
      );
    }
    List _getFiltered(List list) {
      switch (_filter) {
        case 'unread':
          return list.where((n) => n['is_read'] == false).toList();
        case 'read':
          return list.where((n) => n['is_read'] == true).toList();
        default:
          return List.from(list);
      }
    }

    final filtered = _getFiltered(list); // 👈 pass list
    if (filtered.isEmpty) {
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
                child: Icon(
                  Icons.notifications_off_rounded,
                  color: Colors.white.withOpacity(0.12),
                  size: 28,
                ),
              ),
              const SizedBox(height: 14),
              Text(
                _filter == 'unread' ? 'All caught up!' : 'No notifications',
                style: TextStyle(
                  color: Colors.white.withOpacity(0.4),
                  fontSize: 15,
                  fontFamily: 'Rajdhani',
                  fontWeight: FontWeight.w600,
                ),
              ),
              const SizedBox(height: 5),
              Text(
                _filter == 'unread'
                    ? 'You have no unread notifications'
                    : 'Nothing here yet',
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

    // Group by date
    final grouped = _groupByDate(filtered);
    return FadeTransition(
      opacity: _fadeAnim,
      child: RefreshIndicator(
        color: const Color(0xFF00E676),
        backgroundColor: const Color(0xFF141824),
        onRefresh: _load,
        child: ListView.builder(
          padding: const EdgeInsets.fromLTRB(20, 4, 20, 32),
          itemCount: grouped.length,
          itemBuilder: (_, i) {
            final group = grouped[i];
            return Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Date label
                Padding(
                  padding: const EdgeInsets.only(top: 14, bottom: 8),
                  child: Row(
                    children: [
                      Text(
                        group['label'] as String,
                        style: TextStyle(
                          color: Colors.white.withOpacity(0.3),
                          fontSize: 10,
                          fontFamily: 'Rajdhani',
                          fontWeight: FontWeight.w700,
                          letterSpacing: 1.5,
                        ),
                      ),
                      const SizedBox(width: 8),
                      Expanded(
                        child: Container(
                          height: 1,
                          color: Colors.white.withOpacity(0.05),
                        ),
                      ),
                    ],
                  ),
                ),
                // Cards
                ...(group['items'] as List).asMap().entries.map((e) {
                  final notif = e.value as Map;
                  return _NotifCard(
                    notif: notif,
                    style: _styleFor(notif['type']?.toString()),
                    timeAgo: _timeAgo(notif['created_at']?.toString()),
                    onTap: () async {
                      _markOneRead(notif['id']);
                      PlayerStadiumcontroller playerController =
                          Get.find<PlayerStadiumcontroller>();

                      switch (notif['type']) {
                        case 'bookings':
                          playerController.changePage(2);
                          return;
                        case 'payment':
                          playerController.changePage(4);
                          return;
                        case 'explore':
                          playerController.changePage(1);
                          return;
                        case 'system':
                          playerController.changePage(7);
                          return;
                        case 'review':
                          playerController.changePage(5);
                      }
                    },
                    onDismiss: () {
                      Get.find<PlayerStadiumcontroller>();
                      _deleteOne(notif['id'] as int);
                    },
                  );
                }),
              ],
            );
          },
        ),
      ),
    );
  }

  // ── Group notifications by date label ─────────────────────────────────
  List<Map<String, dynamic>> _groupByDate(List notifs) {
    // 1. Sort notifications by newest first
    notifs.sort((a, b) {
      final da = DateTime.tryParse(a['created_at'] ?? '') ?? DateTime(2000);
      final db = DateTime.tryParse(b['created_at'] ?? '') ?? DateTime(2000);
      return db.compareTo(da); // DESC
    });

    final Map<String, List> buckets = {};
    final Map<String, int> order = {};

    for (final n in notifs) {
      String label;
      int priority;

      try {
        final dt = DateTime.parse(n['created_at']).toLocal();
        final now = DateTime.now();

        final today = DateTime(now.year, now.month, now.day);
        final nDay = DateTime(dt.year, dt.month, dt.day);

        final diff = today.difference(nDay).inDays;

        if (diff == 0) {
          label = 'TODAY';
          priority = 0;
        } else if (diff == 1) {
          label = 'YESTERDAY';
          priority = 1;
        } else {
          const months = [
            'JAN',
            'FEB',
            'MAR',
            'APR',
            'MAY',
            'JUN',
            'JUL',
            'AUG',
            'SEP',
            'OCT',
            'NOV',
            'DEC',
          ];
          label = '${months[dt.month - 1]} ${dt.day}';
          priority = 2 + diff; // older = bigger number
        }
      } catch (_) {
        label = 'EARLIER';
        priority = 9999;
      }

      buckets.putIfAbsent(label, () => []).add(n);
      order[label] = priority;
    }

    // 2. Convert to list
    final result = buckets.entries
        .map((e) => {'label': e.key, 'items': e.value})
        .toList();

    // 3. Sort groups by priority
    result.sort((a, b) {
      return (order[a['label']] ?? 9999).compareTo(order[b['label']] ?? 9999);
    });

    return result;
  }

  // List<Map<String, dynamic>> _groupByDate2(List notifs) {
  //   final Map<String, List> buckets = {};

  //   for (final n in notifs) {
  //     String label;
  //     try {
  //       final dt = DateTime.parse(n['created_at']).toLocal();
  //       final now = DateTime.now();
  //       final today = DateTime(now.year, now.month, now.day);
  //       final nDay = DateTime(dt.year, dt.month, dt.day);
  //       final diff = today.difference(nDay).inDays;
  //       if (diff == 0) {
  //         label = 'TODAY';
  //       } else if (diff == 1) {
  //         label = 'YESTERDAY';
  //       } else {
  //         const months = [
  //           'JAN',
  //           'FEB',
  //           'MAR',
  //           'APR',
  //           'MAY',
  //           'JUN',
  //           'JUL',
  //           'AUG',
  //           'SEP',
  //           'OCT',
  //           'NOV',
  //           'DEC',
  //         ];
  //         label = '${months[dt.month - 1]} ${dt.day}';
  //       }
  //     } catch (_) {
  //       label = 'EARLIER';
  //     }
  //     buckets.putIfAbsent(label, () => []).add(n);
  //   }

  //   return buckets.entries
  //       .map((e) => {'label': e.key, 'items': e.value})
  //       .toList();
  // }
}

// ═══════════════════════════════════════════════════════════════════════════
// NOTIFICATION CARD
// ═══════════════════════════════════════════════════════════════════════════

class _NotifCard extends StatefulWidget {
  final Map notif;
  final _NotifStyle style;
  final String timeAgo;
  final VoidCallback onTap;
  final VoidCallback onDismiss;

  const _NotifCard({
    required this.notif,
    required this.style,
    required this.timeAgo,
    required this.onTap,
    required this.onDismiss,
  });

  @override
  State<_NotifCard> createState() => _NotifCardState();
}

class _NotifCardState extends State<_NotifCard>
    with SingleTickerProviderStateMixin {
  late AnimationController _pressCtrl;
  late Animation<double> _pressAnim;

  @override
  void initState() {
    super.initState();
    _pressCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 100),
    );
    _pressAnim = Tween<double>(
      begin: 1.0,
      end: 0.97,
    ).animate(CurvedAnimation(parent: _pressCtrl, curve: Curves.easeOut));
  }

  @override
  void dispose() {
    _pressCtrl.dispose();
    super.dispose();
  }

  bool get _isUnread => widget.notif['is_read'] == false;

  @override
  Widget build(BuildContext context) {
    final style = widget.style;

    return Dismissible(
      key: Key('notif_${widget.notif['id']}'),
      direction: DismissDirection.endToStart,
      background: Container(
        margin: const EdgeInsets.only(bottom: 10),
        decoration: BoxDecoration(
          color: const Color(0xFFEF4444).withOpacity(0.15),
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: const Color(0xFFEF4444).withOpacity(0.3)),
        ),
        alignment: Alignment.centerRight,
        padding: const EdgeInsets.only(right: 20),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(
              Icons.delete_rounded,
              color: Color(0xFFEF4444),
              size: 20,
            ),
            const SizedBox(height: 3),
            const Text(
              'Delete',
              style: TextStyle(
                color: Color(0xFFEF4444),
                fontSize: 10,
                fontFamily: 'Rajdhani',
                fontWeight: FontWeight.w700,
              ),
            ),
          ],
        ),
      ),
      onDismissed: (_) => widget.onDismiss(),
      child: GestureDetector(
        onTapDown: (_) => _pressCtrl.forward(),
        onTapUp: (_) {
          _pressCtrl.reverse();
          widget.onTap();
        },
        onTapCancel: () => _pressCtrl.reverse(),
        child: ScaleTransition(
          scale: _pressAnim,
          child: AnimatedContainer(
            duration: const Duration(milliseconds: 300),
            margin: const EdgeInsets.only(bottom: 10),
            decoration: BoxDecoration(
              color: _isUnread
                  ? style.color.withOpacity(0.05)
                  : const Color(0xFF141824),
              borderRadius: BorderRadius.circular(16),
              border: Border.all(
                color: _isUnread
                    ? style.color.withOpacity(0.2)
                    : Colors.white.withOpacity(0.06),
                width: _isUnread ? 1.2 : 1,
              ),
              boxShadow: _isUnread
                  ? [
                      BoxShadow(
                        color: style.color.withOpacity(0.08),
                        blurRadius: 12,
                        offset: const Offset(0, 4),
                      ),
                    ]
                  : [],
            ),
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Icon badge
                  Container(
                    width: 44,
                    height: 44,
                    decoration: BoxDecoration(
                      color: style.color.withOpacity(0.12),
                      borderRadius: BorderRadius.circular(13),
                      border: Border.all(color: style.color.withOpacity(0.2)),
                    ),
                    child: Icon(style.icon, color: style.color, size: 20),
                  ),

                  const SizedBox(width: 12),

                  // Content
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        // Title row
                        Row(
                          children: [
                            Expanded(
                              child: Text(
                                (widget.notif['title'] ?? '').toString(),
                                style: TextStyle(
                                  color: Colors.white.withOpacity(
                                    _isUnread ? 0.95 : 0.6,
                                  ),
                                  fontSize: 13,
                                  fontFamily: 'Rajdhani',
                                  fontWeight: _isUnread
                                      ? FontWeight.w800
                                      : FontWeight.w500,
                                ),
                              ),
                            ),
                            const SizedBox(width: 8),
                            // Time
                            Text(
                              widget.timeAgo,
                              style: TextStyle(
                                color: Colors.white.withOpacity(0.25),
                                fontSize: 10,
                                fontFamily: 'Rajdhani',
                              ),
                            ),
                          ],
                        ),

                        const SizedBox(height: 3),

                        // Message
                        Text(
                          (widget.notif['message'] ?? '').toString(),
                          style: TextStyle(
                            color: Colors.white.withOpacity(
                              _isUnread ? 0.55 : 0.35,
                            ),
                            fontSize: 12,
                            fontFamily: 'Rajdhani',
                            height: 1.4,
                          ),
                          maxLines: 2,
                          overflow: TextOverflow.ellipsis,
                        ),

                        const SizedBox(height: 8),

                        // Bottom row: type chip + unread dot
                        Row(
                          children: [
                            // Type chip
                            Container(
                              padding: const EdgeInsets.symmetric(
                                horizontal: 7,
                                vertical: 3,
                              ),
                              decoration: BoxDecoration(
                                color: style.color.withOpacity(0.1),
                                borderRadius: BorderRadius.circular(6),
                                border: Border.all(
                                  color: style.color.withOpacity(0.2),
                                ),
                              ),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  Icon(style.icon, color: style.color, size: 9),
                                  const SizedBox(width: 4),
                                  Text(
                                    style.label.toUpperCase(),
                                    style: TextStyle(
                                      color: style.color,
                                      fontSize: 9,
                                      fontFamily: 'Rajdhani',
                                      fontWeight: FontWeight.w800,
                                      letterSpacing: 0.8,
                                    ),
                                  ),
                                ],
                              ),
                            ),

                            if (widget.notif['related_id'] != null) ...[
                              const SizedBox(width: 6),
                              Text(
                                '#${widget.notif['related_id']}',
                                style: TextStyle(
                                  color: Colors.white.withOpacity(0.2),
                                  fontSize: 10,
                                  fontFamily: 'Rajdhani',
                                ),
                              ),
                            ],

                            const Spacer(),

                            // Unread indicator
                            if (_isUnread)
                              Container(
                                width: 8,
                                height: 8,
                                decoration: BoxDecoration(
                                  color: style.color,
                                  shape: BoxShape.circle,
                                  boxShadow: [
                                    BoxShadow(
                                      color: style.color.withOpacity(0.5),
                                      blurRadius: 6,
                                      spreadRadius: 1,
                                    ),
                                  ],
                                ),
                              )
                            else
                              Icon(
                                Icons.check_rounded,
                                color: Colors.white.withOpacity(0.15),
                                size: 13,
                              ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

// ── Style data class ──────────────────────────────────────────────────────

class _NotifStyle {
  final IconData icon;
  final Color color;
  final String label;
  const _NotifStyle({
    required this.icon,
    required this.color,
    required this.label,
  });
}
