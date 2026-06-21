import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:get/get.dart';
import 'package:stadiumreservationsystem/controllers/superAdminStadiumControllers.dart';

// ─────────────────────────────────────────────────────────────────────────────
// MAIN PAGE
// ─────────────────────────────────────────────────────────────────────────────

class ShowStadiums extends StatefulWidget {
  const ShowStadiums({super.key});

  @override
  State<ShowStadiums> createState() => _ShowStadiumsState();
}
 final Superadminstadiumcontrollers superController =
      Get.find<Superadminstadiumcontrollers>();

class _ShowStadiumsState extends State<ShowStadiums>
    with SingleTickerProviderStateMixin {
 
  List? data;
  bool isLoading = true;
  String? errorText;
  String _filter = 'All';
  late AnimationController _listAnimController;
  @override
  void initState() {
    super.initState();
    _listAnimController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 600),
    );
    getData();
  }

  @override
  void dispose() {
    _listAnimController.dispose();
    super.dispose();
  }

  Future<void> getData() async {
    setState(() {
      isLoading = true;
      errorText = null;
    });
    try {
      final result = await superController.showStadiums();
      setState(() {
        data = result;
        isLoading = false;
      });
      _listAnimController.forward(from: 0);
    } catch (e) {
      setState(() {
        errorText = e.toString();
        isLoading = false;
      });
    }
  }

  List get _filtered {
    if (data == null) return [];
    if (_filter == 'Active') {
      return data!.where((s) => s['is_active'] == true).toList();
    }
    if (_filter == 'Inactive') {
      return data!.where((s) => s['is_active'] != true).toList();
    }
    return data!;
  }

  int get _activeCount =>
      data?.where((s) => s['is_active'] == true).length ?? 0;
  int get _inactiveCount =>
      data?.where((s) => s['is_active'] != true).length ?? 0;

  @override
  Widget build(BuildContext context) {
    return AnnotatedRegion<SystemUiOverlayStyle>(
      value: SystemUiOverlayStyle.light,
      child: Scaffold(
        backgroundColor: const Color(0xFF070D14),
        body: SafeArea(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              _TopBar(onRefresh: getData),
              if (!isLoading && data != null)
                _SummaryRow(
                  total: data!.length,
                  active: _activeCount,
                  inactive: _inactiveCount,
                  filter: _filter,
                  onFilterChanged: (f) {
                    setState(() => _filter = f);
                    HapticFeedback.selectionClick();
                  },
                ),
              const SizedBox(height: 8),
              Expanded(child: _buildBody()),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildBody() {
    if (isLoading) return const _LoadingState();
    if (errorText != null) {
      return _ErrorState(error: errorText!, onRetry: getData);
    }
    if (_filtered.isEmpty) return _EmptyState(filter: _filter);

    return RefreshIndicator(
      color: const Color(0xFF69FF47),
      backgroundColor: const Color(0xFF0F1923),
      onRefresh: getData,
      child: ListView.builder(
        padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
        itemCount: _filtered.length,
        itemBuilder: (context, index) {
          final stadium = _filtered[index];
          final delay = index * 0.07;

          return AnimatedBuilder(
            animation: _listAnimController,
            builder: (context, child) {
              final t = (_listAnimController.value - delay).clamp(0.0, 1.0);
              final curved = Curves.easeOutCubic.transform(t.clamp(0.0, 1.0));
              return Opacity(
                opacity: curved,
                child: Transform.translate(
                  offset: Offset(0, 24 * (1 - curved)),
                  child: child,
                ),
              );
            },
            child: _StadiumCard(
              stadium: stadium,
              onTap: () => Get.offNamed("/editStadium", arguments: [stadium]),
            ),
          );
        },
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// TOP BAR
// ─────────────────────────────────────────────────────────────────────────────

class _TopBar extends StatelessWidget {
  final VoidCallback onRefresh;
  const _TopBar({required this.onRefresh});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
      child: Row(
        children: [
          GestureDetector(
            onTap: () => Navigator.pop(context),
            child: Container(
              width: 40,
              height: 40,
              decoration: BoxDecoration(
                color: const Color(0xFF0F1923),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: Colors.white.withOpacity(0.08)),
              ),
              child: Icon(
                Icons.arrow_back_ios_new_rounded,
                color: Colors.white.withOpacity(0.7),
                size: 16,
              ),
            ),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Stadiums',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 20,
                    fontWeight: FontWeight.w800,
                    letterSpacing: -0.6,
                  ),
                ),
                Text(
                  'Stadium Management',
                  style: TextStyle(
                    color: Colors.white.withOpacity(0.35),
                    fontSize: 11,
                  ),
                ),
              ],
            ),
          ),
          GestureDetector(
            onTap: onRefresh,
            child: Container(
              width: 40,
              height: 40,
              decoration: BoxDecoration(
                color: const Color(0xFF69FF47).withOpacity(0.1),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(
                  color: const Color(0xFF69FF47).withOpacity(0.3),
                ),
              ),
              child: const Icon(
                Icons.refresh_rounded,
                color: Color(0xFF69FF47),
                size: 20,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// FILTER / SUMMARY ROW
// ─────────────────────────────────────────────────────────────────────────────

class _SummaryRow extends StatelessWidget {
  final int total, active, inactive;
  final String filter;
  final void Function(String) onFilterChanged;

  const _SummaryRow({
    required this.total,
    required this.active,
    required this.inactive,
    required this.filter,
    required this.onFilterChanged,
  });

  @override
  Widget build(BuildContext context) {
    final chips = [
      {'label': 'All', 'count': total, 'color': const Color(0xFF00E5FF)},
      {'label': 'Active', 'count': active, 'color': const Color(0xFF69FF47)},
      {
        'label': 'Inactive',
        'count': inactive,
        'color': const Color(0xFFFF5252),
      },
    ];

    return SizedBox(
      height: 44,
      child: ListView.separated(
        scrollDirection: Axis.horizontal,
        padding: const EdgeInsets.symmetric(horizontal: 16),
        separatorBuilder: (_, __) => const SizedBox(width: 8),
        itemCount: chips.length,
        itemBuilder: (_, i) {
          final label = chips[i]['label'] as String;
          final count = chips[i]['count'] as int;
          final color = chips[i]['color'] as Color;
          final selected = filter == label;

          return GestureDetector(
            onTap: () => onFilterChanged(label),
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 200),
              padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
              decoration: BoxDecoration(
                color: selected
                    ? color.withOpacity(0.15)
                    : const Color(0xFF0F1923),
                borderRadius: BorderRadius.circular(22),
                border: Border.all(
                  color: selected
                      ? color.withOpacity(0.5)
                      : Colors.white.withOpacity(0.06),
                ),
              ),
              child: Row(
                children: [
                  if (selected)
                    Container(
                      width: 6,
                      height: 6,
                      margin: const EdgeInsets.only(right: 6),
                      decoration: BoxDecoration(
                        color: color,
                        shape: BoxShape.circle,
                      ),
                    ),
                  Text(
                    label,
                    style: TextStyle(
                      color: selected ? color : Colors.white.withOpacity(0.4),
                      fontSize: 12,
                      fontWeight: selected ? FontWeight.w700 : FontWeight.w400,
                    ),
                  ),
                  const SizedBox(width: 6),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 6,
                      vertical: 1,
                    ),
                    decoration: BoxDecoration(
                      color: selected
                          ? color.withOpacity(0.2)
                          : Colors.white.withOpacity(0.06),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Text(
                      '$count',
                      style: TextStyle(
                        color: selected ? color : Colors.white.withOpacity(0.3),
                        fontSize: 10,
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
}

// ─────────────────────────────────────────────────────────────────────────────
// STADIUM CARD
// ─────────────────────────────────────────────────────────────────────────────

class _StadiumCard extends StatefulWidget {
  final Map stadium;
  final VoidCallback onTap;

  const _StadiumCard({required this.stadium, required this.onTap});

  @override
  State<_StadiumCard> createState() => _StadiumCardState();
}

class _StadiumCardState extends State<_StadiumCard> {
  bool _pressed = false;

  String? get _imageUrl {
    final images = widget.stadium['images'];
    if (images != null && images is List && images.isNotEmpty) {
      return superController.getStadiumImage(images[0]);
    }
    return null;
  }



  bool get _isActive => widget.stadium['is_active'] == true;

  double get _rating {
    final r = widget.stadium['rating'];
    if (r == null) return 0.0;
    return double.tryParse(r.toString()) ?? 0.0;
  }

  double get _price {
    final p = widget.stadium['price_per_hour'];
    if (p == null) return 0.0;
    return double.tryParse(p.toString()) ?? 0.0;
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
        duration: const Duration(milliseconds: 120),
        child: Container(
          margin: const EdgeInsets.only(bottom: 16),
          decoration: BoxDecoration(
            color: const Color(0xFF0A1420),
            borderRadius: BorderRadius.circular(20),
            border: Border.all(
              color: _isActive
                  ? const Color(0xFF69FF47).withOpacity(0.15)
                  : Colors.white.withOpacity(0.06),
            ),
            boxShadow: [
              BoxShadow(
                color: Colors.black.withOpacity(0.3),
                blurRadius: 16,
                offset: const Offset(0, 6),
              ),
              if (_isActive)
                BoxShadow(
                  color: const Color(0xFF69FF47).withOpacity(0.04),
                  blurRadius: 20,
                ),
            ],
          ),
          child: Column(
            children: [
              // Image hero
              _CardImage(imageUrl: _imageUrl, isActive: _isActive),

              // Content
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 14, 16, 16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    // Name + edit button
                    Row(
                      children: [
                        Expanded(
                          child: Text(
                            widget.stadium['name'] ?? 'Unnamed',
                            style: const TextStyle(
                              color: Colors.white,
                              fontSize: 16,
                              fontWeight: FontWeight.w700,
                              letterSpacing: -0.4,
                            ),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ),
                        Container(
                          width: 32,
                          height: 32,
                          decoration: BoxDecoration(
                            color: const Color(0xFF69FF47).withOpacity(0.1),
                            borderRadius: BorderRadius.circular(9),
                          ),
                          child: const Icon(
                            Icons.edit_rounded,
                            color: Color(0xFF69FF47),
                            size: 15,
                          ),
                        ),
                      ],
                    ),

                    const SizedBox(height: 6),

                    if ((widget.stadium['description'] ?? '')
                        .toString()
                        .isNotEmpty)
                      Text(
                        widget.stadium['description'],
                        style: TextStyle(
                          color: Colors.white.withOpacity(0.4),
                          fontSize: 12,
                          height: 1.4,
                        ),
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                      ),

                    const SizedBox(height: 14),

                    // Info chips
                    Wrap(
                      spacing: 8,
                      runSpacing: 6,
                      children: [
                        _InfoChip(
                          icon: Icons.place_rounded,
                          label: widget.stadium['location'] ?? '—',
                          color: const Color(0xFF00E5FF),
                        ),
                        _InfoChip(
                          icon: Icons.attach_money_rounded,
                          label: '\$${_price.toStringAsFixed(0)}/hr',
                          color: const Color(0xFFFFD600),
                        ),
                        _InfoChip(
                          icon: Icons.star_rounded,
                          label: _rating.toStringAsFixed(1),
                          color: const Color(0xFFFF6B35),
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
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// CARD IMAGE WITH OVERLAYS
// ─────────────────────────────────────────────────────────────────────────────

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
            height: 160,
            width: double.infinity,
            child: imageUrl != null
                ? Image.network(
                    imageUrl!,
                    fit: BoxFit.cover,
                    errorBuilder: (_, __, ___) => _ImagePlaceholder(),
                    loadingBuilder: (_, child, progress) =>
                        progress == null ? child : _ImagePlaceholder(),
                  )
                : _ImagePlaceholder(),
          ),

          // Bottom gradient
          Positioned.fill(
            child: DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [
                    Colors.transparent,
                    const Color(0xFF0A1420).withOpacity(0.85),
                  ],
                  stops: const [0.4, 1.0],
                ),
              ),
            ),
          ),

          // Status badge
          Positioned(
            top: 12,
            right: 12,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
              decoration: BoxDecoration(
                color: isActive
                    ? const Color(0xFF69FF47).withOpacity(0.15)
                    : const Color(0xFFFF5252).withOpacity(0.15),
                borderRadius: BorderRadius.circular(20),
                border: Border.all(
                  color: isActive
                      ? const Color(0xFF69FF47).withOpacity(0.5)
                      : const Color(0xFFFF5252).withOpacity(0.5),
                ),
                boxShadow: [
                  BoxShadow(
                    color: isActive
                        ? const Color(0xFF69FF47).withOpacity(0.2)
                        : const Color(0xFFFF5252).withOpacity(0.2),
                    blurRadius: 8,
                  ),
                ],
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Container(
                    width: 6,
                    height: 6,
                    decoration: BoxDecoration(
                      color: isActive
                          ? const Color(0xFF69FF47)
                          : const Color(0xFFFF5252),
                      shape: BoxShape.circle,
                    ),
                  ),
                  const SizedBox(width: 5),
                  Text(
                    isActive ? 'Active' : 'Inactive',
                    style: TextStyle(
                      color: isActive
                          ? const Color(0xFF69FF47)
                          : const Color(0xFFFF5252),
                      fontSize: 11,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ],
              ),
            ),
          ),

          // Label badge
          Positioned(
            top: 12,
            left: 12,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
              decoration: BoxDecoration(
                color: Colors.black.withOpacity(0.5),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Text(
                'STADIUM',
                style: TextStyle(
                  color: Colors.white.withOpacity(0.5),
                  fontSize: 9,
                  fontWeight: FontWeight.w700,
                  letterSpacing: 1.2,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _ImagePlaceholder extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Container(
      height: 160,
      color: const Color(0xFF0F1923),
      child: Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(
              Icons.stadium_rounded,
              color: Colors.white.withOpacity(0.1),
              size: 48,
            ),
            const SizedBox(height: 8),
            Text(
              'No Image',
              style: TextStyle(
                color: Colors.white.withOpacity(0.15),
                fontSize: 11,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// INFO CHIP
// ─────────────────────────────────────────────────────────────────────────────

class _InfoChip extends StatelessWidget {
  final IconData icon;
  final String label;
  final Color color;

  const _InfoChip({
    required this.icon,
    required this.label,
    required this.color,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 5),
      decoration: BoxDecoration(
        color: color.withOpacity(0.08),
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: color.withOpacity(0.18)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, color: color, size: 12),
          const SizedBox(width: 4),
          Text(
            label,
            style: TextStyle(
              color: color,
              fontSize: 11,
              fontWeight: FontWeight.w600,
            ),
            maxLines: 1,
            overflow: TextOverflow.ellipsis,
          ),
        ],
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// LOADING SKELETON
// ─────────────────────────────────────────────────────────────────────────────

class _LoadingState extends StatelessWidget {
  const _LoadingState();

  @override
  Widget build(BuildContext context) {
    return ListView.builder(
      padding: const EdgeInsets.fromLTRB(16, 4, 16, 24),
      itemCount: 4,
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
      vsync: this,
      duration: const Duration(milliseconds: 1200),
    )..repeat(reverse: true);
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
        final op = 0.05 + 0.06 * _anim.value;
        return Container(
          margin: const EdgeInsets.only(bottom: 16),
          decoration: BoxDecoration(
            color: const Color(0xFF0A1420),
            borderRadius: BorderRadius.circular(20),
            border: Border.all(color: Colors.white.withOpacity(0.05)),
          ),
          child: Column(
            children: [
              Container(
                height: 160,
                decoration: BoxDecoration(
                  color: Colors.white.withOpacity(op),
                  borderRadius: const BorderRadius.vertical(
                    top: Radius.circular(20),
                  ),
                ),
              ),
              Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Container(
                      height: 14,
                      width: 160,
                      decoration: BoxDecoration(
                        color: Colors.white.withOpacity(op),
                        borderRadius: BorderRadius.circular(7),
                      ),
                    ),
                    const SizedBox(height: 8),
                    Container(
                      height: 10,
                      width: double.infinity,
                      decoration: BoxDecoration(
                        color: Colors.white.withOpacity(op * 0.7),
                        borderRadius: BorderRadius.circular(5),
                      ),
                    ),
                    const SizedBox(height: 14),
                    Row(
                      children: List.generate(
                        3,
                        (i) => Expanded(
                          child: Container(
                            height: 26,
                            margin: EdgeInsets.only(right: i < 2 ? 8 : 0),
                            decoration: BoxDecoration(
                              color: Colors.white.withOpacity(op * 0.6),
                              borderRadius: BorderRadius.circular(8),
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
        );
      },
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// ERROR STATE
// ─────────────────────────────────────────────────────────────────────────────

class _ErrorState extends StatelessWidget {
  final String error;
  final VoidCallback onRetry;
  const _ErrorState({required this.error, required this.onRetry});

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 64,
              height: 64,
              decoration: BoxDecoration(
                color: const Color(0xFFFF5252).withOpacity(0.1),
                shape: BoxShape.circle,
                border: Border.all(
                  color: const Color(0xFFFF5252).withOpacity(0.3),
                ),
              ),
              child: const Icon(
                Icons.wifi_off_rounded,
                color: Color(0xFFFF5252),
                size: 28,
              ),
            ),
            const SizedBox(height: 16),
            const Text(
              'Failed to load stadiums',
              style: TextStyle(
                color: Colors.white,
                fontSize: 15,
                fontWeight: FontWeight.w600,
              ),
            ),
            const SizedBox(height: 6),
            Text(
              error,
              style: TextStyle(
                color: Colors.white.withOpacity(0.35),
                fontSize: 12,
              ),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 20),
            GestureDetector(
              onTap: onRetry,
              child: Container(
                padding: const EdgeInsets.symmetric(
                  horizontal: 24,
                  vertical: 12,
                ),
                decoration: BoxDecoration(
                  color: const Color(0xFFFF5252).withOpacity(0.12),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(
                    color: const Color(0xFFFF5252).withOpacity(0.4),
                  ),
                ),
                child: const Text(
                  'Retry',
                  style: TextStyle(
                    color: Color(0xFFFF5252),
                    fontWeight: FontWeight.w700,
                    fontSize: 13,
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// EMPTY STATE
// ─────────────────────────────────────────────────────────────────────────────

class _EmptyState extends StatelessWidget {
  final String filter;
  const _EmptyState({required this.filter});

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(
            Icons.stadium_rounded,
            color: Colors.white.withOpacity(0.08),
            size: 72,
          ),
          const SizedBox(height: 16),
          Text(
            filter == 'All' ? 'No stadiums yet' : 'No $filter stadiums',
            style: const TextStyle(
              color: Colors.white,
              fontSize: 15,
              fontWeight: FontWeight.w600,
            ),
          ),
          const SizedBox(height: 6),
          Text(
            'Add stadiums to see them here',
            style: TextStyle(
              color: Colors.white.withOpacity(0.3),
              fontSize: 12,
            ),
          ),
        ],
      ),
    );
  }
}
