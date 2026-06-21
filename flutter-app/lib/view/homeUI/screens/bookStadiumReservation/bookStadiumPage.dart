import 'dart:io';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:get/get.dart';
import 'package:image_picker/image_picker.dart';
import 'package:stadiumreservationsystem/controllers/StorageService.dart';
import 'package:stadiumreservationsystem/controllers/authControllers.dart';
import 'package:stadiumreservationsystem/controllers/playerPointsController.dart';
import 'package:stadiumreservationsystem/controllers/playerStadiumcontroller.dart';
import 'package:stadiumreservationsystem/controllers/reserveStadiumController.dart';
import 'package:stadiumreservationsystem/view/widgets/stadium_buttons.dart';
import 'widgets/booking_step_bar.dart';
import 'widgets/timeline_bar.dart';
import 'widgets/payment_method_card.dart';

// ─────────────────────────────────────────────────────────────────────────────
// PALETTE
// ─────────────────────────────────────────────────────────────────────────────
const _bg = Color(0xFF0D1117);
const _card = Color(0xFF1A1F2E);
const _surface = Color(0xFF141824);
const _green = Color(0xFF00E676);
const _blue = Color(0xFF60A5FA);
const _yellow = Color(0xFFFBBF24);
const _purple = Color(0xFFA78BFA);
const _red = Color(0xFFEF4444);
const _gold = Color(0xFFFFD700);
const _teal = Color(0xFF34D399);

// ─────────────────────────────────────────────────────────────────────────────
// PAGE
// ─────────────────────────────────────────────────────────────────────────────

class StadiumReservationPage extends StatefulWidget {
  const StadiumReservationPage({super.key});

  @override
  State<StadiumReservationPage> createState() => _StadiumReservationState();
}

class _StadiumReservationState extends State<StadiumReservationPage>
    with TickerProviderStateMixin {
  var data;
  final playercontroller = Get.find<PlayerStadiumcontroller>();
  final reserveController = Get.find<reserveStadiumcontroller>();
  final authcontroller = Get.find<Authcontroller>();
  final storage = Get.find<StorageService>();
  final noteController = TextEditingController();
  final pointsController = Get.find<PlayerPointsController>();

  DateTime? pickedDate;
  TimeOfDay? startTime;
  TimeOfDay? endTime;
  List timeSlots = [];
  String? openTime;
  String? closeTime;
  int _step = 0;
  File? _selectedImage;
  String? selectedMethod;
  int _imageIndex = 0;
  bool _usePoints = false;
  Map<dynamic, dynamic> rules = {};

  late AnimationController _slideCtrl;
  late Animation<Offset> _slideAnim;
  late Animation<double> _fadeAnim;
  late AnimationController _pointsCtrl;
  late Animation<double> _pointsScale;

  // ── Rule helpers ──────────────────────────────────────────────────────
  String _rv(String key, String fallback) {
    final v = rules[key];
    return v?.toString().isNotEmpty == true ? v.toString() : fallback;
  }

  bool _rb(String key, bool fallback) {
    final v = rules[key];
    if (v == null) return fallback;
    if (v is bool) return v;
    return v.toString().toLowerCase() == 'true';
  }

  Future<void> _fetchRules() async {
    final r = await pointsController.getSettings();
    if (mounted) setState(() => rules = r);
  }

  @override
  void initState() {
    super.initState();
    _fetchRules();

    _slideCtrl = AnimationController(
        vsync: this, duration: const Duration(milliseconds: 380));
    _slideAnim = Tween<Offset>(begin: const Offset(0.08, 0), end: Offset.zero)
        .animate(CurvedAnimation(parent: _slideCtrl, curve: Curves.easeOut));
    _fadeAnim = CurvedAnimation(parent: _slideCtrl, curve: Curves.easeOut);

    _pointsCtrl = AnimationController(
        vsync: this, duration: const Duration(milliseconds: 200));
    _pointsScale = Tween<double>(begin: 1.0, end: 1.04)
        .animate(CurvedAnimation(parent: _pointsCtrl, curve: Curves.easeOut));

    _slideCtrl.forward();
    _initLoad();
  }

  @override
  void dispose() {
    _slideCtrl.dispose();
    _pointsCtrl.dispose();
    noteController.dispose();
    super.dispose();
  }

  void _goToStep(int step) {
    _slideCtrl.reset();
    setState(() => _step = step);
    _slideCtrl.forward();
  }

  Future<void> _initLoad() async {
    await reserveController.checkUserBookings();
    await _checkBookAvailable();
    final slots = await playercontroller.getTimeSlots();
    await pointsController.fetchPlayerPoints();
    if (mounted) setState(() => timeSlots = slots);
  }

  Future<void> _checkBookAvailable() async {
    if (storage.getBookId().isNotEmpty) {
      Get.snackbar('Info', 'Existing booking found. Fetching details...',
          backgroundColor: _blue,
          colorText: Colors.white,
          snackPosition: SnackPosition.BOTTOM);
      try {
        final bookingData =
            await reserveController.fetchBookingData(storage.getBookId());
        if (mounted) setState(() => data = bookingData);
        final hasPending = await reserveController
            .checkStadiumreservationPayment(storage.getBookId());
        if (hasPending) {
          _goToStep(1);
        } else {
          storage.clearBookId();
          _goToStep(0);
        }
      } catch (e) {
        Get.snackbar('Error', 'Failed to fetch booking data - $e');
      }
    } else {
      if (mounted) setState(() => data = Get.arguments);
      _goToStep(0);
    }
  }

  // ── Helpers ───────────────────────────────────────────────────────────
  int _toMins(String t) {
    final p = t.split(':');
    return int.parse(p[0]) * 60 + int.parse(p[1]);
  }

  bool _withinHours(TimeOfDay t) {
    final open = _toMins(openTime!);
    final close = _toMins(closeTime!);
    final sel = t.hour * 60 + t.minute;
    return sel >= open && sel < close;
  }

  double getDiscount(
  String dayName,
  TimeOfDay startTime,
  TimeOfDay endTime,
  List discounts,
) {
  final sMin = startTime.hour * 60 + startTime.minute;
  final eMin = endTime.hour * 60 + endTime.minute;

  double discountPercent = 0;

  for (final d in discounts) {
    if (d['day_of_week'] == dayName &&
        d['isActive'] == true) {

      final dstart = _toMins(d['startTime']);
      final dend = _toMins(d['endTime']);

      final overlaps = sMin < dend && eMin > dstart;

      if (overlaps) {
        discountPercent =
            (d['discountPercent'] ?? 0).toDouble();
      }
    }
  }

  return discountPercent;
}
  double getTotalPrice() {
  if (startTime == null || endTime == null) return 0;

  final diff =
      (endTime!.hour * 60 + endTime!.minute) -
      (startTime!.hour * 60 + startTime!.minute);

  if (diff <= 0) return 0;

  final hours = diff / 60;

  final price =
      hours * double.parse(data['price_per_hour'].toString());

  final dayName = _getDayName(pickedDate!.weekday);

  final discount = getDiscount(
    dayName,
    startTime!,
    endTime!,
    _discounts,
  );

  return price * ((100 - discount) / 100);
}

  double getDiscountedPrice(double total) {
    if (!_usePoints) return total;
    final points = pointsController.points.value;
    final earnRate = (double.tryParse(_rv('points_earn_rate', '1')) ?? 1) / 10;
    double discount = points * earnRate;
    final maxPct =
        (double.tryParse(_rv('points_max_redeem_percentage', '30')) ?? 30) /
            100;
    if (discount > total * maxPct) discount = total * maxPct;
    final result = total - discount;
    return result < 0 ? 0 : result;
  }

  double get _maxDiscount {
    final total = getTotalPrice() > 0
        ? getTotalPrice()
        : (double.tryParse(storage.getPrice().toString()) ?? 0);
    final points = pointsController.points.value;
    final earnRate = (double.tryParse(_rv('points_earn_rate', '1')) ?? 1) / 10;
    double d = points * earnRate;
    final maxPct =
        (double.tryParse(_rv('points_max_redeem_percentage', '30')) ?? 30) /
            100;
    if (d > total * maxPct) d = total * maxPct;
    return d;
  }

  int get _pointsValue => pointsController.points.value;

  bool _rangeTaken(TimeOfDay s, TimeOfDay e) {
    if (pickedDate == null) return false;
    final selDate = '${pickedDate!.year.toString().padLeft(4, '0')}-'
        '${pickedDate!.month.toString().padLeft(2, '0')}-'
        '${pickedDate!.day.toString().padLeft(2, '0')}';
    final sMin = s.hour * 60 + s.minute;
    final eMin = e.hour * 60 + e.minute;
    for (final t in timeSlots) {
      if (t['booking_date'] == selDate) {
        final sB = _toMins(t['start_time']);
        final eB = _toMins(t['end_time']);
        if (sMin < eB && eMin > sB) return true;
      }
    }
    return false;
  }

  String _getDayName(int w) => [
        'Monday',
        'Tuesday',
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
        'Sunday'
      ][w - 1];

  String _fmtTime(TimeOfDay t) =>
      '${t.hour.toString().padLeft(2, '0')}:${t.minute.toString().padLeft(2, '0')}';

  String _monthName(int m) => [
        'Jan',
        'Feb',
        'Mar',
        'Apr',
        'May',
        'Jun',
        'Jul',
        'Aug',
        'Sep',
        'Oct',
        'Nov',
        'Dec'
      ][m - 1];

  List<Map<String, String>> get _bookedForDate {
    if (pickedDate == null) return [];
    final selDate = '${pickedDate!.year.toString().padLeft(4, '0')}-'
        '${pickedDate!.month.toString().padLeft(2, '0')}-'
        '${pickedDate!.day.toString().padLeft(2, '0')}';
    return timeSlots
        .where((t) => t['booking_date'] == selDate)
        .map<Map<String, String>>((t) => {
              'start': t['start_time'].toString().substring(0, 5),
              'end': t['end_time'].toString().substring(0, 5),
            })
        .toList();
  }

  List<dynamic> get _images {
    if (data == null) return [];
    final imgs = data['images'];
    return (imgs is List && imgs.isNotEmpty) ? imgs : [];
  }

  List<Map<String, dynamic>> get _discounts {
    final d = data['discounts'];
    return (d is List) ? List<Map<String, dynamic>>.from(d) : [];
  }

  Widget _buildDiscount() {
    final discounts = _discounts;
    if (discounts.isEmpty) return const SizedBox.shrink();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const SizedBox(height: 20),
        _SectionLabel(label: 'DISCOUNTS'),
        const SizedBox(height: 10),
        Column(
          children: discounts.map((d) {
            final name = d['name'];
            final start = (d['startTime'] ?? '').toString();
            final end = (d['endTime'] ?? '').toString();
            final day = (d['day_of_week'] ?? 'All days').toString();
            final isActive = d['isActive'] == true;
            final percentage = d['discountPercent'];
            return Container(
              width: double.infinity,
              margin: const EdgeInsets.only(bottom: 12),
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(16),
                gradient: isActive
                    ? LinearGradient(
                        colors: [
                          _purple.withOpacity(0.22),
                          _purple.withOpacity(0.08),
                        ],
                      )
                    : LinearGradient(
                        colors: [
                          Colors.red.withOpacity(0.15),
                          Colors.red.withOpacity(0.05),
                        ],
                      ),
                border: Border.all(
                  color: isActive
                      ? _purple.withOpacity(0.4)
                      : Colors.red.withOpacity(0.4),
                ),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  /// Top Row
                  Row(
                    children: [
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 10,
                          vertical: 6,
                        ),
                        decoration: BoxDecoration(
                          color: isActive
                              ? _purple.withOpacity(0.25)
                              : Colors.red.withOpacity(0.25),
                          borderRadius: BorderRadius.circular(30),
                        ),
                        child: Text(
                          '$percentage% OFF',
                          style: TextStyle(
                            color: isActive ? _purple : Colors.red,
                            fontWeight: FontWeight.bold,
                            fontSize: 12,
                          ),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Text(
                          name,
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 15,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                      Container(
                        padding: const EdgeInsets.symmetric(
                          horizontal: 8,
                          vertical: 4,
                        ),
                        decoration: BoxDecoration(
                          color: isActive
                              ? Colors.green.withOpacity(0.15)
                              : Colors.red.withOpacity(0.15),
                          borderRadius: BorderRadius.circular(20),
                        ),
                        child: Text(
                          isActive ? "ACTIVE" : "INACTIVE",
                          style: TextStyle(
                            color: isActive ? Colors.green : Colors.red,
                            fontSize: 10,
                            fontWeight: FontWeight.bold,
                          ),
                        ),
                      ),
                    ],
                  ),

                  const SizedBox(height: 12),

                  /// Day
                  Row(
                    children: [
                      const Icon(
                        Icons.calendar_today_rounded,
                        size: 15,
                        color: Colors.white70,
                      ),
                      const SizedBox(width: 6),
                      Text(
                        day,
                        style: const TextStyle(
                          color: Colors.white70,
                          fontSize: 13,
                        ),
                      ),
                    ],
                  ),

                  const SizedBox(height: 10),

                  /// Time Range
                  Container(
                    padding: const EdgeInsets.all(10),
                    decoration: BoxDecoration(
                      color: Colors.white.withOpacity(0.05),
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Row(
                      children: [
                        const Icon(
                          Icons.schedule_rounded,
                          color: Colors.amber,
                          size: 18,
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Row(
                            children: [
                              Text(
                                start,
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                              const Padding(
                                padding: EdgeInsets.symmetric(horizontal: 10),
                                child: Icon(
                                  Icons.arrow_forward_rounded,
                                  color: Colors.white54,
                                  size: 18,
                                ),
                              ),
                              Text(
                                end,
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontWeight: FontWeight.w600,
                                ),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            );
          }).toList(),
        ),
      ],
    );
  }

  // ── Pickers ───────────────────────────────────────────────────────────
  Future<void> _pickDate() async {
    final date = await showDatePicker(
      context: context,
      firstDate: DateTime.now(),
      lastDate: DateTime(DateTime.now().year + 1),
      initialDate: DateTime.now(),
      builder: (ctx, child) => Theme(
        data: Theme.of(ctx).copyWith(
            colorScheme: const ColorScheme.dark(
                primary: _green, surface: Color(0xFF1A1F2E))),
        child: child!,
      ),
    );
    if (date == null) return;
    final dayName = _getDayName(date.weekday);
    bool found = false;
    for (final a in data['availability']) {
      if (a['day'] == dayName) {
        setState(() {
          pickedDate = date;
          openTime = a['openTime'];
          closeTime = a['closeTime'];
          startTime = null;
          endTime = null;
        });
        found = true;
        break;
      }
    }
    if (!found) _showError('Stadium is closed on $dayName');
  }

  Future<void> _pickStartTime() async {
    if (pickedDate == null) {
      _showError('Please select a date first');
      return;
    }
    final t = await showTimePicker(
      context: context,
      initialTime: startTime ?? TimeOfDay.now(),
      builder: (ctx, child) => Theme(
        data: Theme.of(ctx).copyWith(
            colorScheme: const ColorScheme.dark(
                primary: _green, surface: Color(0xFF1A1F2E))),
        child: child!,
      ),
    );
    if (t == null) return;
    if (!_withinHours(t)) {
      _showError('Time is outside stadium working hours');
      return;
    }
    setState(() {
      startTime = t;
      endTime = null;
    });
  }

  Future<void> _pickEndTime() async {
    if (startTime == null) {
      _showError('Select start time first');
      return;
    }
    final t = await showTimePicker(
      context: context,
      initialTime: endTime ?? startTime!,
      builder: (ctx, child) => Theme(
        data: Theme.of(ctx).copyWith(
            colorScheme: const ColorScheme.dark(
                primary: _green, surface: Color(0xFF1A1F2E))),
        child: child!,
      ),
    );
    if (t == null) return;
    final sMin = startTime!.hour * 60 + startTime!.minute;
    final eMin = t.hour * 60 + t.minute;
    if (eMin <= sMin) {
      _showError('End time must be after start time');
      return;
    }
    if (eMin - sMin < 60) {
      _showError('Minimum booking duration is 1 hour');
      return;
    }
    if (!_withinHours(t)) {
      _showError('Time is outside stadium working hours');
      return;
    }
    if (_rangeTaken(startTime!, t)) {
      _showError('This time slot is already booked');
      return;
    }
    setState(() => endTime = t);
  }

  void _showError(String msg) {
    Get.snackbar(
      '',
      msg,
      backgroundColor: _red,
      colorText: Colors.white,
      titleText: Row(children: [
        const Icon(Icons.error_outline_rounded, color: Colors.white, size: 16),
        const SizedBox(width: 6),
        Text(msg,
            style: const TextStyle(
                color: Colors.white, fontWeight: FontWeight.w600)),
      ]),
      messageText: const SizedBox.shrink(),
      snackPosition: SnackPosition.BOTTOM,
      margin: const EdgeInsets.all(16),
      borderRadius: 12,
    );
  }

  Future<void> _selectProofImage() async {
    final picker = ImagePicker();
    final file = await picker.pickImage(
        source: ImageSource.gallery, maxWidth: 800, imageQuality: 80);
    if (file != null && mounted)
      setState(() => _selectedImage = File(file.path));
  }

  // ─────────────────────────────────────────────────────────────────────
  // BUILD
  // ─────────────────────────────────────────────────────────────────────

  @override
  Widget build(BuildContext context) {
    return data == null
        ? const Scaffold(
            backgroundColor: _bg,
            body: Center(child: CircularProgressIndicator(color: _green)))
        : Scaffold(
            backgroundColor: _bg,
            body: Column(children: [
              _buildHeader(),
              BookingStepBar(currentStep: _step),
              Expanded(
                  child: FadeTransition(
                opacity: _fadeAnim,
                child: SlideTransition(
                  position: _slideAnim,
                  child: SingleChildScrollView(
                    padding: const EdgeInsets.fromLTRB(20, 4, 20, 100),
                    child: _buildStepContent(),
                  ),
                ),
              )),
            ]),
            bottomSheet: _buildBottomAction(),
          );
  }

  // ── Header ────────────────────────────────────────────────────────────
  Widget _buildHeader() {
    return Container(
      color: _bg,
      child: Column(children: [
        Stack(children: [
          if (_images.isNotEmpty)
            GestureDetector(
              onHorizontalDragEnd: (d) {
                if (d.primaryVelocity == null) return;
                if (d.primaryVelocity! < 0 && _imageIndex < _images.length - 1)
                  setState(() => _imageIndex++);
                else if (d.primaryVelocity! > 0 && _imageIndex > 0)
                  setState(() => _imageIndex--);
              },
              child: AnimatedSwitcher(
                duration: const Duration(milliseconds: 350),
                child: Image.network(
                  storage.serverPath + _images[_imageIndex].toString(),
                  key: ValueKey(_imageIndex),
                  height: 200,
                  width: double.infinity,
                  fit: BoxFit.cover,
                  errorBuilder: (_, __, ___) => Container(
                      height: 200,
                      color: _card,
                      child: const Icon(Icons.stadium_rounded,
                          color: _green, size: 48)),
                ),
              ),
            )
          else
            Container(
                height: 200,
                color: _card,
                child: const Center(
                    child:
                        Icon(Icons.stadium_rounded, color: _green, size: 56))),
          Positioned(
              bottom: 0,
              left: 0,
              right: 0,
              child: Container(
                  height: 100,
                  decoration: const BoxDecoration(
                      gradient: LinearGradient(
                    begin: Alignment.topCenter,
                    end: Alignment.bottomCenter,
                    colors: [Colors.transparent, _bg],
                  )))),
          Positioned(
              top: 0,
              left: 16,
              child: SafeArea(
                  child: GestureDetector(
                onTap: () => Get.back(),
                child: Container(
                    width: 38,
                    height: 38,
                    decoration: BoxDecoration(
                      color: Colors.black.withOpacity(0.5),
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: Colors.white.withOpacity(0.1)),
                    ),
                    child: const Icon(Icons.arrow_back_ios_new_rounded,
                        color: Colors.white, size: 15)),
              ))),
          if (_images.length > 1)
            Positioned(
                bottom: 14,
                left: 0,
                right: 0,
                child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: List.generate(
                        _images.length,
                        (i) => AnimatedContainer(
                              duration: const Duration(milliseconds: 250),
                              margin: const EdgeInsets.symmetric(horizontal: 3),
                              width: i == _imageIndex ? 18 : 5,
                              height: 5,
                              decoration: BoxDecoration(
                                  color: i == _imageIndex
                                      ? _green
                                      : Colors.white.withOpacity(0.35),
                                  borderRadius: BorderRadius.circular(3)),
                            )))),
        ]),
        Padding(
          padding: const EdgeInsets.fromLTRB(20, 0, 20, 0),
          child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Expanded(
                child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                  Text((data['name'] ?? 'Stadium').toString(),
                      style: const TextStyle(
                          color: Colors.white,
                          fontSize: 20,
                          fontWeight: FontWeight.w800,
                          letterSpacing: -0.3)),
                  Row(children: [
                    Icon(Icons.location_on_rounded,
                        color: Colors.white.withOpacity(0.4), size: 13),
                    const SizedBox(width: 3),
                    Text((data['location'] ?? '').toString(),
                        style: TextStyle(
                            color: Colors.white.withOpacity(0.4),
                            fontSize: 12)),
                    const SizedBox(width: 10),
                    const Icon(Icons.star_rounded, color: _yellow, size: 13),
                    Text(' ${data['rating'] ?? '—'}',
                        style: const TextStyle(
                            color: _yellow,
                            fontSize: 12,
                            fontWeight: FontWeight.w600)),
                  ]),
                ])),
            Column(crossAxisAlignment: CrossAxisAlignment.end, children: [
              Text('\$${data['price_per_hour'] ?? '—'}',
                  style: const TextStyle(
                      color: _green,
                      fontSize: 18,
                      fontWeight: FontWeight.w800)),
              Text('per hour',
                  style: TextStyle(
                      color: Colors.white.withOpacity(0.35), fontSize: 11)),
            ]),
          ]),
        ),
      ]),
    );
  }

  // ── Step 0 ────────────────────────────────────────────────────────────
  Widget _buildScheduleStep() {

    final availDays =
        (data['availability'] as List).map((a) => a['day'].toString()).toList();
    final openH = openTime != null ? int.parse(openTime!.split(':')[0]) : 9;
    final closeH = closeTime != null ? int.parse(closeTime!.split(':')[0]) : 22;

    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      _SectionLabel(label: 'AVAILABLE DAYS'),
      const SizedBox(height: 10),
      Wrap(
          spacing: 8,
          children: [
            'Monday',
            'Tuesday',
            'Wednesday',
            'Thursday',
            'Friday',
            'Saturday',
            'Sunday'
          ].map((d) {
            final avail = availDays.contains(d);
            return Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
              decoration: BoxDecoration(
                  color: avail
                      ? _green.withOpacity(0.1)
                      : Colors.white.withOpacity(0.04),
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(
                      color: avail
                          ? _green.withOpacity(0.35)
                          : Colors.white.withOpacity(0.07))),
              child: Text(d.substring(0, 3),
                  style: TextStyle(
                      color: avail ? _green : Colors.white.withOpacity(0.25),
                      fontSize: 11,
                      fontWeight: FontWeight.w700)),
            );
          }).toList()),
      const SizedBox(height: 20),
      _SectionLabel(label: 'SELECT DATE'),
      const SizedBox(height: 10),
      _PickerTile(
        icon: Icons.calendar_today_rounded,
        label: pickedDate != null
            ? '${_getDayName(pickedDate!.weekday)}, ${pickedDate!.day} ${_monthName(pickedDate!.month)} ${pickedDate!.year}'
            : 'Choose a date',
        placeholder: pickedDate == null,
        onTap: _pickDate,
        trailing: openTime != null
            ? Text('$openTime – $closeTime',
                style: const TextStyle(
                    color: _green, fontSize: 11, fontWeight: FontWeight.w600))
            : null,
      ),
      if (pickedDate != null) ...[
        const SizedBox(height: 20),
        _SectionLabel(label: 'SELECT TIME'),
        const SizedBox(height: 10),
        Row(children: [
          Expanded(
              child: _PickerTile(
                  icon: Icons.access_time_rounded,
                  label: startTime != null ? _fmtTime(startTime!) : 'Start',
                  placeholder: startTime == null,
                  onTap: _pickStartTime,
                  accent: _green)),
          Padding(
              padding: const EdgeInsets.symmetric(horizontal: 10),
              child: Container(
                  width: 28, height: 2, color: Colors.white.withOpacity(0.15))),
          Expanded(
              child: _PickerTile(
                  icon: Icons.access_time_filled_rounded,
                  label: endTime != null ? _fmtTime(endTime!) : 'End',
                  placeholder: endTime == null,
                  onTap: _pickEndTime,
                  accent:
                      startTime != null ? _blue : Colors.white.withOpacity(0.3),
                  enabled: startTime != null)),
        ]),
        const SizedBox(height: 20),
        _SectionLabel(label: 'TIME AVAILABILITY'),
        const SizedBox(height: 10),
        TimelineBar(
            openHour: openH,
            closeHour: closeH,
            bookedSlots: _bookedForDate,
            discounts: _discounts,
            selectedDay: pickedDate != null
      ? _getDayName(pickedDate!.weekday)
      : '',
            selectedStart: startTime,
            selectedEnd: endTime),
      ],
      if (startTime != null && endTime != null) ...[
        const SizedBox(height: 20),
        Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
              color: _card,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: _green.withOpacity(0.2))),
          child: Column(children: [
            _PriceLine(
                label: 'Duration',
                value:
                    '${((endTime!.hour * 60 + endTime!.minute) - (startTime!.hour * 60 + startTime!.minute)) ~/ 60}h '
                    '${((endTime!.hour * 60 + endTime!.minute) - (startTime!.hour * 60 + startTime!.minute)) % 60}m'),
            const SizedBox(height: 8),
            _PriceLine(label: 'Rate', value: '\$${data['price_per_hour']}/hr'),
            const Padding(
                padding: EdgeInsets.symmetric(vertical: 10),
                child: Divider(color: Colors.white12, height: 1)),
            Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
              const Text('TOTAL',
                  style: TextStyle(
                      color: Colors.white,
                      fontSize: 14,
                      fontWeight: FontWeight.w800,
                      letterSpacing: 1)),
              Text('\$${getTotalPrice().toStringAsFixed(2)}',
                  style: const TextStyle(
                      color: _green,
                      fontSize: 20,
                      fontWeight: FontWeight.w800)),
            ]),
          ]),
        ),
      ],
    ]);
  }

  // ── Step 1: Payment Method ────────────────────────────────────────────
  Widget _buildPaymentMethodStep() {
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Obx(() {
        final pts = _pointsValue;
        final rawTotal = getTotalPrice() > 0
            ? getTotalPrice()
            : (double.tryParse(storage.getPrice().toString()) ?? 0);
        final discount = _maxDiscount;
        final after = (rawTotal - discount).clamp(0.0, rawTotal);
        final pct = rawTotal > 0 ? (discount / rawTotal * 100).round() : 0;

        // Rule values
        final bool pointsEnabled = _rb('points_enabled', true);
        final bool cashPointsAllowed = _rb('cash_points_enabled', false);
        final bool verifiedOnly = _rb('points_on_verified_only', true);
        final bool partialAllowed =
            _rb('allow_partial_payment_with_points', true);
        final int minRedeem =
            int.tryParse(_rv('points_min_redeem', '20')) ?? 20;
        final int maxPct =
            int.tryParse(_rv('points_max_redeem_percentage', '30')) ?? 30;
        final int maxEarn =
            int.tryParse(_rv('points_max_earn_per_booking', '500')) ?? 500;
        final int cancelHours =
            int.tryParse(_rv('booking_cancellation_hours', '2')) ?? 2;
        final double earnRate =
            double.tryParse(_rv('points_earn_rate', '1')) ?? 1;
        final int redeemRate =
            int.tryParse(_rv('points_redeem_rate', '10')) ?? 10;
        final bool canUsePoints = pointsEnabled && pts >= minRedeem;

        return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          // ── POINTS CARD ────────────────────────────────────────
          ScaleTransition(
            scale: _pointsScale,
            child: Container(
              margin: const EdgeInsets.only(bottom: 8),
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(20),
                border: Border.all(
                  color: !pointsEnabled
                      ? Colors.white.withOpacity(0.05)
                      : _usePoints
                          ? _gold.withOpacity(0.5)
                          : Colors.white.withOpacity(0.1),
                  width: _usePoints ? 1.5 : 1,
                ),
                gradient: _usePoints
                    ? const LinearGradient(
                        colors: [Color(0xFF1C1800), Color(0xFF1A1500), _card],
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight)
                    : LinearGradient(
                        colors: [_card, _surface],
                        begin: Alignment.topLeft,
                        end: Alignment.bottomRight),
                boxShadow: _usePoints
                    ? [
                        BoxShadow(
                            color: _gold.withOpacity(0.12),
                            blurRadius: 20,
                            offset: const Offset(0, 6))
                      ]
                    : [],
              ),
              child: Column(children: [
                // Header
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 16, 16, 12),
                  child: Row(children: [
                    // Coin
                    AnimatedContainer(
                      duration: const Duration(milliseconds: 300),
                      width: 50,
                      height: 50,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: !pointsEnabled
                            ? Colors.white.withOpacity(0.04)
                            : _usePoints
                                ? _gold.withOpacity(0.18)
                                : Colors.white.withOpacity(0.05),
                        border: Border.all(
                            color: !pointsEnabled
                                ? Colors.white.withOpacity(0.07)
                                : _usePoints
                                    ? _gold.withOpacity(0.5)
                                    : Colors.white.withOpacity(0.1),
                            width: 1.5),
                        boxShadow: _usePoints && pointsEnabled
                            ? [
                                BoxShadow(
                                    color: _gold.withOpacity(0.25),
                                    blurRadius: 14,
                                    spreadRadius: 1)
                              ]
                            : [],
                      ),
                      child: Center(
                          child: Text(pointsEnabled ? '⭐' : '🔒',
                              style:
                                  TextStyle(fontSize: _usePoints ? 22 : 18))),
                    ),

                    const SizedBox(width: 14),

                    Expanded(
                        child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(children: [
                          Text('Reward Points',
                              style: TextStyle(
                                  color: !pointsEnabled
                                      ? Colors.white.withOpacity(0.3)
                                      : _usePoints
                                          ? _gold
                                          : Colors.white.withOpacity(0.85),
                                  fontSize: 14,
                                  fontWeight: FontWeight.w800,
                                  letterSpacing: -0.3)),
                          const SizedBox(width: 6),
                          _StatusBadge(
                              pointsEnabled: pointsEnabled,
                              canUse: canUsePoints,
                              minRedeem: minRedeem,
                              usePoints: _usePoints),
                        ]),
                        const SizedBox(height: 3),
                        Row(
                            crossAxisAlignment: CrossAxisAlignment.end,
                            children: [
                              AnimatedSwitcher(
                                duration: const Duration(milliseconds: 300),
                                child: Text('$pts',
                                    key: ValueKey(pts),
                                    style: TextStyle(
                                        color: !pointsEnabled
                                            ? Colors.white.withOpacity(0.2)
                                            : _usePoints
                                                ? _gold
                                                : Colors.white.withOpacity(0.5),
                                        fontSize: 22,
                                        fontWeight: FontWeight.w900,
                                        letterSpacing: -0.5)),
                              ),
                              Padding(
                                  padding:
                                      const EdgeInsets.only(left: 4, bottom: 2),
                                  child: Text('pts  ·  $redeemRate pts = \$1',
                                      style: TextStyle(
                                          color: Colors.white.withOpacity(0.28),
                                          fontSize: 10))),
                            ]),
                      ],
                    )),

                    // Toggle
                    GestureDetector(
                      onTap: !pointsEnabled || pts < minRedeem
                          ? null
                          : () {
                              HapticFeedback.selectionClick();
                              setState(() {
                                _usePoints = !_usePoints;
                                // Lock cash out if cash+points not allowed
                                if (_usePoints &&
                                    !cashPointsAllowed &&
                                    selectedMethod == 'cash') {
                                  selectedMethod = null;
                                }
                              });
                              if (_usePoints) {
                                _pointsCtrl
                                    .forward()
                                    .then((_) => _pointsCtrl.reverse());
                              }
                            },
                      child: _PointsToggle(
                          enabled: pointsEnabled && pts >= minRedeem,
                          active: _usePoints),
                    ),
                  ]),
                ),

                // Inline note if disabled / not enough pts
                if (!pointsEnabled)
                  _InlineNote(
                      icon: Icons.block_rounded,
                      color: _red,
                      text: 'Points system is currently disabled by admin.',
                      margin: const EdgeInsets.fromLTRB(12, 0, 12, 12))
                else if (pts < minRedeem)
                  _InlineNote(
                      icon: Icons.info_outline_rounded,
                      color: Colors.white.withOpacity(0.3),
                      text:
                          'You need at least $minRedeem pts to redeem. You have $pts pts.',
                      margin: const EdgeInsets.fromLTRB(12, 0, 12, 12)),

                // Discount breakdown
                AnimatedSize(
                  duration: const Duration(milliseconds: 280),
                  curve: Curves.easeInOutCubic,
                  child: _usePoints && canUsePoints
                      ? _DiscountBreakdown(
                          discount: discount,
                          rawTotal: rawTotal,
                          after: after,
                          pct: pct)
                      : const SizedBox.shrink(),
                ),
              ]),
            ),
          ),

          // Rules panel — shown when points toggled ON
          if (_usePoints && canUsePoints) ...[
            const SizedBox(height: 4),
            _PointsRulesPanel(
              cashPointsAllowed: cashPointsAllowed,
              verifiedOnly: verifiedOnly,
              partialAllowed: partialAllowed,
              maxPct: maxPct,
              maxEarn: maxEarn,
              earnRate: earnRate,
              cancelHours: cancelHours,
            ),
            const SizedBox(height: 16),
          ] else
            const SizedBox(height: 20),
        ]);
      }),

      // ── Payment methods ──────────────────────────────────────────────
      _SectionLabel(label: 'PAYMENT METHOD'),
      const SizedBox(height: 14),

      PaymentMethodCard(
          value: 'card',
          label: 'Credit / Debit Card',
          subtitle: 'Instant — powered by Stripe',
          icon: Icons.credit_card_rounded,
          color: _blue,
          isSelected: selectedMethod == 'card',
          onTap: () => setState(() => selectedMethod = 'card')),
      const SizedBox(height: 10),

      // PaymentMethodCard(
      //   value: 'whish', label: 'Whish Money',
      //   subtitle: 'Upload payment proof',
      //   icon: Icons.account_balance_wallet_rounded, color: _purple,
      //   isSelected: selectedMethod == 'whish',
      //   onTap: () => setState(() => selectedMethod = 'whish')),
      // const SizedBox(height: 10),
      _LockedOrLivePayment(
          value: 'whish',
          label: 'Whish Money',
          subtitle: 'Upload payment proof',
          icon: Icons.account_balance_wallet_rounded,
          color: _purple,
          isSelected: selectedMethod == 'whish',
          locked: _usePoints && !_rb('cash_points_enabled', false),
          lockReason: 'Points cannot be combined with whish payment',
          onTap: () => setState(() => selectedMethod = 'whish')),
      const SizedBox(height: 10),

      // Cash: locked when points ON and cash_points_enabled=false
      _LockedOrLivePayment(
          value: 'cash',
          label: 'Pay at Stadium',
          subtitle: 'Cash on arrival · Pending approval',
          icon: Icons.payments_rounded,
          color: _teal,
          isSelected: selectedMethod == 'cash',
          locked: _usePoints && !_rb('cash_points_enabled', false),
          lockReason: 'Points cannot be combined with cash payment',
          onTap: () => setState(() => selectedMethod = 'cash')),

      if (selectedMethod != null)
        AnimatedSize(
          duration: const Duration(milliseconds: 250),
          child: Padding(
            padding: const EdgeInsets.only(top: 16),
            child: Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                  color: _methodColor(selectedMethod!).withOpacity(0.08),
                  borderRadius: BorderRadius.circular(12),
                  border: Border.all(
                      color: _methodColor(selectedMethod!).withOpacity(0.2))),
              child: Row(children: [
                Icon(Icons.info_outline_rounded,
                    color: _methodColor(selectedMethod!), size: 16),
                const SizedBox(width: 10),
                Expanded(
                    child: Text(_methodInfo(selectedMethod!),
                        style: TextStyle(
                            color:
                                _methodColor(selectedMethod!).withOpacity(0.85),
                            fontSize: 12,
                            height: 1.4))),
              ]),
            ),
          ),
        ),
    ]);
  }

  // ── Step 2 ────────────────────────────────────────────────────────────
  Widget _buildPaymentDetailsStep() {
    if (selectedMethod == 'card') return _buildCardPayment();
    if (selectedMethod == 'whish') return _buildWhishPayment();
    if (selectedMethod == 'cash') return _buildCashPayment();
    return const SizedBox.shrink();
  }

  Widget _buildCardPayment() {
    return Column(children: [
      _SuccessInfo(
          icon: Icons.credit_card_rounded,
          color: _blue,
          title: 'Secure Card Payment',
          message: 'You will be redirected to Stripe\'s secure checkout. '
              'Your card details are never stored on our servers.'),
      const SizedBox(height: 24),
      Obx(() {
        final rawTotal = getTotalPrice() > 0
            ? getTotalPrice()
            : (double.tryParse(storage.getPrice().toString()) ?? 0);
        final finalPrice = getDiscountedPrice(rawTotal);
        return StadiumPrimaryButton(
          label: 'Pay \$${finalPrice.toStringAsFixed(2)} Now',
          icon: Icons.lock_rounded,
          isLoading: reserveController.loading.value,
          onPressed: () async {
            final ok = await reserveController.handlePayPress(
                storage.getBookId(), _usePoints);
            if (ok) {
              storage.clearBookId();
              _showPaymentSuccess();
            }
          },
        );
      }),
    ]);
  }

  Widget _buildWhishPayment() {
    final displayTotal = getTotalPrice().toStringAsFixed(2) == '0.00'
        ? storage.getPrice().toString()
        : getTotalPrice().toStringAsFixed(2);
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
            color: _purple.withOpacity(0.08),
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: _purple.withOpacity(0.2))),
        child: Row(children: [
          Container(
              width: 44,
              height: 44,
              decoration: BoxDecoration(
                  color: _purple.withOpacity(0.15),
                  borderRadius: BorderRadius.circular(12)),
              child: const Icon(Icons.account_balance_wallet_rounded,
                  color: _purple, size: 22)),
          const SizedBox(width: 12),
          Expanded(
              child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                Text('Send payment to',
                    style: TextStyle(color: Colors.white54, fontSize: 11)),
                Text(data['admin_phone_number'].toString(),
                    style: const TextStyle(
                        color: Colors.white,
                        fontSize: 18,
                        fontWeight: FontWeight.w800,
                        letterSpacing: 1)),
                Text('Total: \$$displayTotal',
                    style: const TextStyle(
                        color: _purple,
                        fontSize: 12,
                        fontWeight: FontWeight.w600)),
              ])),
        ]),
      ),
      const SizedBox(height: 20),
      _SectionLabel(label: 'UPLOAD PAYMENT PROOF'),
      const SizedBox(height: 10),
      GestureDetector(
        onTap: _selectProofImage,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 200),
          height: 150,
          decoration: BoxDecoration(
              color: _card,
              borderRadius: BorderRadius.circular(14),
              border: Border.all(
                  color: _selectedImage != null
                      ? _purple
                      : Colors.white.withOpacity(0.1),
                  width: _selectedImage != null ? 1.5 : 1)),
          child: _selectedImage != null
              ? ClipRRect(
                  borderRadius: BorderRadius.circular(13),
                  child: Stack(fit: StackFit.expand, children: [
                    Image.file(_selectedImage!, fit: BoxFit.cover),
                    Positioned(
                        top: 8,
                        right: 8,
                        child: GestureDetector(
                            onTap: () => setState(() => _selectedImage = null),
                            child: Container(
                                padding: const EdgeInsets.all(5),
                                decoration: BoxDecoration(
                                    color: Colors.black54,
                                    borderRadius: BorderRadius.circular(8)),
                                child: const Icon(Icons.close_rounded,
                                    color: Colors.white, size: 14)))),
                  ]))
              : Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                  Icon(Icons.cloud_upload_outlined,
                      color: Colors.white.withOpacity(0.3), size: 32),
                  const SizedBox(height: 8),
                  Text('Tap to upload screenshot',
                      style: TextStyle(
                          color: Colors.white.withOpacity(0.4), fontSize: 13)),
                ]),
        ),
      ),
      const SizedBox(height: 16),
      _SectionLabel(label: 'NOTE (OPTIONAL)'),
      const SizedBox(height: 8),
      TextField(
        controller: noteController,
        maxLines: 2,
        style: const TextStyle(color: Colors.white, fontSize: 14),
        decoration: InputDecoration(
          hintText: 'Add a note for the admin…',
          hintStyle: TextStyle(color: Colors.white.withOpacity(0.25)),
          filled: true,
          fillColor: _card,
          border: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12),
              borderSide: BorderSide(color: Colors.white.withOpacity(0.1))),
          enabledBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12),
              borderSide: BorderSide(color: Colors.white.withOpacity(0.08))),
          focusedBorder: OutlineInputBorder(
              borderRadius: BorderRadius.circular(12),
              borderSide: const BorderSide(color: _purple)),
        ),
      ),
      const SizedBox(height: 24),
      Obx(() => StadiumPrimaryButton(
            label: 'Submit Proof',
            icon: Icons.send_rounded,
            isLoading: reserveController.loading.value,
            onPressed: _selectedImage == null
                ? () => _showError('Please upload payment proof')
                : () async {
                    final user = authcontroller.getData(storage.getToken());
                    final ok = await reserveController.handlePayPressWhish(
                        storage.getBookId(),
                        _selectedImage!,
                        user!['userid'].toString(),
                        noteController.text);
                    if (ok) {
                      storage.clearBookId();
                      _showPaymentSuccess();
                    }
                  },
          )),
    ]);
  }

  Widget _buildCashPayment() {
    final displayTotal = getTotalPrice().toStringAsFixed(2) == '0.00'
        ? storage.getPrice().toString()
        : getTotalPrice().toStringAsFixed(2);
    return Column(children: [
      _SuccessInfo(
          icon: Icons.store_rounded,
          color: _teal,
          title: 'Pay at the Stadium',
          message:
              'Bring the exact amount of \$$displayTotal and pay at the stadium '
              'reception before your session starts.\n\nYour booking is currently pending — '
              'the admin may contact you to confirm.'),
      const SizedBox(height: 24),
      Obx(() => StadiumPrimaryButton(
            label: 'Confirm Cash Booking',
            icon: Icons.check_circle_outline_rounded,
            isLoading: reserveController.loading.value,
            onPressed: () async {
              await reserveController.handleByCash(storage.getBookId());
              storage.clearBookId();
              _showPaymentSuccess();
              playercontroller.changePage(4);
            },
          )),
    ]);
  }

  void _showPaymentSuccess() => Get.offNamed('/home');

  Widget _buildBottomAction() {
    if (_step == 0) {
      final canProceed =
          pickedDate != null && startTime != null && endTime != null;
      return _BottomBar(
          child: Obx(() => StadiumPrimaryButton(
                label: 'Confirm Booking  →',
                isLoading: reserveController.loading.value,
                onPressed: !canProceed
                    ? () => _showError('Please select date and time')
                    : () async {
                        final ok = await reserveController.reserveStadium(
                            stadiumId: data['id'].toString(),
                            bookingDate: pickedDate!,
                            startTime: startTime!,
                            endTime: endTime!);
                        if (ok) _goToStep(1);
                      },
              )));
    }
    if (_step == 1) {
      return _BottomBar(
          child: StadiumPrimaryButton(
        label: 'Continue  →',
        onPressed: selectedMethod == null
            ? () => _showError('Please select a payment method')
            : () => _goToStep(2),
      ));
    }
    return const SizedBox.shrink();
  }

  Widget _buildStepContent() {
    switch (_step) {
      case 0:
        return Column(
          children: [
            _buildDiscount(),
            _buildScheduleStep(),
          ],
        );
      case 1:
        return _buildPaymentMethodStep();
      case 2:
        return _buildPaymentDetailsStep();
      default:
        return const SizedBox.shrink();
    }
  }

  Color _methodColor(String m) {
    switch (m) {
      case 'card':
        return _blue;
      case 'whish':
        return _purple;
      case 'cash':
        return _teal;
      default:
        return Colors.white;
    }
  }

  String _methodInfo(String m) {
    switch (m) {
      case 'card':
        return 'Your payment is processed instantly and securely through Stripe. Booking confirmed immediately.';
      case 'whish':
        return 'Send the amount via Whish Money to the admin\'s number, then upload a screenshot. Confirmed after admin review.';
      case 'cash':
        return 'Pay in cash at the stadium before your session. Booking will be pending until the admin approves.';
      default:
        return '';
    }
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// STATUS BADGE
// ═════════════════════════════════════════════════════════════════════════════

class _StatusBadge extends StatelessWidget {
  final bool pointsEnabled, canUse, usePoints;
  final int minRedeem;
  const _StatusBadge(
      {required this.pointsEnabled,
      required this.canUse,
      required this.minRedeem,
      required this.usePoints});

  @override
  Widget build(BuildContext context) {
    Color color;
    String text;
    if (!pointsEnabled) {
      color = _red;
      text = 'DISABLED';
    } else if (usePoints) {
      color = _gold;
      text = 'ACTIVE';
    } else if (!canUse) {
      color = Colors.white38;
      text = 'NEED $minRedeem';
    } else {
      color = _green;
      text = 'AVAILABLE';
    }

    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
      decoration: BoxDecoration(
        color: color.withOpacity(0.14),
        borderRadius: BorderRadius.circular(6),
        border: Border.all(color: color.withOpacity(0.35)),
      ),
      child: Text(text,
          style: TextStyle(
              color: color,
              fontSize: 8,
              fontWeight: FontWeight.w900,
              letterSpacing: 0.8)),
    );
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// POINTS TOGGLE KNOB
// ═════════════════════════════════════════════════════════════════════════════

class _PointsToggle extends StatelessWidget {
  final bool enabled, active;
  const _PointsToggle({required this.enabled, required this.active});

  @override
  Widget build(BuildContext context) {
    return AnimatedContainer(
      duration: const Duration(milliseconds: 250),
      width: 52,
      height: 30,
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(15),
        color: !enabled
            ? Colors.white.withOpacity(0.06)
            : active
                ? _gold
                : Colors.white.withOpacity(0.1),
        boxShadow: active && enabled
            ? [BoxShadow(color: _gold.withOpacity(0.35), blurRadius: 8)]
            : [],
      ),
      child: AnimatedAlign(
        duration: const Duration(milliseconds: 250),
        alignment: active ? Alignment.centerRight : Alignment.centerLeft,
        child: Container(
          margin: const EdgeInsets.all(3),
          width: 24,
          height: 24,
          decoration: BoxDecoration(
            shape: BoxShape.circle,
            color: !enabled
                ? Colors.white.withOpacity(0.15)
                : active
                    ? Colors.black
                    : Colors.white.withOpacity(0.4),
          ),
          child: Icon(
            !enabled
                ? Icons.lock_rounded
                : active
                    ? Icons.star_rounded
                    : Icons.star_outline_rounded,
            size: 14,
            color: !enabled
                ? Colors.white.withOpacity(0.2)
                : active
                    ? _gold
                    : Colors.white38,
          ),
        ),
      ),
    );
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// DISCOUNT BREAKDOWN PANEL
// ═════════════════════════════════════════════════════════════════════════════

class _DiscountBreakdown extends StatelessWidget {
  final double discount, rawTotal, after;
  final int pct;
  const _DiscountBreakdown(
      {required this.discount,
      required this.rawTotal,
      required this.after,
      required this.pct});

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.fromLTRB(12, 0, 12, 12),
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: Colors.black.withOpacity(0.25),
        borderRadius: BorderRadius.circular(14),
        border: Border.all(color: _gold.withOpacity(0.2)),
      ),
      child: Column(children: [
        _DiscountProgressBar(used: discount, total: rawTotal),
        const SizedBox(height: 12),
        _DiscountRow(
            label: 'Original price',
            value: '\$${rawTotal.toStringAsFixed(2)}',
            color: Colors.white.withOpacity(0.5)),
        const SizedBox(height: 6),
        _DiscountRow(
            label: 'Points discount ($pct% off)',
            value: '- \$${discount.toStringAsFixed(2)}',
            color: _gold,
            isSaving: true),
        Padding(
            padding: const EdgeInsets.symmetric(vertical: 8),
            child: Divider(color: Colors.white.withOpacity(0.08), height: 1)),
        Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
          const Text('You pay',
              style: TextStyle(
                  color: Colors.white,
                  fontSize: 13,
                  fontWeight: FontWeight.w700)),
          Text('\$${after.toStringAsFixed(2)}',
              style: const TextStyle(
                  color: _green,
                  fontSize: 20,
                  fontWeight: FontWeight.w900,
                  letterSpacing: -0.5)),
        ]),
        const SizedBox(height: 10),
        Container(
          width: double.infinity,
          padding: const EdgeInsets.symmetric(vertical: 8),
          decoration: BoxDecoration(
              color: _gold.withOpacity(0.1),
              borderRadius: BorderRadius.circular(10),
              border: Border.all(color: _gold.withOpacity(0.25))),
          child: Row(mainAxisAlignment: MainAxisAlignment.center, children: [
            const Icon(Icons.savings_rounded, color: _gold, size: 14),
            const SizedBox(width: 6),
            Text('Saving \$${discount.toStringAsFixed(2)} with your points! 🎉',
                style: const TextStyle(
                    color: _gold, fontSize: 11, fontWeight: FontWeight.w700)),
          ]),
        ),
      ]),
    );
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// POINTS RULES PANEL
// ═════════════════════════════════════════════════════════════════════════════

enum _NoteType { info, warning, tip }

class _NoteData {
  final IconData icon;
  final Color color;
  final String title, body;
  final _NoteType type;
  const _NoteData(
      {required this.icon,
      required this.color,
      required this.title,
      required this.body,
      required this.type});
}

class _PointsRulesPanel extends StatelessWidget {
  final bool cashPointsAllowed, verifiedOnly, partialAllowed;
  final int maxPct, maxEarn, cancelHours;
  final double earnRate;

  const _PointsRulesPanel({
    required this.cashPointsAllowed,
    required this.verifiedOnly,
    required this.partialAllowed,
    required this.maxPct,
    required this.maxEarn,
    required this.earnRate,
    required this.cancelHours,
  });

  @override
  Widget build(BuildContext context) {
    final notes = <_NoteData>[];

    if (!cashPointsAllowed)
      notes.add(_NoteData(
          icon: Icons.money_off_rounded,
          color: _red,
          type: _NoteType.warning,
          title: 'Not valid for cash and whish payments',
          body: 'Points discount applies to card payments only.'));

    if (verifiedOnly)
      notes.add(_NoteData(
          icon: Icons.verified_rounded,
          color: _green,
          type: _NoteType.info,
          title: 'Earn on confirmed bookings only',
          body:
              'Points are credited only after payment is verified by admin.'));

    notes.add(_NoteData(
        icon: Icons.pie_chart_outline_rounded,
        color: _gold,
        type: _NoteType.info,
        title: 'Max $maxPct% discount per booking',
        body:
            'Points can reduce your bill by up to $maxPct% of the total price.'));

    notes.add(_NoteData(
        icon: Icons.star_border_rounded,
        color: _yellow,
        type: _NoteType.info,
        title: 'Earn up to $maxEarn pts per booking',
        body:
            'Every \$1 you spend earns ${earnRate.toInt()} point${earnRate > 1 ? 's' : ''}.'));

    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Row(children: [
        Container(
            width: 3,
            height: 12,
            decoration: BoxDecoration(
                color: _gold, borderRadius: BorderRadius.circular(2))),
        const SizedBox(width: 7),
        Text('POINTS RULES',
            style: TextStyle(
                color: Colors.white.withOpacity(0.4),
                fontSize: 10,
                fontWeight: FontWeight.w700,
                letterSpacing: 1.8)),
      ]),
      const SizedBox(height: 10),
      ...notes.map((n) => _NoteCard(note: n)),
    ]);
  }
}

class _NoteCard extends StatelessWidget {
  final _NoteData note;
  const _NoteCard({required this.note});

  @override
  Widget build(BuildContext context) {
    final typeLabel = switch (note.type) {
      _NoteType.warning => 'NOTE',
      _NoteType.tip => 'TIP',
      _NoteType.info => 'INFO',
    };
    return Container(
      margin: const EdgeInsets.only(bottom: 8),
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 11),
      decoration: BoxDecoration(
          color: note.color.withOpacity(0.06),
          borderRadius: BorderRadius.circular(13),
          border: Border.all(color: note.color.withOpacity(0.18))),
      child: Row(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Container(
            width: 34,
            height: 34,
            margin: const EdgeInsets.only(top: 1),
            decoration: BoxDecoration(
                color: note.color.withOpacity(0.14),
                borderRadius: BorderRadius.circular(9)),
            child: Icon(note.icon, color: note.color, size: 16)),
        const SizedBox(width: 10),
        Expanded(
            child:
                Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Row(children: [
            Expanded(
                child: Text(note.title,
                    style: TextStyle(
                        color: Colors.white.withOpacity(0.85),
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                        letterSpacing: -0.2))),
            const SizedBox(width: 6),
            Container(
                padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 2),
                decoration: BoxDecoration(
                    color: note.color.withOpacity(0.14),
                    borderRadius: BorderRadius.circular(5)),
                child: Text(typeLabel,
                    style: TextStyle(
                        color: note.color.withOpacity(0.9),
                        fontSize: 7,
                        fontWeight: FontWeight.w900,
                        letterSpacing: 0.8))),
          ]),
          const SizedBox(height: 3),
          Text(note.body,
              style: TextStyle(
                  color: Colors.white.withOpacity(0.38),
                  fontSize: 11,
                  height: 1.45)),
        ])),
      ]),
    );
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// LOCKED-OR-LIVE PAYMENT TILE
// ═════════════════════════════════════════════════════════════════════════════

class _LockedOrLivePayment extends StatelessWidget {
  final String value, label, subtitle, lockReason;
  final IconData icon;
  final Color color;
  final bool isSelected, locked;
  final VoidCallback onTap;

  const _LockedOrLivePayment({
    required this.value,
    required this.label,
    required this.subtitle,
    required this.icon,
    required this.color,
    required this.isSelected,
    required this.locked,
    required this.lockReason,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    if (!locked) {
      return PaymentMethodCard(
          value: value,
          label: label,
          subtitle: subtitle,
          icon: icon,
          color: color,
          isSelected: isSelected,
          onTap: onTap);
    }

    return Container(
      decoration: BoxDecoration(
          color: _card.withOpacity(0.5),
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: Colors.white.withOpacity(0.04))),
      child: Column(children: [
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
          child: Row(children: [
            Container(
                width: 42,
                height: 42,
                decoration: BoxDecoration(
                    color: Colors.white.withOpacity(0.04),
                    borderRadius: BorderRadius.circular(12)),
                child: Icon(icon,
                    color: Colors.white.withOpacity(0.15), size: 20)),
            const SizedBox(width: 12),
            Expanded(
                child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                  Text(label,
                      style: TextStyle(
                          color: Colors.white.withOpacity(0.25),
                          fontSize: 13,
                          fontWeight: FontWeight.w700)),
                  Text(subtitle,
                      style: TextStyle(
                          color: Colors.white.withOpacity(0.15), fontSize: 11)),
                ])),
            Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                decoration: BoxDecoration(
                    color: _red.withOpacity(0.1),
                    borderRadius: BorderRadius.circular(8),
                    border: Border.all(color: _red.withOpacity(0.25))),
                child: Row(mainAxisSize: MainAxisSize.min, children: [
                  Icon(Icons.lock_rounded,
                      color: _red.withOpacity(0.7), size: 10),
                  const SizedBox(width: 4),
                  Text('LOCKED',
                      style: TextStyle(
                          color: _red.withOpacity(0.7),
                          fontSize: 8,
                          fontWeight: FontWeight.w900,
                          letterSpacing: 0.8)),
                ])),
          ]),
        ),
        // Reason strip
        Container(
            width: double.infinity,
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 7),
            decoration: BoxDecoration(
                color: _red.withOpacity(0.06),
                borderRadius:
                    const BorderRadius.vertical(bottom: Radius.circular(14)),
                border: Border(top: BorderSide(color: _red.withOpacity(0.12)))),
            child: Row(children: [
              Icon(Icons.info_outline_rounded,
                  color: _red.withOpacity(0.55), size: 12),
              const SizedBox(width: 6),
              Text(lockReason,
                  style: TextStyle(
                      color: _red.withOpacity(0.6),
                      fontSize: 10,
                      fontWeight: FontWeight.w500)),
            ])),
      ]),
    );
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// INLINE NOTE
// ═════════════════════════════════════════════════════════════════════════════

class _InlineNote extends StatelessWidget {
  final IconData icon;
  final Color color;
  final String text;
  final EdgeInsets margin;
  const _InlineNote(
      {required this.icon,
      required this.color,
      required this.text,
      required this.margin});

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: margin,
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 8),
      decoration: BoxDecoration(
          color: color.withOpacity(0.07),
          borderRadius: BorderRadius.circular(10),
          border: Border.all(color: color.withOpacity(0.2))),
      child: Row(children: [
        Icon(icon, color: color, size: 13),
        const SizedBox(width: 7),
        Expanded(
            child: Text(text,
                style: TextStyle(
                    color: color.withOpacity(0.8),
                    fontSize: 11,
                    fontWeight: FontWeight.w500,
                    height: 1.4))),
      ]),
    );
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// DISCOUNT PROGRESS BAR
// ═════════════════════════════════════════════════════════════════════════════

class _DiscountProgressBar extends StatelessWidget {
  final double used, total;
  const _DiscountProgressBar({required this.used, required this.total});

  @override
  Widget build(BuildContext context) {
    final pct = total > 0 ? (used / total).clamp(0.0, 1.0) : 0.0;
    return Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
        Text('Discount applied',
            style: TextStyle(
                color: Colors.white.withOpacity(0.4),
                fontSize: 10,
                fontWeight: FontWeight.w600,
                letterSpacing: 0.5)),
        Text('${(pct * 100).round()}% off',
            style: const TextStyle(
                color: _gold,
                fontSize: 10,
                fontWeight: FontWeight.w800,
                letterSpacing: 0.3)),
      ]),
      const SizedBox(height: 6),
      ClipRRect(
          borderRadius: BorderRadius.circular(4),
          child: Stack(children: [
            Container(height: 6, color: Colors.white.withOpacity(0.07)),
            FractionallySizedBox(
                widthFactor: pct,
                child: Container(
                    height: 6,
                    decoration: BoxDecoration(
                      gradient: const LinearGradient(
                          colors: [_gold, Color(0xFFFFAB00)]),
                      borderRadius: BorderRadius.circular(4),
                      boxShadow: [
                        BoxShadow(
                            color: _gold.withOpacity(0.4),
                            blurRadius: 6,
                            offset: const Offset(0, 1))
                      ],
                    ))),
          ])),
    ]);
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// DISCOUNT ROW
// ═════════════════════════════════════════════════════════════════════════════

class _DiscountRow extends StatelessWidget {
  final String label, value;
  final Color color;
  final bool isSaving;
  const _DiscountRow(
      {required this.label,
      required this.value,
      required this.color,
      this.isSaving = false});

  @override
  Widget build(BuildContext context) {
    return Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
      Row(children: [
        if (isSaving) ...[
          const Icon(Icons.arrow_downward_rounded, color: _gold, size: 11),
          const SizedBox(width: 4)
        ],
        Text(label,
            style: TextStyle(
                color: color.withOpacity(isSaving ? 0.9 : 0.6),
                fontSize: 12,
                fontWeight: isSaving ? FontWeight.w600 : FontWeight.w400)),
      ]),
      Text(value,
          style: TextStyle(
              color: color, fontSize: 13, fontWeight: FontWeight.w800)),
    ]);
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// SHARED WIDGETS
// ═════════════════════════════════════════════════════════════════════════════

class _SectionLabel extends StatelessWidget {
  final String label;
  const _SectionLabel({required this.label});

  @override
  Widget build(BuildContext context) {
    return Row(children: [
      Container(
          width: 3,
          height: 12,
          decoration: BoxDecoration(
              color: _green, borderRadius: BorderRadius.circular(2))),
      const SizedBox(width: 7),
      Text(label,
          style: TextStyle(
              color: Colors.white.withOpacity(0.45),
              fontSize: 10,
              fontWeight: FontWeight.w700,
              letterSpacing: 1.8)),
    ]);
  }
}

class _PickerTile extends StatelessWidget {
  final IconData icon;
  final String label;
  final bool placeholder;
  final VoidCallback onTap;
  final Widget? trailing;
  final Color? accent;
  final bool enabled;

  const _PickerTile(
      {required this.icon,
      required this.label,
      required this.placeholder,
      required this.onTap,
      this.trailing,
      this.accent,
      this.enabled = true});

  @override
  Widget build(BuildContext context) {
    final color = accent ?? _green;
    return GestureDetector(
      onTap: enabled ? onTap : null,
      child: Container(
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 14),
        decoration: BoxDecoration(
            color: _card,
            borderRadius: BorderRadius.circular(14),
            border: Border.all(
                color: !placeholder
                    ? color.withOpacity(0.4)
                    : Colors.white.withOpacity(0.07))),
        child: Row(children: [
          Icon(icon,
              color: !placeholder
                  ? color
                  : Colors.white.withOpacity(enabled ? 0.35 : 0.15),
              size: 17),
          const SizedBox(width: 10),
          Expanded(
              child: Text(label,
                  style: TextStyle(
                      color: !placeholder
                          ? Colors.white
                          : Colors.white.withOpacity(enabled ? 0.35 : 0.2),
                      fontSize: 13,
                      fontWeight:
                          !placeholder ? FontWeight.w700 : FontWeight.w400))),
          trailing ??
              Icon(Icons.keyboard_arrow_down_rounded,
                  color: Colors.white.withOpacity(0.2), size: 18),
        ]),
      ),
    );
  }
}

class _PriceLine extends StatelessWidget {
  final String label, value;
  const _PriceLine({required this.label, required this.value});

  @override
  Widget build(BuildContext context) {
    return Row(mainAxisAlignment: MainAxisAlignment.spaceBetween, children: [
      Text(label,
          style:
              TextStyle(color: Colors.white.withOpacity(0.45), fontSize: 12)),
      Text(value,
          style: const TextStyle(
              color: Colors.white, fontSize: 12, fontWeight: FontWeight.w600)),
    ]);
  }
}

class _SuccessInfo extends StatelessWidget {
  final IconData icon;
  final Color color;
  final String title, message;
  const _SuccessInfo(
      {required this.icon,
      required this.color,
      required this.title,
      required this.message});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.all(18),
      decoration: BoxDecoration(
          color: color.withOpacity(0.07),
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: color.withOpacity(0.2))),
      child: Column(children: [
        Container(
            width: 56,
            height: 56,
            decoration: BoxDecoration(
                color: color.withOpacity(0.15), shape: BoxShape.circle),
            child: Icon(icon, color: color, size: 26)),
        const SizedBox(height: 14),
        Text(title,
            style: TextStyle(
                color: color,
                fontSize: 16,
                fontWeight: FontWeight.w800,
                letterSpacing: 0.5)),
        const SizedBox(height: 8),
        Text(message,
            textAlign: TextAlign.center,
            style: TextStyle(
                color: Colors.white.withOpacity(0.5),
                fontSize: 13,
                height: 1.55)),
      ]),
    );
  }
}

class _BottomBar extends StatelessWidget {
  final Widget child;
  const _BottomBar({required this.child});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: EdgeInsets.fromLTRB(
          20, 14, 20, 14 + MediaQuery.of(context).padding.bottom),
      decoration: BoxDecoration(
          color: _bg,
          border:
              Border(top: BorderSide(color: Colors.white.withOpacity(0.07)))),
      child: child,
    );
  }
}
