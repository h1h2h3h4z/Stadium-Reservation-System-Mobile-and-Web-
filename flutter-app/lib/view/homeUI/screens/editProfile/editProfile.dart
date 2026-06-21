import 'dart:io';
import 'dart:math';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:get/get.dart';
import 'package:image_picker/image_picker.dart';
import 'package:stadiumreservationsystem/controllers/authControllers.dart';
import 'package:stadiumreservationsystem/controllers/StorageService.dart';

// ─────────────────────────────────────────────────────────────────────────────
// PALETTE  (mirrors StadiumProfilePage)
// ─────────────────────────────────────────────────────────────────────────────
const _bg = Color(0xFF0D1117);
const _card = Color(0xFF141824);
const _surface = Color(0xFF1A1F2E);
const _green = Color(0xFF00E676);
const _blue = Color(0xFF60A5FA);
const _yellow = Color(0xFFFBBF24);
const _purple = Color(0xFFA78BFA);
const _red = Color(0xFFEF4444);
const _teal = Color(0xFF34D399);

// ─────────────────────────────────────────────────────────────────────────────
class EditProfilePage extends StatefulWidget {
  const EditProfilePage({super.key});

  @override
  State<EditProfilePage> createState() => _EditProfilePageState();
}

class _EditProfilePageState extends State<EditProfilePage>
    with TickerProviderStateMixin {
  final authController = Get.find<Authcontroller>();
  final storage = Get.find<StorageService>();

  // ── form state ──────────────────────────────────────────────────────────
  final _formKey = GlobalKey<FormState>();
  late TextEditingController _nameCtrl;
  late TextEditingController _phoneCtrl;
  late TextEditingController _bioCtrl;
  String? _selectedLevel;
  File? _pickedImage;
  bool _saving = false;

  // ── focus nodes ─────────────────────────────────────────────────────────
  final _nameFocus = FocusNode();
  final _emailFocus = FocusNode();
  final _phoneFocus = FocusNode();
  final _bioFocus = FocusNode();

  // ── animation ───────────────────────────────────────────────────────────
  late AnimationController _slideCtrl;
  late Animation<Offset> _slideAnim;
  late AnimationController _saveCtrl;
  late Animation<double> _savePulse;

  static const _levels = ['Beginner', 'Amateur', 'Professional', 'Elite'];

  @override
  void initState() {
    super.initState();
    final user = authController.user.value ?? {};
    _nameCtrl = TextEditingController(text: user['name']?.toString() ?? '');
    _phoneCtrl = TextEditingController(text: user['phone']?.toString() ?? '');
    _bioCtrl = TextEditingController(text: user['bio']?.toString() ?? '');
    _selectedLevel = _levels.firstWhereOrNull(
      (l) => l.toLowerCase() == (user['level']?.toString().toLowerCase() ?? ''),
    );

    _slideCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 520),
    );
    _slideAnim = Tween<Offset>(
      begin: const Offset(0, 0.06),
      end: Offset.zero,
    ).animate(CurvedAnimation(parent: _slideCtrl, curve: Curves.easeOutCubic));
    _slideCtrl.forward();

    _saveCtrl = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 800),
    )..repeat(reverse: true);
    _savePulse = Tween<double>(begin: 0.95, end: 1.0).animate(
      CurvedAnimation(parent: _saveCtrl, curve: Curves.easeInOut),
    );
  }

  @override
  void dispose() {
    _phoneCtrl.dispose();
    _bioCtrl.dispose();
    _nameFocus.dispose();
    _emailFocus.dispose();
    _phoneFocus.dispose();
    _bioFocus.dispose();
    _slideCtrl.dispose();
    _saveCtrl.dispose();
    super.dispose();
  }

  // ── avatar picker ────────────────────────────────────────────────────────
  Future<void> _pickImage() async {
    final picker = ImagePicker();
    final xFile = await picker.pickImage(
      source: ImageSource.gallery,
      imageQuality: 85,
      maxWidth: 800,
    );
    if (xFile != null) setState(() => _pickedImage = File(xFile.path));
  }

  // ── save ─────────────────────────────────────────────────────────────────
  Future<void> _save() async {
    final authController = Get.find<Authcontroller>();
    if (!(_formKey.currentState?.validate() ?? false)) return;
    HapticFeedback.mediumImpact();
    setState(() => _saving = true);
    bool isSaved = await authController.editProfile(
        _nameCtrl.text, _phoneCtrl.text, _pickedImage);

    if (isSaved) {
      await authController.loadUser();
      setState(() => _saving = false);
      _showSuccessSnack();
      Navigator.pop(context);
    } else {
      setState(() => _saving = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            authController.errorMessage.value.isNotEmpty
                ? authController.errorMessage.value
                : 'Failed to save changes',
          ),
        ),
      );
    }
  }

  void _showSuccessSnack() {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        behavior: SnackBarBehavior.floating,
        content: Container(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 12),
          decoration: BoxDecoration(
            color: _surface,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: _green.withOpacity(0.4)),
            boxShadow: [
              BoxShadow(color: _green.withOpacity(0.12), blurRadius: 20)
            ],
          ),
          child: Row(
            children: [
              Container(
                width: 32,
                height: 32,
                decoration: BoxDecoration(
                  color: _green.withOpacity(0.15),
                  borderRadius: BorderRadius.circular(10),
                ),
                child: const Icon(Icons.check_rounded, color: _green, size: 16),
              ),
              const SizedBox(width: 10),
              const Text(
                'Profile updated!',
                style:
                    TextStyle(color: Colors.white, fontWeight: FontWeight.w700),
              ),
            ],
          ),
        ),
      ),
    );
  }

  // ── level color ──────────────────────────────────────────────────────────
  Color _levelColor(String? l) {
    switch (l?.toLowerCase()) {
      case 'beginner':
        return _teal;
      case 'amateur':
        return _blue;
      case 'professional':
        return _yellow;
      case 'elite':
        return _purple;
      default:
        return _blue;
    }
  }

  // ═══════════════════════════════════════════════════════════════════════════
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: _bg,
      body: GestureDetector(
        onTap: FocusScope.of(context).unfocus,
        child: SlideTransition(
          position: _slideAnim,
          child: CustomScrollView(
            physics: const ClampingScrollPhysics(),
            slivers: [
              _buildAppBar(),
              SliverToBoxAdapter(child: _buildAvatarSection()),
              SliverToBoxAdapter(
                child: Form(
                  key: _formKey,
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(20, 0, 20, 0),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        const SizedBox(height: 28),
                        _SectionLabel(label: 'PERSONAL INFO'),
                        const SizedBox(height: 12),
                        _buildInfoCard(),
                        const SizedBox(height: 24),
                        _buildSaveButton(),
                        const SizedBox(height: 48),
                      ],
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

  // ── App bar ──────────────────────────────────────────────────────────────
  Widget _buildAppBar() {
    return SliverAppBar(
      backgroundColor: _bg,
      pinned: true,
      elevation: 0,
      expandedHeight: 0,
      leading: GestureDetector(
        onTap: () => Navigator.pop(context),
        child: Container(
          margin: const EdgeInsets.all(10),
          decoration: BoxDecoration(
            color: Colors.white.withOpacity(0.06),
            borderRadius: BorderRadius.circular(10),
            border: Border.all(color: Colors.white.withOpacity(0.08)),
          ),
          child: Icon(
            Icons.arrow_back_ios_new_rounded,
            color: Colors.white.withOpacity(0.7),
            size: 15,
          ),
        ),
      ),
      title: const Text(
        'Edit Profile',
        style: TextStyle(
          color: Colors.white,
          fontSize: 16,
          fontWeight: FontWeight.w800,
          letterSpacing: -0.2,
        ),
      ),
      centerTitle: true,
      bottom: PreferredSize(
        preferredSize: const Size.fromHeight(1),
        child: Container(height: 1, color: Colors.white.withOpacity(0.05)),
      ),
    );
  }

  // ── Avatar ───────────────────────────────────────────────────────────────
  Widget _buildAvatarSection() {
    return Obx(() {
      final user = authController.user.value ?? {};
      final imgPath = user['profile_image']?.toString();
      final hasNet = imgPath != null && imgPath.isNotEmpty;
      final name = (user['name'] ?? 'P').toString();
      final initials = name
          .trim()
          .split(' ')
          .take(2)
          .map((p) => p.isNotEmpty ? p[0].toUpperCase() : '')
          .join();

      return Container(
        color: _bg,
        padding: const EdgeInsets.fromLTRB(20, 24, 20, 8),
        child: Column(
          children: [
            Center(
              child: Stack(
                children: [
                  // outer glow ring
                  Container(
                    width: 110,
                    height: 110,
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      border: Border.all(
                        color: _green.withOpacity(0.25),
                        width: 1.5,
                      ),
                      boxShadow: [
                        BoxShadow(
                          color: _green.withOpacity(0.15),
                          blurRadius: 24,
                          spreadRadius: 2,
                        ),
                      ],
                    ),
                  ),
                  // avatar
                  CircleAvatar(
                    radius: 52,
                    backgroundColor: _surface,
                    backgroundImage: _pickedImage != null
                        ? FileImage(_pickedImage!) as ImageProvider
                        : hasNet
                            ? NetworkImage(storage.serverPath + imgPath!)
                            : null,
                    child: (_pickedImage == null && !hasNet)
                        ? Text(
                            initials,
                            style: const TextStyle(
                              color: _green,
                              fontSize: 28,
                              fontWeight: FontWeight.w800,
                            ),
                          )
                        : null,
                  ),
                  // camera button
                  Positioned(
                    bottom: 0,
                    right: 0,
                    child: GestureDetector(
                      onTap: _pickImage,
                      child: Container(
                        width: 32,
                        height: 32,
                        decoration: BoxDecoration(
                          gradient: const LinearGradient(
                            colors: [_green, Color(0xFF00C853)],
                            begin: Alignment.topLeft,
                            end: Alignment.bottomRight,
                          ),
                          shape: BoxShape.circle,
                          border: Border.all(color: _bg, width: 2.5),
                          boxShadow: [
                            BoxShadow(
                              color: _green.withOpacity(0.4),
                              blurRadius: 10,
                            ),
                          ],
                        ),
                        child: const Icon(
                          Icons.camera_alt_rounded,
                          color: Colors.white,
                          size: 14,
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 10),
            Text(
              'Tap camera to change photo',
              style: TextStyle(
                color: Colors.white.withOpacity(0.3),
                fontSize: 11,
              ),
            ),
          ],
        ),
      );
    });
  }

  // ── Info card (name / email / phone) ─────────────────────────────────────
  Widget _buildInfoCard() {
    return Container(
      decoration: BoxDecoration(
        color: _card,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: Colors.white.withOpacity(0.06)),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.25),
            blurRadius: 16,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Column(
        children: [
          _EditField(
            ctrl: _nameCtrl,
            focus: _nameFocus,
            nextFocus: _emailFocus,
            icon: Icons.person_outline_rounded,
            color: _blue,
            label: 'Full Name',
            hint: 'Enter your name',
            capitalization: TextCapitalization.words,
            validator: (v) =>
                (v == null || v.trim().isEmpty) ? 'Name is required' : null,
          ),
          _FieldDivider(),
          _EditField(
            ctrl: _phoneCtrl,
            focus: _phoneFocus,
            icon: Icons.phone_outlined,
            color: _purple,
            label: 'Phone',
            hint: 'Enter phone number',
            keyboardType: TextInputType.phone,
            textInputAction: TextInputAction.done,
          ),
        ],
      ),
    );
  }

  // ── Save button ──────────────────────────────────────────────────────────
  Widget _buildSaveButton() {
    return ScaleTransition(
      scale: _savePulse,
      child: GestureDetector(
        onTap: _saving ? null : _save,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 200),
          height: 56,
          decoration: BoxDecoration(
            gradient: LinearGradient(
              colors: _saving
                  ? [_green.withOpacity(0.4), _teal.withOpacity(0.4)]
                  : [_green, const Color(0xFF00C853)],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
            borderRadius: BorderRadius.circular(16),
            boxShadow: [
              BoxShadow(
                color: _green.withOpacity(_saving ? 0.1 : 0.3),
                blurRadius: 20,
                offset: const Offset(0, 6),
              ),
            ],
          ),
          child: Center(
            child: _saving
                ? const SizedBox(
                    width: 20,
                    height: 20,
                    child: CircularProgressIndicator(
                      color: Colors.white,
                      strokeWidth: 2.5,
                    ),
                  )
                : const Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Icon(Icons.check_rounded, color: Colors.white, size: 18),
                      SizedBox(width: 8),
                      Text(
                        'Save Changes',
                        style: TextStyle(
                          color: Colors.white,
                          fontSize: 15,
                          fontWeight: FontWeight.w800,
                          letterSpacing: 0.2,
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

// ═════════════════════════════════════════════════════════════════════════════
// EDIT FIELD  – styled input row inside the info card
// ═════════════════════════════════════════════════════════════════════════════
class _EditField extends StatefulWidget {
  final TextEditingController ctrl;
  final FocusNode focus;
  final FocusNode? nextFocus;
  final IconData icon;
  final Color color;
  final String label, hint;
  final TextInputType keyboardType;
  final TextCapitalization capitalization;
  final TextInputAction textInputAction;
  final String? Function(String?)? validator;

  const _EditField({
    required this.ctrl,
    required this.focus,
    this.nextFocus,
    required this.icon,
    required this.color,
    required this.label,
    required this.hint,
    this.keyboardType = TextInputType.text,
    this.capitalization = TextCapitalization.none,
    this.textInputAction = TextInputAction.next,
    this.validator,
  });

  @override
  State<_EditField> createState() => _EditFieldState();
}

class _EditFieldState extends State<_EditField> {
  bool _focused = false;

  @override
  void initState() {
    super.initState();
    widget.focus.addListener(() {
      setState(() => _focused = widget.focus.hasFocus);
    });
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedContainer(
      duration: const Duration(milliseconds: 180),
      padding: const EdgeInsets.fromLTRB(16, 13, 16, 13),
      decoration: BoxDecoration(
        color: _focused ? widget.color.withOpacity(0.04) : Colors.transparent,
        borderRadius: BorderRadius.circular(18),
      ),
      child: Row(
        children: [
          AnimatedContainer(
            duration: const Duration(milliseconds: 180),
            width: 34,
            height: 34,
            decoration: BoxDecoration(
              color: _focused
                  ? widget.color.withOpacity(0.18)
                  : widget.color.withOpacity(0.1),
              borderRadius: BorderRadius.circular(10),
              boxShadow: _focused
                  ? [
                      BoxShadow(
                          color: widget.color.withOpacity(0.2), blurRadius: 8)
                    ]
                  : [],
            ),
            child: Icon(widget.icon, color: widget.color, size: 16),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  widget.label,
                  style: TextStyle(
                    color: _focused
                        ? widget.color.withOpacity(0.8)
                        : Colors.white.withOpacity(0.4),
                    fontSize: 10,
                    fontWeight: FontWeight.w600,
                    letterSpacing: 0.3,
                  ),
                ),
                TextFormField(
                  controller: widget.ctrl,
                  focusNode: widget.focus,
                  keyboardType: widget.keyboardType,
                  textCapitalization: widget.capitalization,
                  textInputAction: widget.textInputAction,
                  validator: widget.validator,
                  onFieldSubmitted: (_) {
                    if (widget.nextFocus != null) {
                      FocusScope.of(context).requestFocus(widget.nextFocus);
                    }
                  },
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 13,
                    fontWeight: FontWeight.w600,
                  ),
                  decoration: InputDecoration(
                    hintText: widget.hint,
                    hintStyle: TextStyle(
                      color: Colors.white.withOpacity(0.2),
                      fontSize: 13,
                    ),
                    border: InputBorder.none,
                    isDense: true,
                    contentPadding: const EdgeInsets.only(top: 4),
                    errorStyle: const TextStyle(
                      color: Color(0xFFEF4444),
                      fontSize: 10,
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// HELPERS
// ═════════════════════════════════════════════════════════════════════════════
class _FieldDivider extends StatelessWidget {
  @override
  Widget build(BuildContext context) => Container(
        height: 1,
        margin: const EdgeInsets.only(left: 62),
        color: Colors.white.withOpacity(0.05),
      );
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
          height: 12,
          decoration: BoxDecoration(
            color: _green,
            borderRadius: BorderRadius.circular(2),
          ),
        ),
        const SizedBox(width: 7),
        Text(
          label,
          style: TextStyle(
            color: Colors.white.withOpacity(0.4),
            fontSize: 10,
            fontWeight: FontWeight.w700,
            letterSpacing: 2,
          ),
        ),
      ],
    );
  }
}
