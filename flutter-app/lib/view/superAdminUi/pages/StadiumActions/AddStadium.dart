import 'dart:io';
import 'package:flutter/material.dart';
import 'package:geolocator/geolocator.dart';
import 'package:get/get.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart';
import 'package:image_picker/image_picker.dart';
import 'package:stadiumreservationsystem/controllers/superAdminStadiumControllers.dart';

// ─────────────────────────────────────────────────────────────────────────────
// DATA MODEL
// ─────────────────────────────────────────────────────────────────────────────

class DayAvailability {
  String day;
  TimeOfDay openTime;
  TimeOfDay closeTime;

  DayAvailability({
    required this.day,
    required this.openTime,
    required this.closeTime,
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// MAIN WIDGET
// ─────────────────────────────────────────────────────────────────────────────

class AddStadium extends StatefulWidget {
  const AddStadium({super.key});

  @override
  State<AddStadium> createState() => _AddStadiumState();
}

class _AddStadiumState extends State<AddStadium>
    with SingleTickerProviderStateMixin {
  // Controllers
  final nameController = TextEditingController();
  final descController = TextEditingController();
  final priceController = TextEditingController();
  final ratingController = TextEditingController();
  final locationController = TextEditingController();

  // Location
  double? stadiumLatitude, stadiumLongitude;
  LatLng? pos;
  CameraPosition? cameraPosition;
  bool? locationPermission;
  String? errorText;
  Set<Marker> markers = {};

  // Images
  final ImagePicker picker = ImagePicker();
  List<XFile>? stadiumImages;

  // Users
  List users = [];
  String? selectedUserId;

  // Days
  final List<String> days = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
  ];
  List<DayAvailability> selectedDays = [];

  // Step
  int currentStep = 0;

  // Animation
  late AnimationController _stepAnimController;
  late Animation<double> _fadeAnim;

  final Superadminstadiumcontrollers superController =
      Get.find<Superadminstadiumcontrollers>();

  // Step meta
  final List<Map<String, dynamic>> _stepMeta = [
    {
      'title': 'Location',
      'subtitle': 'Pin stadium on map',
      'icon': Icons.location_on_rounded,
      'color': Color(0xFF00E5FF),
    },
    {
      'title': 'Details',
      'subtitle': 'Name, price & info',
      'icon': Icons.info_outline_rounded,
      'color': Color(0xFF69FF47),
    },
    {
      'title': 'Media',
      'subtitle': 'Photos & schedule',
      'icon': Icons.photo_library_rounded,
      'color': Color(0xFFFF6B35),
    },
  ];

  @override
  void initState() {
    super.initState();
    _stepAnimController = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 350),
    );
    _fadeAnim = CurvedAnimation(
      parent: _stepAnimController,
      curve: Curves.easeOut,
    );
    _stepAnimController.forward();
    getLocation();
    getUsers();
  }

  @override
  void dispose() {
    nameController.dispose();
    descController.dispose();
    priceController.dispose();
    ratingController.dispose();
    locationController.dispose();
    _stepAnimController.dispose();
    super.dispose();
  }

  // ── LOCATION ──────────────────────────────────────────────────────────────

  Future<void> getLocation() async {
    try {
      bool serviceEnabled = await Geolocator.isLocationServiceEnabled();
      if (!serviceEnabled) {
        setState(() {
          locationPermission = false;
          errorText = "Enable location services";
        });
        return;
      }

      LocationPermission permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
      }
      if (permission == LocationPermission.deniedForever) {
        setState(() {
          locationPermission = false;
          errorText = "Location permission permanently denied";
        });
        return;
      }

      Position position = await Geolocator.getCurrentPosition();
      setState(() {
        locationPermission = true;
        pos = LatLng(position.latitude, position.longitude);
        cameraPosition = CameraPosition(target: pos!, zoom: 14);
      });
    } catch (e) {
      setState(() {
        locationPermission = false;
        errorText = e.toString();
      });
    }
  }

  // ── USERS ─────────────────────────────────────────────────────────────────

  Future<void> getUsers() async {
    final data = await superController.getAllUsers();
    final newdata = data.where((user) {
      return user['role'] != 'admin';
    }).toList();
    setState(() => users = newdata);
  }

  // ── IMAGES ───────────────────────────────────────────────────────────────

  Future<void> pickImages() async {
    stadiumImages = await picker.pickMultiImage();
    setState(() {});
  }

  // ── DAYS ──────────────────────────────────────────────────────────────────

  void pickDay(BuildContext context) {
    showModalBottomSheet(
      context: context,
      backgroundColor: const Color(0xFF0F1923),
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (_) {
        return Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const SizedBox(height: 16),
            Container(
              width: 36,
              height: 4,
              decoration: BoxDecoration(
                color: Colors.white.withOpacity(0.15),
                borderRadius: BorderRadius.circular(2),
              ),
            ),
            const SizedBox(height: 16),
            const Text(
              'Select Day',
              style: TextStyle(
                color: Colors.white,
                fontSize: 16,
                fontWeight: FontWeight.w700,
              ),
            ),
            const SizedBox(height: 12),
            ...days.map((day) {
              final alreadyAdded = selectedDays.any((d) => d.day == day);
              return ListTile(
                leading: Container(
                  width: 36,
                  height: 36,
                  decoration: BoxDecoration(
                    color: alreadyAdded
                        ? Colors.white.withOpacity(0.05)
                        : const Color(0xFFB47AFF).withOpacity(0.15),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Icon(
                    Icons.calendar_today_rounded,
                    size: 16,
                    color: alreadyAdded
                        ? Colors.white.withOpacity(0.2)
                        : const Color(0xFFB47AFF),
                  ),
                ),
                title: Text(
                  day,
                  style: TextStyle(
                    color: alreadyAdded
                        ? Colors.white.withOpacity(0.25)
                        : Colors.white,
                    fontSize: 14,
                    fontWeight: FontWeight.w500,
                  ),
                ),
                trailing: alreadyAdded
                    ? const Icon(
                        Icons.check_circle_rounded,
                        color: Color(0xFF69FF47),
                        size: 18,
                      )
                    : null,
                onTap: alreadyAdded
                    ? null
                    : () {
                        Navigator.pop(context);
                        pickTime(day);
                      },
              );
            }),
            const SizedBox(height: 16),
          ],
        );
      },
    );
  }

  Future<void> pickTime(String day) async {
    TimeOfDay? open = await showTimePicker(
      context: context,
      initialTime: const TimeOfDay(hour: 9, minute: 0),
      builder: (context, child) => _themedTimePicker(child),
    );
    if (open == null) return;

    TimeOfDay? close = await showTimePicker(
      context: context,
      initialTime: const TimeOfDay(hour: 22, minute: 0),
      builder: (context, child) => _themedTimePicker(child),
    );
    if (close == null) return;

    if (open.hour > close.hour ||
        (open.hour == close.hour && open.minute >= close.minute)) {
      Get.snackbar(
        "Error",
        "Close time must be after open time",
        backgroundColor: const Color(0xFF1A0A0A),
        colorText: const Color(0xFFFF5252),
      );
      return;
    }

    setState(() {
      selectedDays.add(
        DayAvailability(day: day, openTime: open, closeTime: close),
      );
    });
  }

  Widget _themedTimePicker(Widget? child) {
    return Theme(
      data: ThemeData.dark().copyWith(
        colorScheme: const ColorScheme.dark(
          primary: Color(0xFFB47AFF),
          onPrimary: Colors.black,
          surface: Color(0xFF0F1923),
        ),
      ),
      child: child!,
    );
  }

  // ── VALIDATION ───────────────────────────────────────────────────────────

  bool validateStep() {
    if (currentStep == 0 && stadiumLatitude == null) {
      _showError("Long-press on the map to pin the stadium location");
      return false;
    }
    if (currentStep == 1) {
      if (nameController.text.isEmpty ||
          priceController.text.isEmpty ||
          locationController.text.isEmpty ||
          selectedUserId == null) {
        _showError("Please fill all required fields");
        return false;
      }
    }
    if (currentStep == 2 && (stadiumImages == null || stadiumImages!.isEmpty)) {
      _showError("Please add at least one image");
      return false;
    }
    return true;
  }

  void _showError(String msg) {
    Get.snackbar(
      "Required",
      msg,
      backgroundColor: const Color(0xFF1A0E0A),
      colorText: const Color(0xFFFF6B35),
      icon: const Icon(Icons.warning_rounded, color: Color(0xFFFF6B35)),
      snackPosition: SnackPosition.BOTTOM,
      margin: const EdgeInsets.all(16),
      borderRadius: 12,
    );
  }

  void _goNext() async {
    if (!validateStep()) return;
    if (currentStep < 2) {
      _stepAnimController.reset();
      setState(() => currentStep++);
      _stepAnimController.forward();
      return;
    }
    // Submit
    if (selectedDays.isEmpty) {
      _showError("Add at least one availability day");
      return;
    }
    final stadiumData = {
      "name": nameController.text,
      "description": descController.text,
      "price_per_hour": double.tryParse(priceController.text) ?? 0.0,
      "rating": double.tryParse(ratingController.text),
      "latitude": stadiumLatitude,
      "longitude": stadiumLongitude,
      "location": locationController.text,
      "admin_id": selectedUserId,
      "availability": selectedDays
          .map(
            (d) => {
              "day": d.day,
              "open": d.openTime.format(context),
              "close": d.closeTime.format(context),
            },
          )
          .toList(),
    };
    try {
      Get.dialog(
        const Center(
          child: CircularProgressIndicator(color: Color(0xFF69FF47)),
        ),
        barrierDismissible: false,
      );
      await superController.addStadium(stadiumData, stadiumImages ?? []);

      Get.back(); // ✅ close loading dialog
      Get.offAllNamed("/superadmin"); // ✅ go to home
      Get.snackbar(
        "Success",
        "Stadium added successfully",
        backgroundColor: const Color(0xFF0A1A0A),
        colorText: const Color(0xFF69FF47),
      );
    } catch (e) {
      Get.offAllNamed("/superadmin");
      _showError(e.toString());
    }
  }

  void _goBack() {
    if (currentStep > 0) {
      _stepAnimController.reset();
      setState(() => currentStep--);
      _stepAnimController.forward();
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // BUILD
  // ─────────────────────────────────────────────────────────────────────────

  @override
  Widget build(BuildContext context) {
    if (locationPermission != true || cameraPosition == null) {
      return _LoadingScreen(errorText: errorText, onRetry: getLocation);
    }

    final meta = _stepMeta[currentStep];
    final Color accentColor = meta['color'] as Color;

    return Scaffold(
      backgroundColor: const Color(0xFF070D14),
      body: SafeArea(
        child: Column(
          children: [
            // ── Top Bar ────────────────────────────────────────────────
            _AddStadiumTopBar(
              currentStep: currentStep,
              stepMeta: _stepMeta,
              accentColor: accentColor,
            ),

            // ── Step progress ─────────────────────────────────────────
            _StepProgressBar(currentStep: currentStep, stepMeta: _stepMeta),

            const SizedBox(height: 8),

            // ── Step content ──────────────────────────────────────────
            Expanded(
              child: FadeTransition(
                opacity: _fadeAnim,
                child: _buildStepContent(accentColor),
              ),
            ),

            // ── Bottom nav ────────────────────────────────────────────
            _BottomNav(
              currentStep: currentStep,
              accentColor: accentColor,
              onBack: _goBack,
              onNext: _goNext,
              isLast: currentStep == 2,
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildStepContent(Color accentColor) {
    switch (currentStep) {
      case 0:
        return _StepLocation(
          cameraPosition: cameraPosition!,
          markers: markers,
          stadiumLatitude: stadiumLatitude,
          stadiumLongitude: stadiumLongitude,
          accentColor: accentColor,
          onLocationPicked: (latlng) {
            setState(() {
              stadiumLatitude = latlng.latitude;
              stadiumLongitude = latlng.longitude;
              markers = {
                Marker(
                  markerId: const MarkerId("stadium"),
                  position: latlng,
                  icon: BitmapDescriptor.defaultMarkerWithHue(
                    BitmapDescriptor.hueAzure,
                  ),
                ),
              };
            });
          },
        );
      case 1:
        return _StepDetails(
          nameController: nameController,
          descController: descController,
          priceController: priceController,
          ratingController: ratingController,
          locationController: locationController,
          users: users,
          selectedUserId: selectedUserId,
          accentColor: accentColor,
          onUserChanged: (val) => setState(() => selectedUserId = val),
        );
      case 2:
        return _StepMedia(
          stadiumImages: stadiumImages,
          selectedDays: selectedDays,
          accentColor: accentColor,
          onPickImages: pickImages,
          onPickDay: () => pickDay(context),
          onRemoveDay: (d) => setState(() => selectedDays.remove(d)),
          superController: superController,
        );
      default:
        return const SizedBox();
    }
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// TOP BAR
// ─────────────────────────────────────────────────────────────────────────────

class _AddStadiumTopBar extends StatelessWidget {
  final int currentStep;
  final List<Map<String, dynamic>> stepMeta;
  final Color accentColor;

  const _AddStadiumTopBar({
    required this.currentStep,
    required this.stepMeta,
    required this.accentColor,
  });

  @override
  Widget build(BuildContext context) {
    final meta = stepMeta[currentStep];
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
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
                  'Add Stadium',
                  style: TextStyle(
                    color: Colors.white,
                    fontSize: 17,
                    fontWeight: FontWeight.w700,
                    letterSpacing: -0.4,
                  ),
                ),
                Text(
                  meta['subtitle'] as String,
                  style: TextStyle(
                    color: Colors.white.withOpacity(0.4),
                    fontSize: 11,
                  ),
                ),
              ],
            ),
          ),
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
            decoration: BoxDecoration(
              color: accentColor.withOpacity(0.12),
              borderRadius: BorderRadius.circular(20),
              border: Border.all(color: accentColor.withOpacity(0.3)),
            ),
            child: Text(
              'Step ${currentStep + 1}/3',
              style: TextStyle(
                color: accentColor,
                fontSize: 11,
                fontWeight: FontWeight.w700,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// STEP PROGRESS BAR
// ─────────────────────────────────────────────────────────────────────────────

class _StepProgressBar extends StatelessWidget {
  final int currentStep;
  final List<Map<String, dynamic>> stepMeta;

  const _StepProgressBar({required this.currentStep, required this.stepMeta});

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 20, 16, 4),
      child: Row(
        children: List.generate(stepMeta.length, (index) {
          final meta = stepMeta[index];
          final isCompleted = index < currentStep;
          final isActive = index == currentStep;
          final color = meta['color'] as Color;

          return Expanded(
            child: Padding(
              padding: EdgeInsets.only(
                right: index < stepMeta.length - 1 ? 8 : 0,
              ),
              child: Column(
                children: [
                  Row(
                    children: [
                      AnimatedContainer(
                        duration: const Duration(milliseconds: 300),
                        width: isActive ? 28 : 24,
                        height: isActive ? 28 : 24,
                        decoration: BoxDecoration(
                          color: isCompleted
                              ? color
                              : isActive
                              ? color.withOpacity(0.2)
                              : const Color(0xFF0F1923),
                          shape: BoxShape.circle,
                          border: Border.all(
                            color: isCompleted || isActive
                                ? color
                                : Colors.white.withOpacity(0.1),
                            width: 1.5,
                          ),
                        ),
                        child: Icon(
                          isCompleted
                              ? Icons.check_rounded
                              : meta['icon'] as IconData,
                          size: 13,
                          color: isCompleted
                              ? Colors.black
                              : isActive
                              ? color
                              : Colors.white.withOpacity(0.2),
                        ),
                      ),
                      const SizedBox(width: 6),
                      Expanded(
                        child: Text(
                          meta['title'] as String,
                          style: TextStyle(
                            color: isActive
                                ? Colors.white
                                : isCompleted
                                ? color
                                : Colors.white.withOpacity(0.25),
                            fontSize: 11,
                            fontWeight: isActive
                                ? FontWeight.w700
                                : FontWeight.w400,
                          ),
                          overflow: TextOverflow.ellipsis,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  AnimatedContainer(
                    duration: const Duration(milliseconds: 400),
                    height: 2,
                    decoration: BoxDecoration(
                      color: isCompleted || isActive
                          ? color
                          : Colors.white.withOpacity(0.08),
                      borderRadius: BorderRadius.circular(1),
                    ),
                  ),
                ],
              ),
            ),
          );
        }),
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// STEP 1 — LOCATION
// ─────────────────────────────────────────────────────────────────────────────

class _StepLocation extends StatelessWidget {
  final CameraPosition cameraPosition;
  final Set<Marker> markers;
  final double? stadiumLatitude;
  final double? stadiumLongitude;
  final Color accentColor;
  final void Function(LatLng) onLocationPicked;

  const _StepLocation({
    required this.cameraPosition,
    required this.markers,
    required this.stadiumLatitude,
    required this.stadiumLongitude,
    required this.accentColor,
    required this.onLocationPicked,
  });

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Instruction banner
          Container(
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              // ignore: deprecated_member_use
              color: accentColor.withOpacity(0.08),
              borderRadius: BorderRadius.circular(14),
              // ignore: deprecated_member_use
              border: Border.all(color: accentColor.withOpacity(0.2)),
            ),
            child: Row(
              children: [
                Icon(Icons.touch_app_rounded, color: accentColor, size: 20),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(
                    'Long-press anywhere on the map to pin your stadium location',
                    style: TextStyle(
                      color: Colors.white.withOpacity(0.75),
                      fontSize: 12,
                      height: 1.4,
                    ),
                  ),
                ),
              ],
            ),
          ),

          const SizedBox(height: 14),

          // Map
          ClipRRect(
            borderRadius: BorderRadius.circular(18),
            child: Container(
              height: 300,
              decoration: BoxDecoration(
                border: Border.all(
                  color: stadiumLatitude != null
                      ? accentColor.withOpacity(0.4)
                      : Colors.white.withOpacity(0.08),
                ),
                borderRadius: BorderRadius.circular(18),
              ),
              child: GoogleMap(
                initialCameraPosition: cameraPosition,
                markers: markers,
                onLongPress: (latlng) {
                  showDialog(
                    context: context,
                    builder: (_) => _ConfirmDialog(
                      accentColor: accentColor,
                      onConfirm: () {
                        Navigator.pop(context);
                        onLocationPicked(latlng);
                      },
                    ),
                  );
                },
              ),
            ),
          ),

          const SizedBox(height: 14),

          // Coordinates display
          AnimatedContainer(
            duration: const Duration(milliseconds: 300),
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: stadiumLatitude != null
                  ? const Color(0xFF69FF47).withOpacity(0.08)
                  : const Color(0xFF0F1923),
              borderRadius: BorderRadius.circular(14),
              border: Border.all(
                color: stadiumLatitude != null
                    ? const Color(0xFF69FF47).withOpacity(0.25)
                    : Colors.white.withOpacity(0.05),
              ),
            ),
            child: Row(
              children: [
                Icon(
                  stadiumLatitude != null
                      ? Icons.check_circle_rounded
                      : Icons.radio_button_unchecked_rounded,
                  color: stadiumLatitude != null
                      ? const Color(0xFF69FF47)
                      : Colors.white.withOpacity(0.2),
                  size: 20,
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: stadiumLatitude != null
                      ? Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text(
                              'Location Pinned',
                              style: TextStyle(
                                color: Color(0xFF69FF47),
                                fontSize: 13,
                                fontWeight: FontWeight.w600,
                              ),
                            ),
                            Text(
                              'Lat: ${stadiumLatitude!.toStringAsFixed(6)}  '
                              'Lng: ${stadiumLongitude!.toStringAsFixed(6)}',
                              style: TextStyle(
                                color: Colors.white.withOpacity(0.4),
                                fontSize: 10,
                              ),
                            ),
                          ],
                        )
                      : Text(
                          'No location selected yet',
                          style: TextStyle(
                            color: Colors.white.withOpacity(0.3),
                            fontSize: 12,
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

// ─────────────────────────────────────────────────────────────────────────────
// STEP 2 — DETAILS
// ─────────────────────────────────────────────────────────────────────────────

class _StepDetails extends StatelessWidget {
  final TextEditingController nameController;
  final TextEditingController descController;
  final TextEditingController priceController;
  final TextEditingController ratingController;
  final TextEditingController locationController;
  final List users;
  final String? selectedUserId;
  final Color accentColor;
  final void Function(String?) onUserChanged;

  const _StepDetails({
    required this.nameController,
    required this.descController,
    required this.priceController,
    required this.ratingController,
    required this.locationController,
    required this.users,
    required this.selectedUserId,
    required this.accentColor,
    required this.onUserChanged,
  });

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _SectionLabel(label: 'Basic Info', color: accentColor),
          const SizedBox(height: 10),
          _DarkTextField(
            controller: nameController,
            label: 'Stadium Name',
            hint: 'e.g. Al-Rayyan Arena',
            icon: Icons.stadium_rounded,
            accentColor: accentColor,
          ),
          const SizedBox(height: 10),
          _DarkTextField(
            controller: locationController,
            label: 'Location Name',
            hint: 'e.g. Riyadh, Saudi Arabia',
            icon: Icons.place_rounded,
            accentColor: accentColor,
          ),
          const SizedBox(height: 10),
          _DarkTextField(
            controller: descController,
            label: 'Description',
            hint: 'Describe the stadium...',
            icon: Icons.description_rounded,
            accentColor: accentColor,
            maxLines: 3,
          ),
          const SizedBox(height: 18),
          _SectionLabel(label: 'Pricing & Rating', color: accentColor),
          const SizedBox(height: 10),
          Row(
            children: [
              Expanded(
                child: _DarkTextField(
                  controller: priceController,
                  label: 'Price / Hour',
                  hint: '0.00',
                  icon: Icons.attach_money_rounded,
                  accentColor: accentColor,
                  keyboardType: TextInputType.number,
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: _DarkTextField(
                  controller: ratingController,
                  label: 'Rating (0-5)',
                  hint: '4.5',
                  icon: Icons.star_rounded,
                  accentColor: accentColor,
                  keyboardType: TextInputType.number,
                ),
              ),
            ],
          ),
          const SizedBox(height: 18),
          _SectionLabel(label: 'Assign Admin', color: accentColor),
          const SizedBox(height: 10),
          _DarkDropdown(
            value: selectedUserId,
            hint: 'Select Admin User',
            users: users,
            accentColor: accentColor,
            onChanged: onUserChanged,
          ),
          const SizedBox(height: 16),
        ],
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// STEP 3 — MEDIA
// ─────────────────────────────────────────────────────────────────────────────

class _StepMedia extends StatelessWidget {
  final List<XFile>? stadiumImages;
  final List<DayAvailability> selectedDays;
  final Color accentColor;
  final VoidCallback onPickImages;
  final VoidCallback onPickDay;
  final void Function(DayAvailability) onRemoveDay;
  final Superadminstadiumcontrollers superController;

  const _StepMedia({
    required this.stadiumImages,
    required this.selectedDays,
    required this.accentColor,
    required this.onPickImages,
    required this.onPickDay,
    required this.onRemoveDay,
    required this.superController,
  });

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          _SectionLabel(label: 'Stadium Photos', color: accentColor),
          const SizedBox(height: 10),

          // Image picker button
          GestureDetector(
            onTap: onPickImages,
            child: Container(
              height: 100,
              decoration: BoxDecoration(
                color: accentColor.withOpacity(0.06),
                borderRadius: BorderRadius.circular(16),
                border: Border.all(
                  color: accentColor.withOpacity(0.25),
                  style: BorderStyle.solid,
                  width: 1.5,
                ),
              ),
              child: Center(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Icon(
                      Icons.add_photo_alternate_rounded,
                      color: accentColor,
                      size: 28,
                    ),
                    const SizedBox(height: 6),
                    Text(
                      stadiumImages != null && stadiumImages!.isNotEmpty
                          ? 'Tap to change photos'
                          : 'Tap to add photos',
                      style: TextStyle(
                        color: accentColor,
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                  ],
                ),
              ),
            ),
          ),

          if (stadiumImages != null && stadiumImages!.isNotEmpty) ...[
            const SizedBox(height: 12),
            SizedBox(
              height: 90,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: stadiumImages!.length,
                separatorBuilder: (_, __) => const SizedBox(width: 8),
                itemBuilder: (_, i) {
                  return ClipRRect(
                    borderRadius: BorderRadius.circular(12),
                    child: Stack(
                      children: [
                        Image.file(
                          File(stadiumImages![i].path),
                          width: 80,
                          height: 90,
                          fit: BoxFit.cover,
                        ),
                        Positioned(
                          top: 4,
                          right: 4,
                          child: Container(
                            width: 18,
                            height: 18,
                            decoration: const BoxDecoration(
                              color: Color(0xFF69FF47),
                              shape: BoxShape.circle,
                            ),
                            child: const Icon(
                              Icons.check_rounded,
                              size: 12,
                              color: Colors.black,
                            ),
                          ),
                        ),
                      ],
                    ),
                  );
                },
              ),
            ),
            Text(
              '${stadiumImages!.length} photo${stadiumImages!.length > 1 ? 's' : ''} selected',
              style: TextStyle(
                color: Colors.white.withOpacity(0.35),
                fontSize: 11,
              ),
            ),
          ],

          const SizedBox(height: 24),
          _SectionLabel(label: 'Availability Schedule', color: accentColor),
          const SizedBox(height: 10),

          // Add day button
          GestureDetector(
            onTap: onPickDay,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
              decoration: BoxDecoration(
                color: const Color(0xFFB47AFF).withOpacity(0.08),
                borderRadius: BorderRadius.circular(14),
                border: Border.all(
                  color: const Color(0xFFB47AFF).withOpacity(0.25),
                ),
              ),
              child: Row(
                children: [
                  Container(
                    width: 34,
                    height: 34,
                    decoration: BoxDecoration(
                      color: const Color(0xFFB47AFF).withOpacity(0.15),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: const Icon(
                      Icons.add_rounded,
                      color: Color(0xFFB47AFF),
                      size: 20,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text(
                        'Add Availability Day',
                        style: TextStyle(
                          color: Colors.white,
                          fontSize: 13,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                      Text(
                        '${selectedDays.length} day${selectedDays.length != 1 ? 's' : ''} added',
                        style: TextStyle(
                          color: Colors.white.withOpacity(0.35),
                          fontSize: 11,
                        ),
                      ),
                    ],
                  ),
                  const Spacer(),
                  Icon(
                    Icons.chevron_right_rounded,
                    color: const Color(0xFFB47AFF).withOpacity(0.5),
                    size: 18,
                  ),
                ],
              ),
            ),
          ),

          if (selectedDays.isNotEmpty) ...[
            const SizedBox(height: 10),
            ...selectedDays.map(
              (d) => _DayCard(
                day: d,
                onRemove: () => onRemoveDay(d),
                context: context,
              ),
            ),
          ],

          Obx(() {
            final err = superController.errorMessage.value;
            if (err.isEmpty) return const SizedBox();
            return Padding(
              padding: const EdgeInsets.only(top: 12),
              child: Container(
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: const Color(0xFFFF5252).withOpacity(0.1),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(
                    color: const Color(0xFFFF5252).withOpacity(0.3),
                  ),
                ),
                child: Row(
                  children: [
                    const Icon(
                      Icons.error_rounded,
                      color: Color(0xFFFF5252),
                      size: 16,
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: Text(
                        err,
                        style: const TextStyle(
                          color: Color(0xFFFF5252),
                          fontSize: 12,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            );
          }),

          const SizedBox(height: 16),
        ],
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// BOTTOM NAV
// ─────────────────────────────────────────────────────────────────────────────

class _BottomNav extends StatelessWidget {
  final int currentStep;
  final Color accentColor;
  final VoidCallback onBack;
  final VoidCallback onNext;
  final bool isLast;

  const _BottomNav({
    required this.currentStep,
    required this.accentColor,
    required this.onBack,
    required this.onNext,
    required this.isLast,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 16),
      decoration: BoxDecoration(
        color: const Color(0xFF08111A),
        border: Border(top: BorderSide(color: Colors.white.withOpacity(0.06))),
      ),
      child: Row(
        children: [
          if (currentStep > 0)
            Expanded(
              child: GestureDetector(
                onTap: onBack,
                child: Container(
                  height: 50,
                  decoration: BoxDecoration(
                    color: const Color(0xFF0F1923),
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(color: Colors.white.withOpacity(0.08)),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(
                        Icons.arrow_back_ios_new_rounded,
                        size: 14,
                        color: Colors.white.withOpacity(0.6),
                      ),
                      const SizedBox(width: 6),
                      Text(
                        'Back',
                        style: TextStyle(
                          color: Colors.white.withOpacity(0.6),
                          fontWeight: FontWeight.w600,
                          fontSize: 14,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          if (currentStep > 0) const SizedBox(width: 12),
          Expanded(
            flex: 2,
            child: GestureDetector(
              onTap: onNext,
              child: Container(
                height: 50,
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    colors: [accentColor, accentColor.withOpacity(0.7)],
                  ),
                  borderRadius: BorderRadius.circular(14),
                  boxShadow: [
                    BoxShadow(
                      color: accentColor.withOpacity(0.3),
                      blurRadius: 12,
                      offset: const Offset(0, 4),
                    ),
                  ],
                ),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    Text(
                      isLast ? 'Submit Stadium' : 'Continue',
                      style: const TextStyle(
                        color: Colors.black,
                        fontWeight: FontWeight.w800,
                        fontSize: 14,
                        letterSpacing: -0.3,
                      ),
                    ),
                    const SizedBox(width: 6),
                    Icon(
                      isLast
                          ? Icons.check_rounded
                          : Icons.arrow_forward_ios_rounded,
                      size: 14,
                      color: Colors.black,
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

// ─────────────────────────────────────────────────────────────────────────────
// SMALL REUSABLE WIDGETS
// ─────────────────────────────────────────────────────────────────────────────

class _SectionLabel extends StatelessWidget {
  final String label;
  final Color color;

  const _SectionLabel({required this.label, required this.color});

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Container(
          width: 3,
          height: 14,
          decoration: BoxDecoration(
            color: color,
            borderRadius: BorderRadius.circular(2),
          ),
        ),
        const SizedBox(width: 8),
        Text(
          label.toUpperCase(),
          style: TextStyle(
            color: Colors.white.withOpacity(0.5),
            fontSize: 10,
            fontWeight: FontWeight.w700,
            letterSpacing: 1.5,
          ),
        ),
      ],
    );
  }
}

class _DarkTextField extends StatelessWidget {
  final TextEditingController controller;
  final String label;
  final String hint;
  final IconData icon;
  final Color accentColor;
  final TextInputType? keyboardType;
  final int maxLines;

  const _DarkTextField({
    required this.controller,
    required this.label,
    required this.hint,
    required this.icon,
    required this.accentColor,
    this.keyboardType,
    this.maxLines = 1,
  });

  @override
  Widget build(BuildContext context) {
    return TextField(
      controller: controller,
      keyboardType: keyboardType,
      maxLines: maxLines,
      style: const TextStyle(color: Colors.white, fontSize: 14),
      decoration: InputDecoration(
        labelText: label,
        hintText: hint,
        labelStyle: TextStyle(
          color: Colors.white.withOpacity(0.4),
          fontSize: 12,
        ),
        hintStyle: TextStyle(
          color: Colors.white.withOpacity(0.2),
          fontSize: 13,
        ),
        prefixIcon: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 12),
          child: Icon(icon, color: accentColor.withOpacity(0.7), size: 18),
        ),
        prefixIconConstraints: const BoxConstraints(minWidth: 0, minHeight: 0),
        filled: true,
        fillColor: const Color(0xFF0F1923),
        contentPadding: const EdgeInsets.symmetric(
          horizontal: 16,
          vertical: 14,
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: BorderSide(color: Colors.white.withOpacity(0.07)),
        ),
        focusedBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(14),
          borderSide: BorderSide(
            color: accentColor.withOpacity(0.5),
            width: 1.5,
          ),
        ),
      ),
    );
  }
}

class _DarkDropdown extends StatelessWidget {
  final String? value;
  final String hint;
  final List users;
  final Color accentColor;
  final void Function(String?) onChanged;

  const _DarkDropdown({
    required this.value,
    required this.hint,
    required this.users,
    required this.accentColor,
    required this.onChanged,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 4),
      decoration: BoxDecoration(
        color: const Color(0xFF0F1923),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(
          color: value != null
              ? accentColor.withOpacity(0.4)
              : Colors.white.withOpacity(0.07),
        ),
      ),
      child: DropdownButtonHideUnderline(
        child: DropdownButton<String>(
          value: value,
          hint: Text(
            hint,
            style: TextStyle(
              color: Colors.white.withOpacity(0.25),
              fontSize: 13,
            ),
          ),
          isExpanded: true,
          dropdownColor: const Color(0xFF0F1923),
          icon: Icon(
            Icons.expand_more_rounded,
            color: Colors.white.withOpacity(0.4),
            size: 20,
          ),
          items: users.map<DropdownMenuItem<String>>((user) {
            return DropdownMenuItem<String>(
              value: user['user_id'].toString(),
              child: Text(
                user['name'],
                style: const TextStyle(color: Colors.white, fontSize: 14),
              ),
            );
          }).toList(),
          onChanged: onChanged,
        ),
      ),
    );
  }
}

class _DayCard extends StatelessWidget {
  final DayAvailability day;
  final VoidCallback onRemove;
  final BuildContext context;

  const _DayCard({
    required this.day,
    required this.onRemove,
    required this.context,
  });

  @override
  Widget build(BuildContext _) {
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      decoration: BoxDecoration(
        color: const Color(0xFF0F1923),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: Colors.white.withOpacity(0.06)),
      ),
      child: Row(
        children: [
          Container(
            width: 34,
            height: 34,
            decoration: BoxDecoration(
              color: const Color(0xFFB47AFF).withOpacity(0.15),
              borderRadius: BorderRadius.circular(9),
            ),
            child: const Icon(
              Icons.calendar_today_rounded,
              color: Color(0xFFB47AFF),
              size: 16,
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  day.day,
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 13,
                    fontWeight: FontWeight.w600,
                  ),
                ),
                Text(
                  '${day.openTime.format(context)} — ${day.closeTime.format(context)}',
                  style: TextStyle(
                    color: Colors.white.withOpacity(0.4),
                    fontSize: 11,
                  ),
                ),
              ],
            ),
          ),
          GestureDetector(
            onTap: onRemove,
            child: Container(
              width: 28,
              height: 28,
              decoration: BoxDecoration(
                color: const Color(0xFFFF5252).withOpacity(0.1),
                borderRadius: BorderRadius.circular(8),
              ),
              child: const Icon(
                Icons.close_rounded,
                color: Color(0xFFFF5252),
                size: 14,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _ConfirmDialog extends StatelessWidget {
  final Color accentColor;
  final VoidCallback onConfirm;

  const _ConfirmDialog({required this.accentColor, required this.onConfirm});

  @override
  Widget build(BuildContext context) {
    return Dialog(
      backgroundColor: const Color(0xFF0F1923),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Container(
              width: 52,
              height: 52,
              decoration: BoxDecoration(
                color: accentColor.withOpacity(0.15),
                shape: BoxShape.circle,
              ),
              child: Icon(
                Icons.location_on_rounded,
                color: accentColor,
                size: 26,
              ),
            ),
            const SizedBox(height: 16),
            const Text(
              'Confirm Location',
              style: TextStyle(
                color: Colors.white,
                fontSize: 16,
                fontWeight: FontWeight.w700,
              ),
            ),
            const SizedBox(height: 8),
            Text(
              'Set this as the stadium location?',
              style: TextStyle(
                color: Colors.white.withOpacity(0.45),
                fontSize: 13,
              ),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 20),
            Row(
              children: [
                Expanded(
                  child: GestureDetector(
                    onTap: () => Navigator.pop(context),
                    child: Container(
                      height: 44,
                      decoration: BoxDecoration(
                        color: Colors.white.withOpacity(0.05),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: Center(
                        child: Text(
                          'Cancel',
                          style: TextStyle(
                            color: Colors.white.withOpacity(0.6),
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: GestureDetector(
                    onTap: onConfirm,
                    child: Container(
                      height: 44,
                      decoration: BoxDecoration(
                        color: accentColor,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: const Center(
                        child: Text(
                          'Confirm',
                          style: TextStyle(
                            color: Colors.black,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// LOADING / ERROR SCREEN
// ─────────────────────────────────────────────────────────────────────────────

class _LoadingScreen extends StatelessWidget {
  final String? errorText;
  final VoidCallback onRetry;

  const _LoadingScreen({required this.errorText, required this.onRetry});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFF070D14),
      body: Center(
        child: Padding(
          padding: const EdgeInsets.all(32),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Container(
                width: 72,
                height: 72,
                decoration: BoxDecoration(
                  color: const Color(0xFF00E5FF).withOpacity(0.1),
                  shape: BoxShape.circle,
                  border: Border.all(
                    color: const Color(0xFF00E5FF).withOpacity(0.3),
                  ),
                ),
                child: errorText != null
                    ? const Icon(
                        Icons.location_off_rounded,
                        color: Color(0xFFFF6B35),
                        size: 32,
                      )
                    : const CircularProgressIndicator(
                        color: Color(0xFF00E5FF),
                        strokeWidth: 2,
                      ),
              ),
              const SizedBox(height: 20),
              Text(
                errorText ?? 'Getting your location...',
                style: TextStyle(
                  color: Colors.white.withOpacity(0.7),
                  fontSize: 14,
                  textBaseline: TextBaseline.alphabetic,
                ),
                textAlign: TextAlign.center,
              ),
              if (errorText != null) ...[
                const SizedBox(height: 20),
                GestureDetector(
                  onTap: onRetry,
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 24,
                      vertical: 12,
                    ),
                    decoration: BoxDecoration(
                      color: const Color(0xFF00E5FF).withOpacity(0.15),
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(
                        color: const Color(0xFF00E5FF).withOpacity(0.4),
                      ),
                    ),
                    child: const Text(
                      'Retry',
                      style: TextStyle(
                        color: Color(0xFF00E5FF),
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}
