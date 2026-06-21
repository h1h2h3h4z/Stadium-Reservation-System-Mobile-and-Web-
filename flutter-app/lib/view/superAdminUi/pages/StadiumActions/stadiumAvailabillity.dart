import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:get/get.dart';
import 'package:stadiumreservationsystem/controllers/superAdminStadiumControllers.dart';

// ─────────────────────────────────────────────────────────────────────────────
// CONSTANTS
// ─────────────────────────────────────────────────────────────────────────────

const _bg = Color(0xFF050B12);
const _card = Color(0xFF0A1420);
const _surface = Color(0xFF0F1A26);
const _cyan = Color(0xFF00E5FF);
const _green = Color(0xFF39FF14);
const _orange = Color(0xFFFF6B35);
const _purple = Color(0xFFB47AFF);
const _yellow = Color(0xFFFFD600);
const _red = Color(0xFFFF4757);

// ─────────────────────────────────────────────────────────────────────────────
// MAIN PAGE
// ─────────────────────────────────────────────────────────────────────────────

class StadiumAvailabilityPage extends StatefulWidget {
  const StadiumAvailabilityPage({super.key});

  @override
  State<StadiumAvailabilityPage> createState() => _AvailabilityPageState();
}

class _AvailabilityPageState extends State<StadiumAvailabilityPage>
    with SingleTickerProviderStateMixin {
  final superController = Get.find<Superadminstadiumcontrollers>();

  List stadiums = [];
  bool isLoading = true;
  String _filterDay = 'All';
  String _searchQuery = '';
  late AnimationController _listAnim;
  final TextEditingController _searchCtrl = TextEditingController();
  final FocusNode _searchFocus = FocusNode();
  bool _searchActive = false;

  final List<String> _days = [
    'All', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'
  ];

  final Map<String, String> _dayFull = {
    'Mon': 'Monday', 'Tue': 'Tuesday', 'Wed': 'Wednesday',
    'Thu': 'Thursday', 'Fri': 'Friday', 'Sat': 'Saturday', 'Sun': 'Sunday',
  };

  @override
  void initState() {
    super.initState();
    _listAnim = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 700),
    );
    fetchStadiums();
  }

  @override
  void dispose() {
    _listAnim.dispose();
    _searchCtrl.dispose();
    _searchFocus.dispose();
    super.dispose();
  }

  Future<void> fetchStadiums() async {
    setState(() => isLoading = true);
    final data = await superController.showStadiums();
    setState(() {
      stadiums = data;
      isLoading = false;
    });
    _listAnim.forward(from: 0);
  }

  List get _filtered {
    return stadiums.where((s) {
      // search filter
      final name = (s['name'] ?? '').toString().toLowerCase();
      final loc = (s['location'] ?? '').toString().toLowerCase();
      if (_searchQuery.isNotEmpty &&
          !name.contains(_searchQuery.toLowerCase()) &&
          !loc.contains(_searchQuery.toLowerCase())) {
        return false;
      }
      // day filter
      if (_filterDay != 'All') {
        final full = _dayFull[_filterDay] ?? _filterDay;
        final avail = s['availability'];
        if (avail == null || avail is! List) return false;
        return avail.any((a) =>
            (a['day'] ?? '').toString().toLowerCase() == full.toLowerCase());
      }
      return true;
    }).toList();
  }

  // Total slots across all stadiums
  int get _totalSlots => stadiums.fold(0, (sum, s) {
        final av = s['availability'];
        return sum + (av is List ? av.length : 0);
      });

  int get _activeCount =>
      stadiums.where((s) => s['is_active'] == true).length;

  @override
  Widget build(BuildContext context) {
    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle.light,
      child: Scaffold(
        backgroundColor: _bg,
        floatingActionButton: _buildFab(),
        body: SafeArea(
          child: Column(
            children: [
              _TopBar(
                searchActive: _searchActive,
                searchCtrl: _searchCtrl,
                searchFocus: _searchFocus,
                onSearchToggle: () {
                  setState(() {
                    _searchActive = !_searchActive;
                    if (!_searchActive) {
                      _searchQuery = '';
                      _searchCtrl.clear();
                    } else {
                      Future.delayed(
                        const Duration(milliseconds: 50),
                        () => _searchFocus.requestFocus(),
                      );
                    }
                  });
                },
                onSearchChanged: (v) => setState(() => _searchQuery = v),
                onRefresh: fetchStadiums,
              ),

              if (!isLoading) ...[
                // Stats row
                _StatsRow(
                  total: stadiums.length,
                  active: _activeCount,
                  slots: _totalSlots,
                ),

                const SizedBox(height: 4),

                // Day filter chips
                _DayFilterRow(
                  days: _days,
                  selected: _filterDay,
                  onSelect: (d) {
                    setState(() => _filterDay = d);
                    HapticFeedback.selectionClick();
                  },
                ),

                const SizedBox(height: 4),
              ],

              // Body
              Expanded(child: _buildBody()),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildBody() {
    if (isLoading) return const _SkeletonList();

    final list = _filtered;

    if (list.isEmpty) {
      return _EmptyState(
        isSearch: _searchQuery.isNotEmpty,
        isFilter: _filterDay != 'All',
        onReset: () => setState(() {
          _filterDay = 'All';
          _searchQuery = '';
          _searchCtrl.clear();
          _searchActive = false;
        }),
      );
    }

    return RefreshIndicator(
      color: _cyan,
      backgroundColor: _surface,
      onRefresh: fetchStadiums,
      child: ListView.builder(
        padding: const EdgeInsets.fromLTRB(16, 8, 16, 100),
        itemCount: list.length,
        itemBuilder: (context, index) {
          final stadium = list[index];
          final delay = index * 0.06;

          return AnimatedBuilder(
            animation: _listAnim,
            builder: (_, child) {
              final t = (_listAnim.value - delay).clamp(0.0, 1.0);
              final curved = Curves.easeOutCubic.transform(t);
              return Opacity(
                opacity: curved,
                child: Transform.translate(
                  offset: Offset(0, 28 * (1 - curved)),
                  child: child,
                ),
              );
            },
            child: _AvailabilityStadiumCard(
              stadium: stadium,
              highlightDay: _filterDay != 'All' ? _dayFull[_filterDay] : null,
              onEdit: () => Get.offNamed(
                '/editAvailability',
                arguments: [stadium],
              ),
              onAdd: () => Get.offNamed(
                '/addAvailability',
                arguments: [stadium],
              ),
            ),
          );
        },
      ),
    );
  }

  Widget _buildFab() {
    return Container(
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(16),
        gradient: const LinearGradient(
          colors: [_cyan, Color(0xFF0095AA)],
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
        ),
        boxShadow: [
          BoxShadow(
            color: _cyan.withOpacity(0.4),
            blurRadius: 20,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          borderRadius: BorderRadius.circular(16),
          onTap: () {
            HapticFeedback.mediumImpact();
            // navigate to add availability
          },
          child: const Padding(
            padding: EdgeInsets.symmetric(horizontal: 20, vertical: 14),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(Icons.add_rounded, color: Colors.black, size: 20),
                SizedBox(width: 8),
                Text(
                  'Add Slot',
                  style: TextStyle(
                    color: Colors.black,
                    fontSize: 13,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -0.2,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// TOP BAR
// ─────────────────────────────────────────────────────────────────────────────

class _TopBar extends StatelessWidget {
  final bool searchActive;
  final TextEditingController searchCtrl;
  final FocusNode searchFocus;
  final VoidCallback onSearchToggle;
  final void Function(String) onSearchChanged;
  final VoidCallback onRefresh;

  const _TopBar({
    required this.searchActive,
    required this.searchCtrl,
    required this.searchFocus,
    required this.onSearchToggle,
    required this.onSearchChanged,
    required this.onRefresh,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
      child: Row(
        children: [
          GestureDetector(
            onTap: () => Navigator.pop(context),
            child: Container(
              width: 40, height: 40,
              decoration: BoxDecoration(
                color: _surface,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: Colors.white.withOpacity(0.07)),
              ),
              child: Icon(Icons.arrow_back_ios_new_rounded,
                  color: Colors.white.withOpacity(0.65), size: 16),
            ),
          ),
          const SizedBox(width: 12),

          Expanded(
            child: AnimatedSwitcher(
              duration: const Duration(milliseconds: 220),
              child: searchActive
                  ? _SearchField(
                      controller: searchCtrl,
                      focusNode: searchFocus,
                      onChanged: onSearchChanged,
                    )
                  : Column(
                      key: const ValueKey('title'),
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const Text(
                          'Availability',
                          style: TextStyle(
                            color: Colors.white,
                            fontSize: 20,
                            fontWeight: FontWeight.w800,
                            letterSpacing: -0.6,
                          ),
                        ),
                        Text(
                          'Manage stadium schedules',
                          style: TextStyle(
                            color: Colors.white.withOpacity(0.32),
                            fontSize: 11,
                          ),
                        ),
                      ],
                    ),
            ),
          ),

          const SizedBox(width: 8),

          // Search toggle
          GestureDetector(
            onTap: onSearchToggle,
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 200),
              width: 38, height: 38,
              decoration: BoxDecoration(
                color: searchActive
                    ? _cyan.withOpacity(0.15)
                    : _surface,
                borderRadius: BorderRadius.circular(11),
                border: Border.all(
                  color: searchActive
                      ? _cyan.withOpacity(0.4)
                      : Colors.white.withOpacity(0.07),
                ),
              ),
              child: Icon(
                searchActive ? Icons.close_rounded : Icons.search_rounded,
                color: searchActive ? _cyan : Colors.white.withOpacity(0.55),
                size: 18,
              ),
            ),
          ),

          const SizedBox(width: 8),

          // Refresh
          GestureDetector(
            onTap: onRefresh,
            child: Container(
              width: 38, height: 38,
              decoration: BoxDecoration(
                color: _green.withOpacity(0.1),
                borderRadius: BorderRadius.circular(11),
                border: Border.all(color: _green.withOpacity(0.25)),
              ),
              child: const Icon(Icons.refresh_rounded, color: _green, size: 18),
            ),
          ),
        ],
      ),
    );
  }
}

class _SearchField extends StatelessWidget {
  final TextEditingController controller;
  final FocusNode focusNode;
  final void Function(String) onChanged;

  const _SearchField({
    required this.controller,
    required this.focusNode,
    required this.onChanged,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      key: const ValueKey('search'),
      height: 40,
      decoration: BoxDecoration(
        color: _surface,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: _cyan.withOpacity(0.3)),
      ),
      child: TextField(
        controller: controller,
        focusNode: focusNode,
        onChanged: onChanged,
        style: const TextStyle(color: Colors.white, fontSize: 13),
        decoration: InputDecoration(
          hintText: 'Search stadiums...',
          hintStyle: TextStyle(
              color: Colors.white.withOpacity(0.25), fontSize: 13),
          prefixIcon: Icon(Icons.search_rounded,
              color: _cyan.withOpacity(0.6), size: 16),
          border: InputBorder.none,
          contentPadding:
              const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
        ),
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// STATS ROW
// ─────────────────────────────────────────────────────────────────────────────

class _StatsRow extends StatelessWidget {
  final int total, active, slots;
  const _StatsRow({required this.total, required this.active, required this.slots});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16),
      child: Row(
        children: [
          _StatPill(
              icon: Icons.stadium_rounded,
              label: 'Stadiums',
              value: '$total',
              color: _cyan),
          const SizedBox(width: 8),
          _StatPill(
              icon: Icons.check_circle_rounded,
              label: 'Active',
              value: '$active',
              color: _green),
          const SizedBox(width: 8),
          _StatPill(
              icon: Icons.schedule_rounded,
              label: 'Total Slots',
              value: '$slots',
              color: _purple),
        ],
      ),
    );
  }
}

class _StatPill extends StatelessWidget {
  final IconData icon;
  final String label, value;
  final Color color;

  const _StatPill({
    required this.icon,
    required this.label,
    required this.value,
    required this.color,
  });

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
        decoration: BoxDecoration(
          color: _card,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: color.withOpacity(0.15)),
        ),
        child: Row(
          children: [
            Container(
              width: 28, height: 28,
              decoration: BoxDecoration(
                color: color.withOpacity(0.12),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Icon(icon, color: color, size: 14),
            ),
            const SizedBox(width: 8),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    value,
                    style: const TextStyle(
                      color: Colors.white,
                      fontSize: 15,
                      fontWeight: FontWeight.w800,
                      letterSpacing: -0.4,
                    ),
                  ),
                  Text(
                    label,
                    style: TextStyle(
                      color: Colors.white.withOpacity(0.3),
                      fontSize: 9,
                      fontWeight: FontWeight.w500,
                    ),
                    overflow: TextOverflow.ellipsis,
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

// ─────────────────────────────────────────────────────────────────────────────
// DAY FILTER CHIPS
// ─────────────────────────────────────────────────────────────────────────────

class _DayFilterRow extends StatelessWidget {
  final List<String> days;
  final String selected;
  final void Function(String) onSelect;

  const _DayFilterRow({
    required this.days,
    required this.selected,
    required this.onSelect,
  });

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      height: 42,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 16),
        separatorBuilder: (_, __) => const SizedBox(width: 6),
        itemCount: days.length,
        itemBuilder: (_, i) {
          final day = days[i];
          final sel = selected == day;
          // Weekend highlight
          final isWeekend = day == 'Sat' || day == 'Sun';
          final accent = day == 'All'
              ? _cyan
              : isWeekend
                  ? _orange
                  : _purple;

          return GestureDetector(
            onTap: () => onSelect(day),
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 180),
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
              decoration: BoxDecoration(
                color: sel ? accent.withOpacity(0.15) : _surface,
                borderRadius: BorderRadius.circular(22),
                border: Border.all(
                  color: sel
                      ? accent.withOpacity(0.5)
                      : Colors.white.withOpacity(0.06),
                ),
              ),
              child: Text(
                day,
                style: TextStyle(
                  color: sel ? accent : Colors.white.withOpacity(0.38),
                  fontSize: 12,
                  fontWeight:
                      sel ? FontWeight.w700 : FontWeight.w400,
                  letterSpacing: sel ? 0.2 : 0,
                ),
              ),
            ),
          );
        },
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// AVAILABILITY STADIUM CARD
// ─────────────────────────────────────────────────────────────────────────────

class _AvailabilityStadiumCard extends StatefulWidget {
  final Map stadium;
  final String? highlightDay;
  final VoidCallback onEdit;
  final VoidCallback onAdd;

  const _AvailabilityStadiumCard({
    required this.stadium,
    required this.onEdit,
    required this.onAdd,
    this.highlightDay,
  });

  @override
  State<_AvailabilityStadiumCard> createState() =>
      _AvailabilityStadiumCardState();
}

class _AvailabilityStadiumCardState
    extends State<_AvailabilityStadiumCard> {
  bool _expanded = false;
  bool _pressed = false;

  List get _availability {
    final av = widget.stadium['availability'];
    if (av is List) return av;
    return [];
  }

  bool get _isActive => widget.stadium['is_active'] == true;

  // Color per day of week
  Color _dayColor(String day) {
    final d = day.toLowerCase();
    if (d == 'saturday' || d == 'sunday') return _orange;
    if (d == 'friday') return _yellow;
    return _purple;
  }

  // Hours open
  String _hoursLabel(Map av) {
    String open = (av['openTime'] ?? av['open'] ?? '').toString();
    String close = (av['closeTime'] ?? av['close'] ?? '').toString();
    if (open.length > 5) open = open.substring(0, 5);
    if (close.length > 5) close = close.substring(0, 5);
    if (open.isEmpty) return '—';
    return '$open – $close';
  }

  // Duration in hours
  String _duration(Map av) {
    try {
      String open = (av['openTime'] ?? av['open'] ?? '').toString();
      String close = (av['closeTime'] ?? av['close'] ?? '').toString();
      final o = open.split(':');
      final c = close.split(':');
      final oMins = int.parse(o[0]) * 60 + int.parse(o[1]);
      final cMins = int.parse(c[0]) * 60 + int.parse(c[1]);
      final diff = cMins - oMins;
      if (diff <= 0) return '';
      final h = diff ~/ 60;
      final m = diff % 60;
      return m == 0 ? '${h}h' : '${h}h ${m}m';
    } catch (_) {
      return '';
    }
  }

  @override
  Widget build(BuildContext context) {
    final avail = _availability;
    final slotCount = avail.length;

    return GestureDetector(
      onTapDown: (_) => setState(() => _pressed = true),
      onTapUp: (_) => setState(() => _pressed = false),
      onTapCancel: () => setState(() => _pressed = false),
      onTap: () => setState(() => _expanded = !_expanded),
      child: AnimatedScale(
        scale: _pressed ? 0.985 : 1.0,
        duration: const Duration(milliseconds: 100),
        child: Container(
          margin: const EdgeInsets.only(bottom: 14),
          decoration: BoxDecoration(
            color: _card,
            borderRadius: BorderRadius.circular(20),
            border: Border.all(
              color: _isActive
                  ? _green.withOpacity(0.15)
                  : Colors.white.withOpacity(0.06),
            ),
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
              // ── Card Header ─────────────────────────────────────
              _CardHeader(
                stadium: widget.stadium,
                slotCount: slotCount,
                isExpanded: _expanded,
                isActive: _isActive,
                onAdd: widget.onAdd,
                onEdit: widget.onEdit,
              ),

              // ── Expanded slots ───────────────────────────────────
              AnimatedSize(
                duration: const Duration(milliseconds: 280),
                curve: Curves.easeInOutCubic,
                child: _expanded
                    ? _SlotsPanel(
                        availability: avail,
                        highlightDay: widget.highlightDay,
                        dayColor: _dayColor,
                        hoursLabel: _hoursLabel,
                        duration: _duration,
                        onEdit: widget.onEdit,
                      )
                    : const SizedBox.shrink(),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// CARD HEADER
// ─────────────────────────────────────────────────────────────────────────────

class _CardHeader extends StatelessWidget {
  final Map stadium;
  final int slotCount;
  final bool isExpanded, isActive;
  final VoidCallback onAdd, onEdit;

  const _CardHeader({
    required this.stadium,
    required this.slotCount,
    required this.isExpanded,
    required this.isActive,
    required this.onAdd,
    required this.onEdit,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(16),
      child: Row(
        children: [
          // Stadium icon + active indicator
          Stack(
            clipBehavior: Clip.none,
            children: [
              Container(
                width: 46, height: 46,
                decoration: BoxDecoration(
                  color: isActive
                      ? _green.withOpacity(0.1)
                      : _surface,
                  borderRadius: BorderRadius.circular(13),
                  border: Border.all(
                    color: isActive
                        ? _green.withOpacity(0.3)
                        : Colors.white.withOpacity(0.08),
                  ),
                ),
                child: Icon(
                  Icons.stadium_rounded,
                  color: isActive ? _green : Colors.white.withOpacity(0.3),
                  size: 22,
                ),
              ),
              Positioned(
                bottom: -2, right: -2,
                child: Container(
                  width: 12, height: 12,
                  decoration: BoxDecoration(
                    color: isActive ? _green : _red,
                    shape: BoxShape.circle,
                    border: Border.all(color: _card, width: 2),
                    boxShadow: [
                      BoxShadow(
                        color: (isActive ? _green : _red).withOpacity(0.4),
                        blurRadius: 6,
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),

          const SizedBox(width: 12),

          // Name + location
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  stadium['name'] ?? 'Unnamed',
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 14,
                    fontWeight: FontWeight.w700,
                    letterSpacing: -0.3,
                  ),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
                const SizedBox(height: 3),
                Row(
                  children: [
                    Icon(Icons.place_rounded,
                        color: _cyan.withOpacity(0.7), size: 11),
                    const SizedBox(width: 3),
                    Flexible(
                      child: Text(
                        stadium['location'] ?? '—',
                        style: TextStyle(
                          color: Colors.white.withOpacity(0.38),
                          fontSize: 11,
                        ),
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                    const SizedBox(width: 8),
                    // Slot count pill
                    Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 7, vertical: 2),
                      decoration: BoxDecoration(
                        color: _purple.withOpacity(0.12),
                        borderRadius: BorderRadius.circular(8),
                        border: Border.all(
                            color: _purple.withOpacity(0.25)),
                      ),
                      child: Text(
                        '$slotCount slot${slotCount != 1 ? 's' : ''}',
                        style: const TextStyle(
                          color: _purple,
                          fontSize: 9,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ],
                ),
              ],
            ),
          ),

          const SizedBox(width: 8),

          // Action buttons
          _ActionBtn(
            icon: Icons.add_rounded,
            color: _cyan,
            onTap: onAdd,
            tooltip: 'Add slot',
          ),
          const SizedBox(width: 6),
          _ActionBtn(
            icon: isExpanded
                ? Icons.keyboard_arrow_up_rounded
                : Icons.keyboard_arrow_down_rounded,
            color: Colors.white.withOpacity(0.3),
            onTap: () {},
            tooltip: isExpanded ? 'Collapse' : 'Expand',
          ),
        ],
      ),
    );
  }
}

class _ActionBtn extends StatelessWidget {
  final IconData icon;
  final Color color;
  final VoidCallback onTap;
  final String tooltip;

  const _ActionBtn({
    required this.icon,
    required this.color,
    required this.onTap,
    required this.tooltip,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: () {
        HapticFeedback.lightImpact();
        onTap();
      },
      child: Container(
        width: 32, height: 32,
        decoration: BoxDecoration(
          color: color.withOpacity(0.1),
          borderRadius: BorderRadius.circular(9),
          border: Border.all(color: color.withOpacity(0.25)),
        ),
        child: Icon(icon, color: color, size: 16),
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// SLOTS PANEL (expanded)
// ─────────────────────────────────────────────────────────────────────────────

class _SlotsPanel extends StatelessWidget {
  final List availability;
  final String? highlightDay;
  final Color Function(String) dayColor;
  final String Function(Map) hoursLabel;
  final String Function(Map) duration;
  final VoidCallback onEdit;

  const _SlotsPanel({
    required this.availability,
    required this.highlightDay,
    required this.dayColor,
    required this.hoursLabel,
    required this.duration,
    required this.onEdit,
  });

  @override
  Widget build(BuildContext context) {
    if (availability.isEmpty) {
      return Container(
        margin: const EdgeInsets.fromLTRB(16, 0, 16, 16),
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: _surface,
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: Colors.white.withOpacity(0.05)),
        ),
        child: Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.event_busy_rounded,
                color: Colors.white.withOpacity(0.2), size: 18),
            const SizedBox(width: 8),
            Text(
              'No availability slots added',
              style: TextStyle(
                color: Colors.white.withOpacity(0.3),
                fontSize: 12,
              ),
            ),
          ],
        ),
      );
    }

    return Container(
      margin: const EdgeInsets.fromLTRB(12, 0, 12, 12),
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: _bg,
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: Colors.white.withOpacity(0.05)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Header row
          Padding(
            padding: const EdgeInsets.only(bottom: 10),
            child: Row(
              children: [
                Icon(Icons.schedule_rounded,
                    color: Colors.white.withOpacity(0.22), size: 12),
                const SizedBox(width: 6),
                Text(
                  'WEEKLY SCHEDULE',
                  style: TextStyle(
                    color: Colors.white.withOpacity(0.22),
                    fontSize: 9,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 1.5,
                  ),
                ),
                const Spacer(),
                GestureDetector(
                  onTap: onEdit,
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                        horizontal: 8, vertical: 3),
                    decoration: BoxDecoration(
                      color: _yellow.withOpacity(0.1),
                      borderRadius: BorderRadius.circular(8),
                      border: Border.all(color: _yellow.withOpacity(0.3)),
                    ),
                    child: Row(
                      children: const [
                        Icon(Icons.edit_rounded, color: _yellow, size: 10),
                        SizedBox(width: 4),
                        Text(
                          'Edit All',
                          style: TextStyle(
                            color: _yellow,
                            fontSize: 9,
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

          // Slot rows
          ...availability.map((av) {
            final day = (av['day'] ?? '').toString();
            final isHighlighted = highlightDay != null &&
                day.toLowerCase() == highlightDay!.toLowerCase();
            final color = dayColor(day);
            final dur = duration(av as Map);

            return Container(
              margin: const EdgeInsets.only(bottom: 8),
              padding: const EdgeInsets.all(12),
              decoration: BoxDecoration(
                color: isHighlighted
                    ? color.withOpacity(0.08)
                    : _surface,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(
                  color: isHighlighted
                      ? color.withOpacity(0.35)
                      : Colors.white.withOpacity(0.05),
                  width: isHighlighted ? 1.2 : 1,
                ),
              ),
              child: Row(
                children: [
                  // Day pill
                  Container(
                    width: 42, height: 42,
                    decoration: BoxDecoration(
                      color: color.withOpacity(0.12),
                      borderRadius: BorderRadius.circular(11),
                    ),
                    child: Center(
                      child: Text(
                        day.length >= 3
                            ? day.substring(0, 3).toUpperCase()
                            : day.toUpperCase(),
                        style: TextStyle(
                          color: color,
                          fontSize: 10,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 0.5,
                        ),
                      ),
                    ),
                  ),

                  const SizedBox(width: 12),

                  // Time
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          hoursLabel(av),
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 13,
                            fontWeight: FontWeight.w700,
                            letterSpacing: -0.2,
                          ),
                        ),
                        if (dur.isNotEmpty)
                          Text(
                            '$dur open',
                            style: TextStyle(
                              color: Colors.white.withOpacity(0.32),
                              fontSize: 10,
                            ),
                          ),
                      ],
                    ),
                  ),

                  // Time bar visual
                  _TimeBar(av: av),

                  const SizedBox(width: 10),

                  // Delete
                  GestureDetector(
                    onTap: () => HapticFeedback.lightImpact(),
                    child: Container(
                      width: 28, height: 28,
                      decoration: BoxDecoration(
                        color: _red.withOpacity(0.08),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Icon(Icons.delete_outline_rounded,
                          color: _red.withOpacity(0.6), size: 14),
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
}

// ─────────────────────────────────────────────────────────────────────────────
// TIME BAR — visual mini timeline
// ─────────────────────────────────────────────────────────────────────────────

class _TimeBar extends StatelessWidget {
  final Map av;
  const _TimeBar({required this.av});

  double _frac(String t) {
    try {
      final parts = t.split(':');
      final mins = int.parse(parts[0]) * 60 + int.parse(parts[1]);
      return mins / (24 * 60);
    } catch (_) {
      return 0;
    }
  }

  @override
  Widget build(BuildContext context) {
    final openStr = (av['openTime'] ?? av['open'] ?? '').toString();
    final closeStr = (av['closeTime'] ?? av['close'] ?? '').toString();
    final start = _frac(openStr);
    final end = _frac(closeStr);
    final width = 56.0;

    return SizedBox(
      width: width,
      height: 20,
      child: Stack(
        children: [
          // Track
          Positioned.fill(
            child: Container(
              decoration: BoxDecoration(
                color: Colors.white.withOpacity(0.05),
                borderRadius: BorderRadius.circular(10),
              ),
            ),
          ),
          // Fill
          Positioned(
            left: width * start,
            width: (width * (end - start)).clamp(4.0, width),
            top: 0, bottom: 0,
            child: Container(
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  colors: [_purple, _cyan],
                ),
                borderRadius: BorderRadius.circular(10),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// SKELETON LOADING
// ─────────────────────────────────────────────────────────────────────────────

class _SkeletonList extends StatelessWidget {
  const _SkeletonList();

  @override
  Widget build(BuildContext context) {
    return ListView.builder(
      padding: const EdgeInsets.fromLTRB(16, 8, 16, 24),
      itemCount: 5,
      itemBuilder: (_, __) => const _SkeletonCard(),
    );
  }
}

class _SkeletonCard extends StatefulWidget {
  const _SkeletonCard();

  @override
  State<_SkeletonCard> createState() => _SkeletonCardState();
}

class _SkeletonCardState extends State<_SkeletonCard>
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
        Widget box(double w, double h, {double r = 8}) => Container(
              width: w, height: h,
              margin: const EdgeInsets.only(bottom: 2),
              decoration: BoxDecoration(
                color: Colors.white.withOpacity(op),
                borderRadius: BorderRadius.circular(r),
              ),
            );
        return Container(
          margin: const EdgeInsets.only(bottom: 14),
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: _card,
            borderRadius: BorderRadius.circular(20),
          ),
          child: Row(
            children: [
              box(46, 46, r: 13),
              const SizedBox(width: 12),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    box(120, 12, r: 6),
                    const SizedBox(height: 6),
                    box(80, 9, r: 5),
                  ],
                ),
              ),
              box(32, 32, r: 9),
            ],
          ),
        );
      },
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// EMPTY STATE
// ─────────────────────────────────────────────────────────────────────────────

class _EmptyState extends StatelessWidget {
  final bool isSearch, isFilter;
  final VoidCallback onReset;

  const _EmptyState({
    required this.isSearch,
    required this.isFilter,
    required this.onReset,
  });

  @override
  Widget build(BuildContext context) {
    final isFiltered = isSearch || isFilter;
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 68, height: 68,
              decoration: BoxDecoration(
                color: _purple.withOpacity(0.08),
                shape: BoxShape.circle,
                border: Border.all(color: _purple.withOpacity(0.2)),
              ),
              child: Icon(
                isFiltered
                    ? Icons.filter_list_off_rounded
                    : Icons.event_busy_rounded,
                color: _purple,
                size: 30,
              ),
            ),
            const SizedBox(height: 16),
            Text(
              isFiltered ? 'No matches found' : 'No stadiums yet',
              style: const TextStyle(
                color: Colors.white,
                fontSize: 15,
                fontWeight: FontWeight.w700,
              ),
            ),
            const SizedBox(height: 6),
            Text(
              isFiltered
                  ? 'Try adjusting your search or filter'
                  : 'Add stadiums to manage availability',
              style: TextStyle(
                color: Colors.white.withOpacity(0.32),
                fontSize: 12,
              ),
              textAlign: TextAlign.center,
            ),
            if (isFiltered) ...[
              const SizedBox(height: 20),
              GestureDetector(
                onTap: onReset,
                child: Container(
                  padding: const EdgeInsets.symmetric(
                      horizontal: 20, vertical: 10),
                  decoration: BoxDecoration(
                    color: _purple.withOpacity(0.1),
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: _purple.withOpacity(0.35)),
                  ),
                  child: const Text(
                    'Clear filters',
                    style: TextStyle(
                      color: _purple,
                      fontWeight: FontWeight.w700,
                      fontSize: 13,
                    ),
                  ),
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}