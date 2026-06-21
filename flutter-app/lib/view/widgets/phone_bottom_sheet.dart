import 'package:flutter/material.dart';
import 'stadium_text_field.dart';
import 'stadium_buttons.dart';

/// Shows a stadium-themed bottom sheet to collect the user's phone number.
/// Returns the entered phone string, or null if dismissed.
Future<String?> showPhoneBottomSheet(BuildContext context) {
  return showModalBottomSheet<String>(
    context: context,
    isScrollControlled: true,
    backgroundColor: Colors.transparent,
    builder: (_) => const _PhoneBottomSheetContent(),
  );
}

class _PhoneBottomSheetContent extends StatefulWidget {
  const _PhoneBottomSheetContent();

  @override
  State<_PhoneBottomSheetContent> createState() =>
      _PhoneBottomSheetContentState();
}

class _PhoneBottomSheetContentState extends State<_PhoneBottomSheetContent> {
  final _phoneController = TextEditingController();
  final _formKey = GlobalKey<FormState>();

  @override
  void dispose() {
    _phoneController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final bottom = MediaQuery.of(context).viewInsets.bottom;

    return Container(
      padding: EdgeInsets.fromLTRB(24, 8, 24, 24 + bottom),
      decoration: const BoxDecoration(
        color: Color(0xFF141824),
        borderRadius: BorderRadius.vertical(top: Radius.circular(28)),
      ),
      child: Form(
        key: _formKey,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            // Handle bar
            Container(
              width: 40,
              height: 4,
              margin: const EdgeInsets.only(bottom: 24),
              decoration: BoxDecoration(
                // ignore: deprecated_member_use
                color: Colors.white.withOpacity(0.15),
                borderRadius: BorderRadius.circular(4),
              ),
            ),

            // Icon + title
            Container(
              width: 52,
              height: 52,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                // ignore: deprecated_member_use
                color: const Color(0xFF00E676).withOpacity(0.12),
                border: Border.all(
                    // ignore: deprecated_member_use
                    color: const Color(0xFF00E676).withOpacity(0.3), width: 1),
              ),
              child: const Icon(Icons.phone_android_rounded,
                  color: Color(0xFF00E676), size: 24),
            ),
            const SizedBox(height: 14),
            const Text(
              'VERIFY YOUR NUMBER',
              style: TextStyle(
                color: Colors.white,
                fontSize: 17,
                fontWeight: FontWeight.w800,
                fontFamily: 'Rajdhani',
                letterSpacing: 2,
              ),
            ),
            const SizedBox(height: 6),
            Text(
              'We\'ll send a verification code to link\nyour account securely.',
              textAlign: TextAlign.center,
              style: TextStyle(
                // ignore: deprecated_member_use
                color: Colors.white.withOpacity(0.45),
                fontSize: 13,
                fontFamily: 'Rajdhani',
                height: 1.5,
              ),
            ),
            const SizedBox(height: 24),

            StadiumTextField(
              controller: _phoneController,
              label: 'Phone Number',
              hint: '+1 555 000 0000',
              prefixIcon: Icons.phone_outlined,
              keyboardType: TextInputType.phone,
              validator: (v) {
                if (v == null || v.trim().isEmpty) return 'Enter a phone number';
                if (v.trim().length < 7) return 'Enter a valid number';
                return null;
              },
            ),
            const SizedBox(height: 20),

            StadiumPrimaryButton(
              label: 'Confirm',
              icon: Icons.check_rounded,
              onPressed: () {
                if (_formKey.currentState!.validate()) {
                  Navigator.pop(context, _phoneController.text.trim());
                }
              },
            ),
            const SizedBox(height: 12),

            TextButton(
              onPressed: () => Navigator.pop(context),
              child: Text(
                'Cancel',
                style: TextStyle(
                  // ignore: deprecated_member_use
                  color: Colors.white.withOpacity(0.4),
                  fontFamily: 'Rajdhani',
                  letterSpacing: 0.5,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
