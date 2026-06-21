import 'dart:io';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';

/// A tappable circular avatar picker.
/// [onImageSelected] fires with the chosen [File], or null if cleared.
class AvatarPicker extends StatefulWidget {
  final void Function(File? image) onImageSelected;
  final double radius;

  const AvatarPicker({
    super.key,
    required this.onImageSelected,
    this.radius = 56,
  });

  @override
  State<AvatarPicker> createState() => _AvatarPickerState();
}

class _AvatarPickerState extends State<AvatarPicker>
    with SingleTickerProviderStateMixin {
  File? _image;
  late AnimationController _pulse;
  late Animation<double> _scaleAnim;

  @override
  void initState() {
    super.initState();
    _pulse = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 150),
    );
    _scaleAnim = Tween<double>(begin: 1.0, end: 0.93).animate(
      CurvedAnimation(parent: _pulse, curve: Curves.easeOut),
    );
  }

  @override
  void dispose() {
    _pulse.dispose();
    super.dispose();
  }

  Future<void> _pick() async {
    await _pulse.forward();
    await _pulse.reverse();

    final picker = ImagePicker();
    final picked = await picker.pickImage(
      source: ImageSource.gallery,
      imageQuality: 85,
    );
    if (picked == null) return;
    final file = File(picked.path);
    setState(() => _image = file);
    widget.onImageSelected(file);
  }

  void _clear() {
    setState(() => _image = null);
    widget.onImageSelected(null);
  }

  @override
  Widget build(BuildContext context) {
    final double r = widget.radius;

    return GestureDetector(
      onTap: _pick,
      child: ScaleTransition(
        scale: _scaleAnim,
        child: Stack(
          alignment: Alignment.center,
          children: [
            // Outer glow ring
            AnimatedContainer(
              duration: const Duration(milliseconds: 300),
              width: r * 2 + 8,
              height: r * 2 + 8,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                border: Border.all(
                  color: _image != null
                      ? const Color(0xFF00E676)
                      // ignore: deprecated_member_use
                      : Colors.white.withOpacity(0.12),
                  width: 2,
                ),
                boxShadow: _image != null
                    ? [
                        BoxShadow(
                          // ignore: deprecated_member_use
                          color: const Color(0xFF00E676).withOpacity(0.3),
                          blurRadius: 20,
                          spreadRadius: 2,
                        )
                      ]
                    : [],
              ),
            ),

            // Avatar circle
            CircleAvatar(
              radius: r,
              backgroundColor: const Color(0xFF1A1F2E),
              backgroundImage: _image != null ? FileImage(_image!) : null,
              child: _image == null
                  ? Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Icon(
                          Icons.add_a_photo_rounded,
                          // ignore: deprecated_member_use
                          color: Colors.white.withOpacity(0.4),
                          size: r * 0.45,
                        ),
                        const SizedBox(height: 6),
                        Text(
                          'ADD PHOTO',
                          style: TextStyle(
                            // ignore: deprecated_member_use
                            color: Colors.white.withOpacity(0.3),
                            fontSize: 9,
                            fontFamily: 'Rajdhani',
                            fontWeight: FontWeight.w700,
                            letterSpacing: 1.5,
                          ),
                        ),
                      ],
                    )
                  : null,
            ),

            // Clear button (shows when image is selected)
            if (_image != null)
              Positioned(
                bottom: 4,
                right: 4,
                child: GestureDetector(
                  onTap: _clear,
                  child: Container(
                    width: 26,
                    height: 26,
                    decoration: const BoxDecoration(
                      shape: BoxShape.circle,
                      color: Color(0xFFFF5252),
                    ),
                    child: const Icon(Icons.close_rounded,
                        color: Colors.white, size: 14),
                  ),
                ),
              ),

            // Edit badge (shows when image is selected)
            if (_image != null)
              Positioned(
                bottom: 4,
                left: 4,
                child: Container(
                  width: 26,
                  height: 26,
                  decoration: const BoxDecoration(
                    shape: BoxShape.circle,
                    color: Color(0xFF00E676),
                  ),
                  child: const Icon(Icons.edit_rounded,
                      color: Color(0xFF0D1117), size: 14),
                ),
              ),
          ],
        ),
      ),
    );
  }
}
