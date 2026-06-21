import 'dart:io';
import 'package:flutter/material.dart';
import 'package:get/get.dart';
import 'package:stadiumreservationsystem/controllers/StorageService.dart';
import 'package:stadiumreservationsystem/controllers/authControllers.dart';
import 'package:stadiumreservationsystem/view/widgets/avatar_picker.dart';
import 'package:stadiumreservationsystem/view/widgets/stadium_buttons.dart';
import 'package:stadiumreservationsystem/view/widgets/stadium_text_field.dart';
import 'package:stadiumreservationsystem/view/widgets/success_bottom_sheet.dart';

class SignupScreen extends StatefulWidget {
  const SignupScreen({super.key});

  @override
  State<SignupScreen> createState() => _SignupScreenState();
}

class _SignupScreenState extends State<SignupScreen>
    with SingleTickerProviderStateMixin {
  final authController = Get.find<Authcontroller>();
  final storage = Get.find<StorageService>();

  final _usernameController = TextEditingController();
  final _phoneController = TextEditingController();
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  final _formKey = GlobalKey<FormState>();

  File? _selectedImage;

  late AnimationController _fadeCtrl;
  late Animation<double> _fadeAnim;
  late Animation<Offset> _slideAnim;

  @override
  void initState() {
    super.initState();

    _fadeCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 850),
    );
    _fadeAnim = CurvedAnimation(parent: _fadeCtrl, curve: Curves.easeOut);
    _slideAnim = Tween<Offset>(
      begin: const Offset(0, 0.06),
      end: Offset.zero,
    ).animate(CurvedAnimation(parent: _fadeCtrl, curve: Curves.easeOut));

    // Listen for success dialog trigger
    ever(authController.showsuccessDialog, (bool show) {
      if (show && mounted) {
        showSuccessBottomSheet(
          context,
          title: 'Account Created!',
          message:
              'Registration successful.\nPlease check your email to verify\nyour account before signing in.',
          buttonLabel: 'Go to Login',
          icon: Icons.mark_email_read_rounded,
          onConfirm: () {
            authController.showsuccessDialog.value = false;
            Get.offAllNamed("/login"); // navigate back to login
          },
        );
      }
    });

    _fadeCtrl.forward();
  }

  @override
  void dispose() {
    _usernameController.dispose();
    _phoneController.dispose();
    _emailController.dispose();
    _passwordController.dispose();
    _fadeCtrl.dispose();
    super.dispose();
  }

  void _handleSignUp() {
    if (!_formKey.currentState!.validate()) return;
    authController.signUp(
      _usernameController.text.trim(),
      _emailController.text.trim(),
      _passwordController.text,
      _phoneController.text.trim(),
      _selectedImage,
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFF0D1117),
      body: Stack(
        children: [
          // Background
          _SignupBackground(),

          // Content
          SafeArea(
            child: FadeTransition(
              opacity: _fadeAnim,
              child: SlideTransition(
                position: _slideAnim,
                child: CustomScrollView(
                  slivers: [
                    // ── App bar ──────────────────────────────────────
                    SliverAppBar(
                      backgroundColor: Colors.transparent,
                      elevation: 0,
                      leading: IconButton(
                        icon: Container(
                          width: 38,
                          height: 38,
                          decoration: BoxDecoration(
                            borderRadius: BorderRadius.circular(10),
                            // ignore: deprecated_member_use
                            color: Colors.white.withOpacity(0.07),
                            border: Border.all(
                              // ignore: deprecated_member_use
                              color: Colors.white.withOpacity(0.1),
                            ),
                          ),
                          child: const Icon(Icons.arrow_back_ios_new_rounded,
                              color: Colors.white, size: 16),
                        ),
                        onPressed: () => Get.back(),
                      ),
                      pinned: false,
                    ),

                    SliverPadding(
                      padding: const EdgeInsets.symmetric(horizontal: 28),
                      sliver: SliverList(
                        delegate: SliverChildListDelegate([
                          // ── Header ──────────────────────────────
                          _SignupHeader(),
                          const SizedBox(height: 36),

                          // ── Avatar picker (centered) ─────────────
                          Center(
                            child: Column(
                              children: [
                                AvatarPicker(
                                  radius: 58,
                                  onImageSelected: (file) =>
                                      setState(() => _selectedImage = file),
                                ),
                                const SizedBox(height: 10),
                                Text(
                                  _selectedImage != null
                                      ? 'PHOTO SELECTED'
                                      : 'PROFILE PHOTO  (OPTIONAL)',
                                  style: TextStyle(
                                    color: _selectedImage != null
                                        ? const Color(0xFF00E676)
                                        // ignore: deprecated_member_use
                                        : Colors.white.withOpacity(0.3),
                                    fontSize: 11,
                                    fontFamily: 'Rajdhani',
                                    fontWeight: FontWeight.w700,
                                    letterSpacing: 1.5,
                                  ),
                                ),
                              ],
                            ),
                          ),

                          const SizedBox(height: 36),

                          // ── Step label ───────────────────────────
                          _SectionLabel(label: 'ACCOUNT INFO'),
                          const SizedBox(height: 14),

                          // ── Form ─────────────────────────────────
                          Form(
                            key: _formKey,
                            child: Column(
                              children: [
                                // Error banner
                                Obx(() {
                                  final msg = authController.errorMessage.value;
                                  if (msg.isEmpty) return const SizedBox.shrink();
                                  return _ErrorBanner(message: msg);
                                }),

                                StadiumTextField(
                                  controller: _usernameController,
                                  label: 'Username',
                                  hint: 'Choose a username',
                                  prefixIcon: Icons.alternate_email_rounded,
                                  validator: (v) =>
                                      (v == null || v.trim().isEmpty)
                                          ? 'Username is required'
                                          : v.trim().length < 3
                                              ? 'At least 3 characters'
                                              : null,
                                ),
                                const SizedBox(height: 14),

                                StadiumTextField(
                                  controller: _emailController,
                                  label: 'Email',
                                  hint: 'your@email.com',
                                  prefixIcon: Icons.mail_outline_rounded,
                                  keyboardType: TextInputType.emailAddress,
                                  validator: (v) {
                                    if (v == null || v.trim().isEmpty) {
                                      return 'Email is required';
                                    }
                                    final emailRegex = RegExp(
                                        r'^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$');
                                    return emailRegex.hasMatch(v.trim())
                                        ? null
                                        : 'Enter a valid email';
                                  },
                                ),
                                const SizedBox(height: 14),

                                StadiumTextField(
                                  controller: _passwordController,
                                  label: 'Password',
                                  hint: 'Min. 8 characters',
                                  prefixIcon: Icons.lock_outline_rounded,
                                  obscureText: true,
                                  validator: (v) =>
                                      (v == null || v.trim().length < 8)
                                          ? 'Password must be 8+ characters'
                                          : null,
                                ),
                                const SizedBox(height: 24),

                                _SectionLabel(label: 'CONTACT'),
                                const SizedBox(height: 14),

                                StadiumTextField(
                                  controller: _phoneController,
                                  label: 'Phone Number',
                                  hint: '+1 555 000 0000',
                                  prefixIcon: Icons.phone_outlined,
                                  keyboardType: TextInputType.phone,
                                  validator: (v) {
                                    if (v == null || v.trim().isEmpty) {
                                      return 'Phone number is required';
                                    }
                                    if (v.trim().length < 7) {
                                      return 'Enter a valid phone number';
                                    }
                                    return null;
                                  },
                                ),
                              ],
                            ),
                          ),

                          const SizedBox(height: 32),

                          // ── Sign-up button ───────────────────────
                          Obx(() => StadiumPrimaryButton(
                                label: 'Create Account',
                                icon: Icons.person_add_alt_1_rounded,
                                isLoading: authController.isLoading.value,
                                onPressed: _handleSignUp,
                              )),

                          const SizedBox(height: 24),

                          // ── Login link ───────────────────────────
                          Center(
                            child: GestureDetector(
                              onTap: () => Get.offAllNamed("/login"),
                              child: RichText(
                                
                                text: TextSpan(
                                  text: 'Already have an account? ',
                                  style: TextStyle(
                                    // ignore: deprecated_member_use
                                    color: Colors.white.withOpacity(0.4),
                                    fontFamily: 'Rajdhani',
                                    fontSize: 14,
                                  ),
                                  children: const [
                                    TextSpan(
                                      
                                      text: 'Sign In',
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

                          const SizedBox(height: 48),
                        ]),
                      ),
                    ),
                  ],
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

class _SignupBackground extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    final size = MediaQuery.of(context).size;
    return SizedBox.expand(
      child: CustomPaint(
        painter: _GridPainter(),
        child: Stack(
          children: [
            Positioned(
              top: size.height * 0.05,
              left: -size.width * 0.3,
              child: Container(
                width: size.width * 0.8,
                height: size.width * 0.8,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  gradient: RadialGradient(
                    colors: [
                      // ignore: deprecated_member_use
                      const Color(0xFF00E676).withOpacity(0.06),
                      Colors.transparent,
                    ],
                  ),
                ),
              ),
            ),
            Positioned(
              bottom: size.height * 0.1,
              right: -size.width * 0.25,
              child: Container(
                width: size.width * 0.7,
                height: size.width * 0.7,
                decoration: BoxDecoration(
                  shape: BoxShape.circle,
                  gradient: RadialGradient(
                    colors: [
                      // ignore: deprecated_member_use
                      const Color(0xFF1565C0).withOpacity(0.1),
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

class _GridPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      // ignore: deprecated_member_use
      ..color = const Color(0xFF1A1F2E).withOpacity(0.4)
      ..style = PaintingStyle.stroke
      ..strokeWidth = 1;
    for (double y = 0; y < size.height; y += 48) {
      canvas.drawLine(Offset(0, y), Offset(size.width, y), paint);
    }
    for (double x = 0; x < size.width; x += 48) {
      canvas.drawLine(Offset(x, 0), Offset(x, size.height), paint);
    }
  }

  @override
  bool shouldRepaint(covariant CustomPainter old) => false;
}

class _SignupHeader extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Container(
              padding:
                  const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(6),
                // ignore: deprecated_member_use
                color: const Color(0xFF00E676).withOpacity(0.12),
                border: Border.all(
                    // ignore: deprecated_member_use
                    color: const Color(0xFF00E676).withOpacity(0.25),
                    width: 1),
              ),
              child: const Text(
                'STADIUM RESERVE',
                style: TextStyle(
                  color: Color(0xFF00E676),
                  fontSize: 10,
                  fontWeight: FontWeight.w800,
                  fontFamily: 'Rajdhani',
                  letterSpacing: 2,
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 14),
        const Text(
          'Create\nYour Account.',
          style: TextStyle(
            color: Colors.white,
            fontSize: 36,
            fontWeight: FontWeight.w800,
            fontFamily: 'Rajdhani',
            height: 1.1,
            letterSpacing: -0.5,
          ),
        ),
        const SizedBox(height: 10),
        Text(
          'Join thousands of fans reserving\nthe best seats in the house.',
          style: TextStyle(
            // ignore: deprecated_member_use
            color: Colors.white.withOpacity(0.4),
            fontSize: 14,
            fontFamily: 'Rajdhani',
            height: 1.5,
          ),
        ),
      ],
    );
  }
}

class _SectionLabel extends StatelessWidget {
  final String label;
  const _SectionLabel({required this.label});

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Container(
          width: 3,
          height: 14,
          decoration: BoxDecoration(
            color: const Color(0xFF00E676),
            borderRadius: BorderRadius.circular(2),
          ),
        ),
        const SizedBox(width: 8),
        Text(
          label,
          style: TextStyle(
            // ignore: deprecated_member_use
            color: Colors.white.withOpacity(0.5),
            fontSize: 11,
            fontWeight: FontWeight.w700,
            fontFamily: 'Rajdhani',
            letterSpacing: 2,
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
      margin: const EdgeInsets.only(bottom: 16),
      padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(12),
        // ignore: deprecated_member_use
        color: const Color(0xFFFF5252).withOpacity(0.1),
        border: Border.all(
          // ignore: deprecated_member_use
          color: const Color(0xFFFF5252).withOpacity(0.3),
        ),
      ),
      child: Row(
        children: [
          const Icon(Icons.error_outline_rounded,
              color: Color(0xFFFF5252), size: 18),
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