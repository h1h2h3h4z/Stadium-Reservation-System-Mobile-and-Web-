import 'package:flutter/material.dart';

class BookingStepBar extends StatelessWidget {
  final int
  currentStep; // 0 = schedule, 1 = payment method, 2 = payment details

  const BookingStepBar({super.key, required this.currentStep});

  @override
  Widget build(BuildContext context) {
    const steps = ['Schedule', 'Payment', 'Confirm'];
    const icons = [
      Icons.calendar_today_rounded,
      Icons.credit_card_rounded,
      Icons.check_circle_outline_rounded,
    ];

    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
      child: Row(
        children: List.generate(steps.length * 2 - 1, (i) {
          if (i.isOdd) {
            // Connector line
            final stepIndex = i ~/ 2;
            final isCompleted = currentStep > stepIndex;
            return Expanded(
              child: AnimatedContainer(
                duration: const Duration(milliseconds: 400),
                height: 2,
                decoration: BoxDecoration(
                  borderRadius: BorderRadius.circular(1),
                  gradient: isCompleted
                      ? const LinearGradient(
                          colors: [Color(0xFF00E676), Color(0xFF00BFA5)],
                        )
                      : null,
                  color: isCompleted ? null : Colors.white.withOpacity(0.1),
                ),
              ),
            );
          }
          final stepIndex = i ~/ 2;
          final isActive = currentStep == stepIndex;
          final isCompleted = currentStep > stepIndex;

          return Expanded(
            child: AnimatedContainer(
              duration: const Duration(milliseconds: 300),
              width: isActive ? 100 : 36,
              height: 36,
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(18),
                color: isCompleted
                    ? const Color(0xFF00E676).withOpacity(0.15)
                    : isActive
                    ? const Color(0xFF00E676)
                    : Colors.white.withOpacity(0.06),
                border: Border.all(
                  color: isCompleted || isActive
                      ? const Color(0xFF00E676).withOpacity(isActive ? 0 : 0.4)
                      : Colors.white.withOpacity(0.1),
                ),
                boxShadow: isActive
                    ? [
                        BoxShadow(
                          color: const Color(0xFF00E676).withOpacity(0.3),
                          blurRadius: 10,
                          offset: const Offset(0, 2),
                        ),
                      ]
                    : [],
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Icon(
                    isCompleted ? Icons.check_rounded : icons[stepIndex],
                    size: 14,
                    color: isActive
                        ? const Color(0xFF0D1117)
                        : isCompleted
                        ? const Color(0xFF00E676)
                        : Colors.white.withOpacity(0.35),
                  ),
                  if (isActive) ...[
                    const SizedBox(width: 5),
                    Text(
                      steps[stepIndex],
                      style: const TextStyle(
                        color: Color(0xFF0D1117),
                        fontSize: 11,
                        fontFamily: 'Rajdhani',
                        fontWeight: FontWeight.w800,
                        letterSpacing: 0.3,
                      ),
                    ),
                  ],
                ],
              ),
            ),
          );
        }),
      ),
    );
  }
}
