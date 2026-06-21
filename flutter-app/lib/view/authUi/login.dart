import 'package:flutter/material.dart';
import 'package:stadiumreservationsystem/controllers/StorageService.dart';
import 'package:stadiumreservationsystem/controllers/authControllers.dart';
import '../widgets/phone_bottom_sheet.dart';
import '../widgets/stadium_buttons.dart';
import '../widgets/stadium_text_field.dart';
import 'package:get/get.dart';

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key});

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen>
    with SingleTickerProviderStateMixin {
  final authController = Get.find<Authcontroller>();
  final storage = Get.find<StorageService>();

  final _usernameController = TextEditingController();
  final _passwordController = TextEditingController();
  final _formKey = GlobalKey<FormState>();

  late AnimationController _fadeController;
  late Animation<double> _fadeAnim;
  late Animation<Offset> _slideAnim;

  @override
  void initState() {
    super.initState();

    _fadeController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 900),
    );
    _fadeAnim = CurvedAnimation(parent: _fadeController, curve: Curves.easeOut);
    _slideAnim = Tween<Offset>(
      begin: const Offset(0, 0.06),
      end: Offset.zero,
    ).animate(CurvedAnimation(parent: _fadeController, curve: Curves.easeOut));

    // Watch for the Google phone dialog trigger
    ever(authController.showPhoneDialog, (bool show) {
      if (show && mounted) {
        showPhoneBottomSheet(context).then((phone) {
          if (phone != null && phone.isNotEmpty) {
            authController.googleLoginWithPhone(phone);
          } else {
            authController.showPhoneDialog.value = false;
          }
        });
      }
    });

    _fadeController.forward();
  }

  @override
  void dispose() {
    _usernameController.dispose();
    _passwordController.dispose();
    _fadeController.dispose();
    super.dispose();
  }

  void _handleLogin() {
    if (!_formKey.currentState!.validate()) return;
    authController.login(_usernameController.text, _passwordController.text);
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFF0D1117),
      body: Stack(
        children: [
          // ── Background decorations ──────────────────────────────────
          _StadiumBackground(),

          // ── Scrollable content ──────────────────────────────────────
          SafeArea(
            child: SingleChildScrollView(
              padding: const EdgeInsets.symmetric(horizontal: 28),
              child: FadeTransition(
                opacity: _fadeAnim,
                child: SlideTransition(
                  position: _slideAnim,
                  child: Form(
                    key: _formKey,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const SizedBox(height: 56),

                        // ── Logo / brand ──────────────────────────────
                        _BrandHeader(),

                        const SizedBox(height: 48),

                        // ── Error banner ──────────────────────────────
                        Obx(() {
                          final msg = authController.errorMessage.value;
                          if (msg.isEmpty) return const SizedBox.shrink();
                          return _ErrorBanner(message: msg);
                        }),
                        // ── Fields ────────────────────────────────────
                        StadiumTextField(
                          controller: _usernameController,
                          
                          label: 'Username',
                          hint: 'Enter your username',
                          prefixIcon: Icons.person_outline_rounded,
                          validator: (v) => (v == null || v.trim().isEmpty)
                              ? 'Username is required'
                              : null,
                        ),
                        const SizedBox(height: 16),

                        StadiumTextField(
                          controller: _passwordController,
                          label: 'Password',
                          hint: '••••••••',
                          prefixIcon: Icons.lock_outline_rounded,
                          obscureText: true,
                          validator: (v) => (v == null || v.trim().isEmpty)
                              ? 'Password is required'
                              : null,
                        ),
                        const SizedBox(height: 10),

                        // ── Forgot password ───────────────────────────
                        Align(
                          alignment: Alignment.centerRight,
                          child: TextButton(
                            onPressed: () {},
                            style: TextButton.styleFrom(
                              padding: EdgeInsets.zero,
                              minimumSize: Size.zero,
                              tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                            ),
                            child: const Text(
                              'Forgot Password?',
                              style: TextStyle(
                                color: Color(0xFF00E676),
                                fontSize: 13,
                                fontFamily: 'Rajdhani',
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                          ),
                        ),

                        const SizedBox(height: 28),

                        // ── Login button ──────────────────────────────
                        Obx(
                          () => StadiumPrimaryButton(
                            label: 'Sign In',
                            icon: Icons.login_rounded,
                            isLoading: authController.isLoading.value,
                            onPressed: _handleLogin,
                          ),
                        ),

                        const SizedBox(height: 24),

                        // ── Divider ───────────────────────────────────
                        _OrDivider(),

                        const SizedBox(height: 24),

                        // ── Google button ─────────────────────────────
                        StadiumSocialButton(
                          label: 'Continue with Google',
                          onPressed: authController.googleLogin,
                          leading: _GoogleIcon(),
                        ),

                        const SizedBox(height: 40),

                        // ── Sign-up prompt ────────────────────────────
                        Center(
                          child: InkWell(
                            onTap: () {
                              Get.offNamed('/signup');
                            },
                            child: RichText(
                              text: TextSpan(
                                text: 'New here? ',
                                style: TextStyle(
                                  // ignore: deprecated_member_use
                                  color: Colors.white.withOpacity(0.4),
                                  fontFamily: 'Rajdhani',
                                  fontSize: 14,
                                ),
                                children: const [
                                  TextSpan(
                                    text: 'Create an account',
                                    style: TextStyle(
                                      color: Color(0xFF00E676),
                                      fontWeight: FontWeight.w700,
                                      decoration: TextDecoration.underline,
                                      decorationColor: Color(0xFF00E676),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
                        ),

                        const SizedBox(height: 40),
                      ],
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

// ── Private sub-widgets ────────────────────────────────────────────────────

class _StadiumBackground extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    final size = MediaQuery.of(context).size;
    return SizedBox.expand(
      child: CustomPaint(
        painter: _BackgroundPainter(),
        child: Stack(
          children: [
            // Top-right glow
            Positioned(
              top: -80,
              right: -60,
              child: Container(
                width: size.width * 0.75,
                height: size.width * 0.75,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  gradient: RadialGradient(
                    colors: [
                      // ignore: deprecated_member_use
                      const Color(0xFF00E676).withOpacity(0.07),
                      Colors.transparent,
                    ],
                  ),
                ),
              ),
            ),
            // Bottom-left glow
            Positioned(
              bottom: -100,
              left: -80,
              child: Container(
                width: size.width * 0.8,
                height: size.width * 0.8,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  gradient: RadialGradient(
                    colors: [
                      // ignore: deprecated_member_use
                      const Color(0xFF1565C0).withOpacity(0.12),
                      Colors.transparent,
                    ],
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

class _BackgroundPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      // ignore: deprecated_member_use
      ..color = const Color(0xFF1A1F2E).withOpacity(0.45)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1;

    // Subtle grid lines (stadium turf feel)
    for (double y = 0; y < size.height; y += 48) {
      canvas.drawLine(Offset(0, y), Offset(size.width, y), paint);
    }
    for (double x = 0; x < size.width; x += 48) {
      canvas.drawLine(Offset(x, 0), Offset(x, size.height), paint);
    }
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}

class _BrandHeader extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // Icon badge
        Container(
          width: 60,
          height: 60,
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(16),
            gradient: const LinearGradient(
              colors: [Color(0xFF00E676), Color(0xFF00BFA5)],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
            boxShadow: [
              BoxShadow(
                // ignore: deprecated_member_use
                color: const Color(0xFF00E676).withOpacity(0.4),
                blurRadius: 20,
                spreadRadius: 0,
                offset: const Offset(0, 6),
              ),
            ],
          ),
          child: const Icon(
            Icons.stadium_rounded,
            color: Color(0xFF0D1117),
            size: 32,
          ),
        ),
        const SizedBox(height: 20),
        const Text(
          'STADIUM',
          style: TextStyle(
            color: Color(0xFF00E676),
            fontSize: 13,
            fontWeight: FontWeight.w800,
            fontFamily: 'Rajdhani',
            letterSpacing: 4,
          ),
        ),
        const SizedBox(height: 4),
        const Text(
          'Welcome\nBack.',
          style: TextStyle(
            color: Colors.white,
            fontSize: 38,
            fontWeight: FontWeight.w800,
            fontFamily: 'Rajdhani',
            height: 1.1,
            letterSpacing: -0.5,
          ),
        ),
        const SizedBox(height: 10),
        Text(
          'Sign in to reserve your seats and\nmanage your bookings.',
          style: TextStyle(
            // ignore: deprecated_member_use
            color: Colors.white.withOpacity(0.45),
            fontSize: 14,
            fontFamily: 'Rajdhani',
            height: 1.5,
          ),
        ),
      ],
    );
  }
}

class _ErrorBanner extends StatelessWidget {
  final String message;
  const _ErrorBanner({required this.message});

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(bottom: 20),
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(12),
        // ignore: deprecated_member_use
        color: const Color(0xFFFF5252).withOpacity(0.1),
        border: Border.all(
          // ignore: deprecated_member_use
          color: const Color(0xFFFF5252).withOpacity(0.3),
          width: 1,
        ),
      ),
      child: Row(
        children: [
          const Icon(
            Icons.error_outline_rounded,
            color: Color(0xFFFF5252),
            size: 18,
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              message,
              style: const TextStyle(
                color: Color(0xFFFF5252),
                fontSize: 13,
                fontFamily: 'Rajdhani',
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _OrDivider extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Expanded(
          // ignore: deprecated_member_use
          child: Divider(color: Colors.white.withOpacity(0.1), height: 1),
        ),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16),
          child: Text(
            'OR',
            style: TextStyle(
              // ignore: deprecated_member_use
              color: Colors.white.withOpacity(0.3),
              fontSize: 12,
              fontFamily: 'Rajdhani',
              fontWeight: FontWeight.w700,
              letterSpacing: 2,
            ),
          ),
        ),
        Expanded(
          // ignore: deprecated_member_use
          child: Divider(color: Colors.white.withOpacity(0.1), height: 1),
        ),
      ],
    );
  }
}

class _GoogleIcon extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: 20,
      height: 20,
      child: CustomPaint(painter: _GoogleIconPainter()),
    );
  }
}

class _GoogleIconPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final c = Offset(size.width / 2, size.height / 2);
    final r = size.width / 2;

    void arc(double start, double sweep, Color color) {
      canvas.drawArc(
        Rect.fromCircle(center: c, radius: r),
        start,
        sweep,
        false,
        Paint()
          ..color = color
          ..style = PaintingStyle.stroke
          ..strokeWidth = size.width * 0.22,
      );
    }

    arc(-0.35, 1.4, const Color(0xFF4285F4));
    arc(1.05, 1.4, const Color(0xFF34A853));
    arc(2.45, 0.75, const Color(0xFFFBBC05));
    arc(3.2, 0.75, const Color(0xFFEA4335));

    // White horizontal bar for the "G" cutout
    canvas.drawRect(
      Rect.fromLTWH(
        size.width * 0.48,
        size.height * 0.38,
        size.width * 0.52,
        size.height * 0.24,
      ),
      Paint()..color = const Color(0xFF141824),
    );
    canvas.drawRect(
      Rect.fromLTWH(
        size.width * 0.48,
        size.height * 0.44,
        size.width * 0.52,
        size.height * 0.12,
      ),
      Paint()..color = const Color(0xFF4285F4),
    );
  }

  @override
  bool shouldRepaint(covariant CustomPainter oldDelegate) => false;
}
