import 'package:flutter/material.dart';

/// Shows the advanced filter bottom sheet.
void showFilterSheet(
  BuildContext context, {
  required double price,
  required double distance,
  required double maxPrice,
  required List<Map<String, dynamic>> features,
  required List<Map<String, dynamic>> selectedFeatures,
  required double minRating,
  required Function(double price, double distance, double minRating,
      List<Map<String, dynamic>> features) onApply,
}) {
  showModalBottomSheet(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    builder: (_) => _FilterSheet(
      price: price,
      distance: distance,
      maxPrice: maxPrice,
      features: features,
      selectedFeatures: selectedFeatures,
      minRating: minRating,
      onApply: onApply,
    ),
  );
}

class _FilterSheet extends StatefulWidget {
  final double price;
  final double distance;
  final double maxPrice;
  final List<Map<String, dynamic>> features;
  final List<Map<String, dynamic>> selectedFeatures;
  final double minRating;
  final Function(double, double, double, List<Map<String, dynamic>>) onApply;

  const _FilterSheet({
    required this.price,
    required this.distance,
    required this.maxPrice,
    required this.features,
    required this.selectedFeatures,
    required this.minRating,
    required this.onApply,
  });

  @override
  State<_FilterSheet> createState() => _FilterSheetState();
}

class _FilterSheetState extends State<_FilterSheet> {
  late double _price;
  late double _distance;
  late double _minRating;
  late List<Map<String, dynamic>> _selected;

  @override
  void initState() {
    super.initState();
    _price = widget.price;
    _distance = widget.distance;
    _minRating = widget.minRating;
    _selected = List.from(widget.selectedFeatures);
  }

  bool _isSelected(Map<String, dynamic> f) =>
      _selected.any((s) => s['id'] == f['id']);

  void _toggle(Map<String, dynamic> f) {
    setState(() {
      if (_isSelected(f)) {
        _selected.removeWhere((s) => s['id'] == f['id']);
      } else {
        _selected.add(f);
      }
    });
  }

  void _reset() {
    setState(() {
      _price = widget.maxPrice;
      _distance = 50;
      _minRating = 0;
      _selected = [];
    });
  }

  int get _activeFilters {
    int count = 0;
    if (_price < widget.maxPrice) count++;
    if (_distance < 50) count++;
    if (_minRating > 0) count++;
    if (_selected.isNotEmpty) count++;
    return count;
  }

  static IconData _featureIcon(String? icon) {
    switch (icon) {
      case 'local_parking':
        return Icons.local_parking_rounded;
      case 'room':
        return Icons.door_sliding_rounded;
      case 'lightbulb':
        return Icons.lightbulb_rounded;
      case 'grass':
        return Icons.grass_rounded;
      case 'wifi':
        return Icons.wifi_rounded;
      case 'chair':
        return Icons.chair_rounded;
      default:
        return Icons.check_circle_outline_rounded;
    }
  }

  @override
  Widget build(BuildContext context) {
    final bottom = MediaQuery.of(context).viewInsets.bottom;
    return Container(
      padding: EdgeInsets.fromLTRB(22, 8, 22, 28 + bottom),
      constraints: BoxConstraints(
          maxHeight: MediaQuery.of(context).size.height * 0.85),
      decoration: const BoxDecoration(
        color: Color(0xFF0F1420),
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          // Handle
          Container(
            width: 38,
            height: 4,
            margin: const EdgeInsets.only(bottom: 20),
            decoration: BoxDecoration(
                color: Colors.white.withOpacity(0.12),
                borderRadius: BorderRadius.circular(4)),
          ),

          // Header
          Row(
            children: [
              const Text(
                'Filters',
                style: TextStyle(
                  color: Colors.white,
                  fontSize: 18,
                  fontFamily: 'Rajdhani',
                  fontWeight: FontWeight.w800,
                  letterSpacing: 0.3,
                ),
              ),
              if (_activeFilters > 0) ...[
                const SizedBox(width: 8),
                Container(
                  padding: const EdgeInsets.symmetric(
                      horizontal: 8, vertical: 2),
                  decoration: BoxDecoration(
                    color: const Color(0xFF00E676).withOpacity(0.15),
                    borderRadius: BorderRadius.circular(10),
                    border: Border.all(
                        color: const Color(0xFF00E676).withOpacity(0.35)),
                  ),
                  child: Text(
                    '$_activeFilters active',
                    style: const TextStyle(
                      color: Color(0xFF00E676),
                      fontSize: 10,
                      fontFamily: 'Rajdhani',
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
              ],
              const Spacer(),
              GestureDetector(
                onTap: _reset,
                child: Text(
                  'Reset all',
                  style: TextStyle(
                    color: Colors.white.withOpacity(0.4),
                    fontSize: 12,
                    fontFamily: 'Rajdhani',
                    fontWeight: FontWeight.w600,
                  ),
                ),
              ),
            ],
          ),

          const SizedBox(height: 20),

          Flexible(
            child: SingleChildScrollView(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // ── Price ────────────────────────────────────────
                  _FilterSection(
                    icon: Icons.attach_money_rounded,
                    color: const Color(0xFF00E676),
                    label: 'Max Price',
                    value: 'Up to \$${_price.toStringAsFixed(0)}/hr',
                  ),
                  const SizedBox(height: 8),
                  _StyledSlider(
                    value: _price,
                    min: 0,
                    max: widget.maxPrice,
                    color: const Color(0xFF00E676),
                    minLabel: '\$0',
                    maxLabel: '\$${widget.maxPrice.toStringAsFixed(0)}',
                    onChanged: (v) => setState(() => _price = v),
                  ),

                  const SizedBox(height: 20),

                  // ── Distance ─────────────────────────────────────
                  _FilterSection(
                    icon: Icons.near_me_rounded,
                    color: const Color(0xFF60A5FA),
                    label: 'Max Distance',
                    value: _distance >= 50
                        ? 'Any distance'
                        : '${_distance.toStringAsFixed(0)} km radius',
                  ),
                  const SizedBox(height: 8),
                  _StyledSlider(
                    value: _distance,
                    min: 1,
                    max: 50,
                    color: const Color(0xFF60A5FA),
                    minLabel: '1 km',
                    maxLabel: '50+ km',
                    onChanged: (v) => setState(() => _distance = v),
                  ),

                  const SizedBox(height: 20),

                  // ── Rating ───────────────────────────────────────
                  _FilterSection(
                    icon: Icons.star_rounded,
                    color: const Color(0xFFFBBF24),
                    label: 'Minimum Rating',
                    value: _minRating == 0
                        ? 'Any rating'
                        : '${_minRating.toStringAsFixed(1)}+ ★',
                  ),
                  const SizedBox(height: 10),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: List.generate(5, (i) {
                      final val = (i + 1).toDouble();
                      return GestureDetector(
                        onTap: () => setState(
                            () => _minRating = _minRating == val ? 0 : val),
                        child: Padding(
                          padding:
                              const EdgeInsets.symmetric(horizontal: 5),
                          child: AnimatedContainer(
                            duration: const Duration(milliseconds: 200),
                            width: 44,
                            height: 44,
                            decoration: BoxDecoration(
                              color: _minRating >= val
                                  ? const Color(0xFFFBBF24).withOpacity(0.15)
                                  : const Color(0xFF1A1F2E),
                              borderRadius: BorderRadius.circular(12),
                              border: Border.all(
                                color: _minRating >= val
                                    ? const Color(0xFFFBBF24)
                                        .withOpacity(0.5)
                                    : Colors.white.withOpacity(0.07),
                              ),
                            ),
                            child: Column(
                              mainAxisAlignment:
                                  MainAxisAlignment.center,
                              children: [
                                Icon(
                                  _minRating >= val
                                      ? Icons.star_rounded
                                      : Icons.star_outline_rounded,
                                  color: _minRating >= val
                                      ? const Color(0xFFFBBF24)
                                      : Colors.white.withOpacity(0.25),
                                  size: 18,
                                ),
                                Text(
                                  '$val',
                                  style: TextStyle(
                                    color: _minRating >= val
                                        ? const Color(0xFFFBBF24)
                                        : Colors.white.withOpacity(0.25),
                                    fontSize: 9,
                                    fontFamily: 'Rajdhani',
                                    fontWeight: FontWeight.w700,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ),
                      );
                    }),
                  ),

                  const SizedBox(height: 20),

                  // ── Features ─────────────────────────────────────
                  _FilterSection(
                    icon: Icons.tune_rounded,
                    color: const Color(0xFFA78BFA),
                    label: 'Features',
                    value: _selected.isEmpty
                        ? 'All features'
                        : '${_selected.length} selected',
                  ),
                  const SizedBox(height: 10),
                  Wrap(
                    spacing: 8,
                    runSpacing: 8,
                    children: widget.features.map((f) {
                      final sel = _isSelected(f);
                      return GestureDetector(
                        onTap: () => _toggle(f),
                        child: AnimatedContainer(
                          duration: const Duration(milliseconds: 180),
                          padding: const EdgeInsets.symmetric(
                              horizontal: 12, vertical: 8),
                          decoration: BoxDecoration(
                            color: sel
                                ? const Color(0xFFA78BFA).withOpacity(0.15)
                                : const Color(0xFF1A1F2E),
                            borderRadius: BorderRadius.circular(10),
                            border: Border.all(
                              color: sel
                                  ? const Color(0xFFA78BFA)
                                      .withOpacity(0.5)
                                  : Colors.white.withOpacity(0.07),
                              width: sel ? 1.5 : 1,
                            ),
                          ),
                          child: Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(
                                _featureIcon(f['icon']?.toString()),
                                color: sel
                                    ? const Color(0xFFA78BFA)
                                    : Colors.white.withOpacity(0.35),
                                size: 13,
                              ),
                              const SizedBox(width: 6),
                              Text(
                                (f['name'] ?? '').toString(),
                                style: TextStyle(
                                  color: sel
                                      ? const Color(0xFFA78BFA)
                                      : Colors.white.withOpacity(0.5),
                                  fontSize: 12,
                                  fontFamily: 'Rajdhani',
                                  fontWeight: sel
                                      ? FontWeight.w700
                                      : FontWeight.w400,
                                ),
                              ),
                              if (sel) ...[
                                const SizedBox(width: 5),
                                Container(
                                  width: 14,
                                  height: 14,
                                  decoration: BoxDecoration(
                                    color: const Color(0xFFA78BFA),
                                    borderRadius:
                                        BorderRadius.circular(7),
                                  ),
                                  child: const Icon(
                                      Icons.check_rounded,
                                      color: Colors.white,
                                      size: 9),
                                ),
                              ],
                            ],
                          ),
                        ),
                      );
                    }).toList(),
                  ),

                  const SizedBox(height: 28),
                ],
              ),
            ),
          ),

          // ── Apply button ──────────────────────────────────────────
          Row(
            children: [
              GestureDetector(
                onTap: () => Navigator.pop(context),
                child: Container(
                  width: 50,
                  height: 52,
                  decoration: BoxDecoration(
                    color: const Color(0xFF1A1F2E),
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(
                        color: Colors.white.withOpacity(0.08)),
                  ),
                  child: const Icon(Icons.close_rounded,
                      color: Colors.white54, size: 20),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: GestureDetector(
                  onTap: () {
                    widget.onApply(_price, _distance, _minRating, _selected);
                    Navigator.pop(context);
                  },
                  child: Container(
                    height: 52,
                    alignment: Alignment.center,
                    decoration: BoxDecoration(
                      gradient: const LinearGradient(
                        colors: [Color(0xFF00E676), Color(0xFF00BFA5)],
                      ),
                      borderRadius: BorderRadius.circular(14),
                      boxShadow: [
                        BoxShadow(
                          color: const Color(0xFF00E676).withOpacity(0.3),
                          blurRadius: 14,
                          offset: const Offset(0, 4),
                        )
                      ],
                    ),
                    child: Text(
                      _activeFilters > 0
                          ? 'Apply $_activeFilters Filter${_activeFilters > 1 ? 's' : ''}'
                          : 'Apply Filters',
                      style: const TextStyle(
                        color: Color(0xFF0D1117),
                        fontSize: 14,
                        fontFamily: 'Rajdhani',
                        fontWeight: FontWeight.w800,
                        letterSpacing: 0.5,
                      ),
                    ),
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

// Sub-widgets ──────────────────────────────────────────────────────────────

class _FilterSection extends StatelessWidget {
  final IconData icon;
  final Color color;
  final String label;
  final String value;

  const _FilterSection({
    required this.icon,
    required this.color,
    required this.label,
    required this.value,
  });

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Container(
          width: 28,
          height: 28,
          decoration: BoxDecoration(
            color: color.withOpacity(0.12),
            borderRadius: BorderRadius.circular(8),
          ),
          child: Icon(icon, color: color, size: 14),
        ),
        const SizedBox(width: 9),
        Text(
          label,
          style: const TextStyle(
            color: Colors.white,
            fontSize: 13,
            fontFamily: 'Rajdhani',
            fontWeight: FontWeight.w700,
          ),
        ),
        const Spacer(),
        Text(
          value,
          style: TextStyle(
            color: color,
            fontSize: 12,
            fontFamily: 'Rajdhani',
            fontWeight: FontWeight.w600,
          ),
        ),
      ],
    );
  }
}

class _StyledSlider extends StatelessWidget {
  final double value;
  final double min;
  final double max;
  final Color color;
  final String minLabel;
  final String maxLabel;
  final ValueChanged<double> onChanged;

  const _StyledSlider({
    required this.value,
    required this.min,
    required this.max,
    required this.color,
    required this.minLabel,
    required this.maxLabel,
    required this.onChanged,
  });

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        SliderTheme(
          data: SliderTheme.of(context).copyWith(
            activeTrackColor: color,
            inactiveTrackColor: color.withOpacity(0.12),
            thumbColor: color,
            overlayColor: color.withOpacity(0.15),
            thumbShape:
                const RoundSliderThumbShape(enabledThumbRadius: 8),
            trackHeight: 4,
          ),
          child: Slider(
            value: value,
            min: min,
            max: max,
            onChanged: onChanged,
          ),
        ),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 14),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(minLabel,
                  style: TextStyle(
                      color: Colors.white.withOpacity(0.3),
                      fontSize: 10,
                      fontFamily: 'Rajdhani')),
              Text(maxLabel,
                  style: TextStyle(
                      color: Colors.white.withOpacity(0.3),
                      fontSize: 10,
                      fontFamily: 'Rajdhani')),
            ],
          ),
        ),
      ],
    );
  }
}
