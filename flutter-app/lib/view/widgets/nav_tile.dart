import 'package:flutter/material.dart';
import 'package:stadiumreservationsystem/models/nav_model.dart';

class NavTile extends StatefulWidget {
  final NavItem item;
  final bool isSelected;
  final VoidCallback onTap;
  final int index;

  const NavTile({
    super.key,
    required this.item,
    required this.isSelected,
    required this.onTap,
    required this.index,
  });

  @override
  State<NavTile> createState() => _NavTileState();
}

class _NavTileState extends State<NavTile> with SingleTickerProviderStateMixin {
  late AnimationController _controller;
  late Animation<double> _scaleAnim;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 150),
      lowerBound: 0.0,
      upperBound: 1.0,
    );
    _scaleAnim = Tween<double>(begin: 1.0, end: 0.96).animate(
      CurvedAnimation(parent: _controller, curve: Curves.easeInOut),
    );
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final item = widget.item;
    final selected = widget.isSelected;

    return GestureDetector(
      onTapDown: (_) => _controller.forward(),
      onTapUp: (_) {
        _controller.reverse();
        widget.onTap();
      },
      onTapCancel: () => _controller.reverse(),
      child: ScaleTransition(
        scale: _scaleAnim,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 250),
          curve: Curves.easeInOut,
          margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 13),
          decoration: BoxDecoration(
            color: selected
                // ignore: deprecated_member_use
                ? item.accentColor.withOpacity(0.1)
                : Colors.transparent,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(
              color: selected
                  // ignore: deprecated_member_use
                  ? item.accentColor.withOpacity(0.35)
                  // ignore: deprecated_member_use
                  : Colors.white.withOpacity(0.05),
              width: 1,
            ),
          ),
          child: Row(
            children: [
              // Icon container
              AnimatedContainer(
                duration: const Duration(milliseconds: 250),
                width: 38,
                height: 38,
                decoration: BoxDecoration(
                  color: selected
                      // ignore: deprecated_member_use
                      ? item.accentColor.withOpacity(0.2)
                      : const Color(0xFF0F1923),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: Icon(
                  item.icon,
                  // ignore: deprecated_member_use
                  color: selected ? item.accentColor : Colors.white.withOpacity(0.4),
                  size: 20,
                ),
              ),
              const SizedBox(width: 12),
              // Title
              Expanded(
                child: Text(
                  item.title,
                  style: TextStyle(
                    // ignore: deprecated_member_use
                    color: selected ? Colors.white : Colors.white.withOpacity(0.55),
                    fontSize: 13.5,
                    fontWeight: selected ? FontWeight.w600 : FontWeight.w400,
                    letterSpacing: -0.2,
                  ),
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                ),
              ),
              // Badge
              if (item.badge.isNotEmpty) ...[
                const SizedBox(width: 6),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 3),
                  decoration: BoxDecoration(
                    // ignore: deprecated_member_use
                    color: item.accentColor.withOpacity(0.2),
                    borderRadius: BorderRadius.circular(20),
                    border: Border.all(
                      // ignore: deprecated_member_use
                      color: item.accentColor.withOpacity(0.4),
                      width: 1,
                    ),
                  ),
                  child: Text(
                    item.badge,
                    style: TextStyle(
                      color: item.accentColor,
                      fontSize: 10,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
              ],
              if (selected) ...[
                const SizedBox(width: 6),
                Icon(
                  Icons.chevron_right_rounded,
                  // ignore: deprecated_member_use
                  color: item.accentColor.withOpacity(0.7),
                  size: 16,
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}
