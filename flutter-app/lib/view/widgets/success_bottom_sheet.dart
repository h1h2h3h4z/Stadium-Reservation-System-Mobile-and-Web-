import 'package:flutter/material.dart';

/// Shows a stadium-themed success bottom sheet.
/// [onConfirm] is called when the user taps the confirm button.
Future<void> showSuccessBottomSheet(
  BuildContext context, {
  required String title,
  required String message,
  required String buttonLabel,
  required VoidCallback onConfirm,
  IconData icon = Icons.check_circle_outline_rounded,
}) {
  return showModalBottomSheet(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    isDismissible: false,
    enableDrag: false,
    builder: (_) => _SuccessSheetContent(
      title: title,
      message: message,
      buttonLabel: buttonLabel,
      onConfirm: onConfirm,
      icon: icon,
    ),
  );
}

class _SuccessSheetContent extends StatefulWidget {
  final String title;
  final String message;
  final String buttonLabel;
  final VoidCallback onConfirm;
  final IconData icon;

  const _SuccessSheetContent({
    required this.title,
    required this.message,
    required this.buttonLabel,
    required this.onConfirm,
    required this.icon,
  });

  @override
  State<_SuccessSheetContent> createState() => _SuccessSheetContentState();
}

class _SuccessSheetContentState extends State<_SuccessSheetContent>
    with TickerProviderStateMixin {
  late AnimationController _iconCtrl;
  late AnimationController _ringCtrl;
  late Animation<double> _iconScale;
  late Animation<double> _iconOpacity;
  late Animation<double> _ringAnim;

  @override
  void initState() {
    super.initState();

    _iconCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 600),
    );
    _ringCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1800),
    )..repeat();

    _iconScale = CurvedAnimation(parent: _iconCtrl, curve: Curves.elasticOut);
    _iconOpacity = CurvedAnimation(parent: _iconCtrl, curve: Curves.easeIn);
    _ringAnim = CurvedAnimation(parent: _ringCtrl, curve: Curves.easeOut);

    Future.delayed(const Duration(milliseconds: 120), () {
      if (mounted) _iconCtrl.forward();
    });
  }

  @override
  void dispose() {
    _iconCtrl.dispose();
    _ringCtrl.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.fromLTRB(28, 8, 28, 40),
      decoration: const BoxDecoration(
        color: Color(0xFF141824),
        borderRadius: BorderRadius.vertical(top: Radius.circular(32)),
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          // Handle
          Container(
            width: 40,
            height: 4,
            margin: const EdgeInsets.only(bottom: 32),
            decoration: BoxDecoration(
              // ignore: deprecated_member_use
              color: Colors.white.withOpacity(0.12),
              borderRadius: BorderRadius.circular(4),
            ),
          ),

          // Animated icon
          SizedBox(
            width: 110,
            height: 110,
            child: Stack(
              alignment: Alignment.center,
              children: [
                // Pulsing ring
                AnimatedBuilder(
                  animation: _ringAnim,
                  builder: (_, child) {
                    final progress = _ringAnim.value;
                    return CustomPaint(
                      size: const Size(110, 110),
                      painter: _PulseRingPainter(progress),
                    );
                  },
                ),
                // Icon
                FadeTransition(
                  opacity: _iconOpacity,
                  child: ScaleTransition(
                    scale: _iconScale,
                    child: Container(
                      width: 76,
                      height: 76,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        gradient: const LinearGradient(
                          colors: [Color(0xFF00E676), Color(0xFF00BFA5)],
                          begin: Alignment.topLeft,
                          end: Alignment.bottomRight,
                        ),
                        boxShadow: [
                          BoxShadow(
                            // ignore: deprecated_member_use
                            color: const Color(0xFF00E676).withOpacity(0.45),
                            blurRadius: 24,
                            spreadRadius: 2,
                          ),
                        ],
                      ),
                      child: Icon(widget.icon,
                          color: const Color(0xFF0D1117), size: 34),
                    ),
                  ),
                ),
              ],
            ),
          ),

          const SizedBox(height: 24),

          Text(
            widget.title.toUpperCase(),
            style: const TextStyle(
              color: Colors.white,
              fontSize: 20,
              fontWeight: FontWeight.w800,
              fontFamily: 'Rajdhani',
              letterSpacing: 2,
            ),
          ),
          const SizedBox(height: 10),
          Text(
            widget.message,
            textAlign: TextAlign.center,
            style: TextStyle(
              // ignore: deprecated_member_use
              color: Colors.white.withOpacity(0.5),
              fontSize: 14,
              fontFamily: 'Rajdhani',
              height: 1.6,
            ),
          ),

          const SizedBox(height: 32),

          // Confirm button
          SizedBox(
            width: double.infinity,
            height: 56,
            child: ElevatedButton(
              onPressed: () {
                Navigator.pop(context);
                widget.onConfirm();
              },
              style: ElevatedButton.styleFrom(
                backgroundColor: Colors.transparent,
                shadowColor: Colors.transparent,
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(14),
                ),
                padding: EdgeInsets.zero,
              ),
              child: Ink(
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(14),
                  gradient: const LinearGradient(
                    colors: [Color(0xFF00E676), Color(0xFF00BFA5)],
                  ),
                ),
                child: Container(
                  alignment: Alignment.center,
                  child: Text(
                    widget.buttonLabel.toUpperCase(),
                    style: const TextStyle(
                      color: Color(0xFF0D1117),
                      fontSize: 14,
                      fontWeight: FontWeight.w800,
                      fontFamily: 'Rajdhani',
                      letterSpacing: 2,
                    ),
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

class _PulseRingPainter extends CustomPainter {
  final double progress;
  _PulseRingPainter(this.progress);

  @override
  void paint(Canvas canvas, Size size) {
    final center = Offset(size.width / 2, size.height / 2);

    for (int i = 0; i < 2; i++) {
      final offset = (progress + i * 0.5) % 1.0;
      final radius = 38.0 + offset * 20.0;
      final opacity = (1.0 - offset).clamp(0.0, 1.0) * 0.35;

      canvas.drawCircle(
        center,
        radius,
        Paint()
          // ignore: deprecated_member_use
          ..color = const Color(0xFF00E676).withOpacity(opacity)
          ..style = PaintingStyle.stroke
          ..strokeWidth = 2,
      );
    }
  }

  @override
  bool shouldRepaint(_PulseRingPainter old) => old.progress != progress;
}
