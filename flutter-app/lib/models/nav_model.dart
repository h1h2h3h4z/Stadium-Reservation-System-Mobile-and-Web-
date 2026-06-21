import 'package:flutter/material.dart';

class NavItem {
  final String title;
  final IconData icon;
  final Color accentColor;
  final String badge;

  const NavItem({
    required this.title,
    required this.icon,
    required this.accentColor,
    this.badge = '',
  });
}

final List<NavItem> navItems = [
  NavItem(
    title: 'Dashboard Analytics',
    icon: Icons.bar_chart_rounded,
    accentColor: Color(0xFF00E5FF),
    badge: '',
  ),
  NavItem(
    title: 'Stadium Management',
    icon: Icons.stadium_rounded,
    accentColor: Color(0xFF69FF47),
    badge: '3',
  ),
  NavItem(
    title: 'Reservation Management',
    icon: Icons.event_available_rounded,
    accentColor: Color(0xFFFF6B35),
    badge: '12',
  ),
  NavItem(
    title: 'User Management',
    icon: Icons.group_rounded,
    accentColor: Color(0xFFB47AFF),
    badge: '',
  ),
  NavItem(
    title: 'Payment Management',
    icon: Icons.payments_rounded,
    accentColor: Color(0xFF00E5FF),
    badge: '5',
  ),
  NavItem(
    title: 'Reviews & Ratings',
    icon: Icons.star_rounded,
    accentColor: Color(0xFFFFD600),
    badge: '',
  ),
  NavItem(
    title: 'Location Tracking',
    icon: Icons.location_on_rounded,
    accentColor: Color(0xFF69FF47),
    badge: '',
  ),
  NavItem(
    title: 'Notifications',
    icon: Icons.notifications_rounded,
    accentColor: Color(0xFFFF6B35),
    badge: '9',
  ),
  NavItem(
    title: 'System Settings',
    icon: Icons.settings_rounded,
    accentColor: Color(0xFFB47AFF),
    badge: '',
  ),
];
