import 'package:flutter/material.dart';

/// Visual horizontal timeline of a day's time slots.
/// [openHour] and [closeHour] define working hours (0–23).
/// [bookedSlots] is a list of {start: "HH:MM", end: "HH:MM"} maps.
/// [selectedStart] and [selectedEnd] are the user's current selection.
class TimelineBar extends StatelessWidget {
  final int openHour;
  final int closeHour;
  final List<Map<String, String>> bookedSlots;
  final TimeOfDay? selectedStart;
  final TimeOfDay? selectedEnd;
  final String selectedDay;
final List discounts;
  const TimelineBar({
    super.key,
    required this.openHour,
    required this.closeHour,
    required this.bookedSlots,
      required this.discounts,
required this.selectedDay,
    this.selectedStart,
    this.selectedEnd,
  });

  double _toFraction(int hour, int minute) {
    final total = (closeHour - openHour) * 60.0;
    final pos = (hour - openHour) * 60.0 + minute;
    return (pos / total).clamp(0.0, 1.0);
  }

  @override
  Widget build(BuildContext context) {
    final hours = closeHour - openHour;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // Hour labels
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: List.generate(hours + 1, (i) {
            final h = openHour + i;
            return Text(
              '${h.toString().padLeft(2, '0')}:00',
              style: TextStyle(
                color: Colors.white.withOpacity(0.3),
                fontSize: 9,
                fontFamily: 'Rajdhani',
              ),
            );
          }),
        ),
        const SizedBox(height: 6),
        // Bar
        LayoutBuilder(
          builder: (context, constraints) {
            final w = constraints.maxWidth;
            return SizedBox(
              height: 28,
              child: Stack(
                children: [
                  // Background
                  Container(
                    height: 28,
                    decoration: BoxDecoration(
                      color: const Color(0xFF1A1F2E),
                      borderRadius: BorderRadius.circular(8),
                    ),
                  ),

                  // Selected range
                  if (selectedStart != null)
                    Positioned(
                      left: _toFraction(
                              selectedStart!.hour, selectedStart!.minute) *
                          w,
                      width: selectedEnd != null
                          ? (_toFraction(
                                      selectedEnd!.hour, selectedEnd!.minute) -
                                  _toFraction(selectedStart!.hour,
                                      selectedStart!.minute)) *
                              w
                          : 4,
                      top: 0,
                      bottom: 0,
                      child: Container(
                        decoration: BoxDecoration(
                          color: const Color(0xFF00E676).withOpacity(0.3),
                          borderRadius: BorderRadius.circular(
                              selectedEnd != null ? 6 : 2),
                          border: Border.all(
                            color: const Color(0xFF00E676),
                            width: 1.5,
                          ),
                        ),
                      ),
                    ),
// Discount slots
...discounts.where((d) {
    if (d['isActive'] != true) return false;

  final day = (d['day_of_week'] ?? 'All days').toString();

  return day == 'All days' || day == selectedDay;
}).map((d) {
  final start = d['startTime'].toString().split(':');
  final end = d['endTime'].toString().split(':');

  final sH = int.parse(start[0]);
  final sM = int.parse(start[1]);

  final eH = int.parse(end[0]);
  final eM = int.parse(end[1]);

  final percentage = d['discountPercent'];

  final left = _toFraction(sH, sM) * w;
  final width =
      (_toFraction(eH, eM) - _toFraction(sH, sM)) * w;

  return Positioned(
    left: left,
    width: width.clamp(20.0, w),
    top: 4,
    bottom: 4,
    child: Container(
      decoration: BoxDecoration(
        gradient: LinearGradient(
          colors: [
            Colors.orange.withOpacity(0.7),
            Colors.amber.withOpacity(0.7),
          ],
        ),
        borderRadius: BorderRadius.circular(6),
        border: Border.all(
          color: Colors.orangeAccent,
        ),
      ),
      child: Center(
        child: Text(
          '$percentage%',
          overflow: TextOverflow.ellipsis,
          style: const TextStyle(
            color: Colors.white,
            fontSize: 9,
            fontWeight: FontWeight.bold,
          ),
        ),
      ),
    ),
  );
}),
                  // Booked slots
                  ...bookedSlots.map((slot) {
                    final parts = slot['start']!.split(':');
                    final eParts = slot['end']!.split(':');
                    final sH = int.parse(parts[0]);
                    final sM = int.parse(parts[1]);
                    final eH = int.parse(eParts[0]);
                    final eM = int.parse(eParts[1]);
                    final left = _toFraction(sH, sM) * w;
                    final width =
                        (_toFraction(eH, eM) - _toFraction(sH, sM)) * w;
                    return Positioned(
                      left: left,
                      width: width.clamp(4.0, w),
                      top: 4,
                      bottom: 4,
                      child: Container(
                        decoration: BoxDecoration(
                          color: const Color(0xFFEF4444).withOpacity(0.55),
                          borderRadius: BorderRadius.circular(4),
                        ),
                      ),
                    );
                  }),

                  // Tick marks for each hour
                  ...List.generate(hours - 1, (i) {
                    final frac = (i + 1) / hours;
                    return Positioned(
                      left: frac * w - 0.5,
                      top: 6,
                      bottom: 6,
                      width: 1,
                      child: Container(
                          color: Colors.white.withOpacity(0.08)),
                    );
                  }),
                ],
              ),
            );
          },
        ),
        const SizedBox(height: 8),
        // Legend
       Row(
  children: [
    _Legend(
      color: const Color(0xFFEF4444),
      label: 'Booked',
    ),

    const SizedBox(width: 14),

    _Legend(
      color: Colors.orange,
      label: 'Discount',
    ),

    const SizedBox(width: 14),

    _Legend(
      color: const Color(0xFF00E676),
      label: 'Your selection',
    ),

    const SizedBox(width: 14),

    _Legend(
      color: const Color(0xFF1A1F2E),
      label: 'Available',
      border: true,
    ),
  ],
),
      ],
    );
  }
}

class _Legend extends StatelessWidget {
  final Color color;
  final String label;
  final bool border;

  const _Legend(
      {required this.color, required this.label, this.border = false});

  @override
  Widget build(BuildContext context) {
    return Row(
      children: [
        Container(
          width: 10,
          height: 10,
          decoration: BoxDecoration(
            color: color,
            borderRadius: BorderRadius.circular(2),
            border: border
                ? Border.all(color: Colors.white.withOpacity(0.15))
                : null,
          ),
        ),
        const SizedBox(width: 5),
        Text(
          label,
          style: TextStyle(
            color: Colors.white.withOpacity(0.4),
            fontSize: 10,
            fontFamily: 'Rajdhani',
          ),
        ),
      ],
    );
  }
}
