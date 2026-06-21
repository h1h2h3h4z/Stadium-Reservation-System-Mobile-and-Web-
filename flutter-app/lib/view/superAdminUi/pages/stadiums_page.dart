import 'package:flutter/material.dart';
import 'package:get/get.dart';
import './stadiumAction.dart';
import './ActionCard.dart';

class StadiumsPage extends StatelessWidget {
  const StadiumsPage({super.key});

  @override
  Widget build(BuildContext context) {
    final actions = [
      StadiumAction(
        title: "Add Stadium",
        icon: Icons.add_circle_outline_rounded,
        color: const Color(0xFF69FF47),
        onTap: () => Get.toNamed("/addstadium"),
      ),
      StadiumAction(
        title: "View Map",
        icon: Icons.map_outlined,
        color: const Color(0xFF00E5FF),
        onTap: () {},
      ),
      StadiumAction(
        title: "Edit Stadium",
        icon: Icons.edit_outlined,
        color: const Color(0xFFFFD600),
        onTap: () {
          Get.toNamed("/showStadiums");
        },
      ),
      StadiumAction(
        title: "Delete Stadium",
        icon: Icons.delete_outline_rounded,
        color: const Color(0xFFFF5252),
        onTap: () {},
      ),
      StadiumAction(
        title: "Availability",
        icon: Icons.schedule_rounded,
        color: const Color(0xFFB47AFF),
        onTap: () {
          Get.toNamed('/stadiumavailability');
        },
      ),
      StadiumAction(
        title: "Analytics",
        icon: Icons.bar_chart_rounded,
        color: const Color(0xFFFF6B35),
        onTap: () {},
      ),
    ];

    return LayoutBuilder(
      builder: (context, constraints) {
        // Responsive: 2 cols on phone, 3 on tablet, 4 on large iPad
        final width = constraints.maxWidth;
        int crossAxisCount;
        double childAspectRatio;

        if (width >= 900) {
          crossAxisCount = 4;
          childAspectRatio = 1.15;
        } else if (width >= 600) {
          crossAxisCount = 3;
          childAspectRatio = 1.2;
        } else {
          crossAxisCount = 2;
          childAspectRatio = 1.2;
        }

        return Scaffold(
          backgroundColor: const Color(0xFF070D14),
          body: Padding(
            padding: EdgeInsets.symmetric(
              horizontal: width >= 600 ? 24 : 16,
              vertical: 16,
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Header row
                Row(
                  children: [
                    Container(
                      width: 4,
                      height: 22,
                      decoration: BoxDecoration(
                        color: const Color(0xFF69FF47),
                        borderRadius: BorderRadius.circular(2),
                      ),
                    ),
                    const SizedBox(width: 10),
                    const Text(
                      "Stadium Management",
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 20,
                        fontWeight: FontWeight.w700,
                        letterSpacing: -0.5,
                      ),
                    ),
                    const Spacer(),
                    Container(
                      padding: const EdgeInsets.symmetric(
                        horizontal: 10,
                        vertical: 5,
                      ),
                      decoration: BoxDecoration(
                        color: const Color(0xFF69FF47).withOpacity(0.1),
                        borderRadius: BorderRadius.circular(20),
                        border: Border.all(
                          color: const Color(0xFF69FF47).withOpacity(0.3),
                          width: 1,
                        ),
                      ),
                      child: Row(
                        children: [
                          const Icon(
                            Icons.stadium_rounded,
                            color: Color(0xFF69FF47),
                            size: 13,
                          ),
                          const SizedBox(width: 4),
                          Text(
                            "${actions.length} Actions",
                            style: const TextStyle(
                              color: Color(0xFF69FF47),
                              fontSize: 11,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),

                const SizedBox(height: 8),

                Text(
                  "Manage your stadium portfolio",
                  style: TextStyle(
                    color: Colors.white.withOpacity(0.35),
                    fontSize: 12,
                  ),
                ),

                const SizedBox(height: 20),

                Expanded(
                  child: GridView.builder(
                    itemCount: actions.length,
                    gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                      crossAxisCount: crossAxisCount,
                      mainAxisSpacing: 12,
                      crossAxisSpacing: 12,
                      childAspectRatio: childAspectRatio,
                    ),
                    itemBuilder: (context, index) {
                      final item = actions[index];
                      return ActionCard(item: item);
                    },
                  ),
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}
