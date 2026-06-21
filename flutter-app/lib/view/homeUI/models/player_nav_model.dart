import 'package:flutter/material.dart';

class PlayerNavItem {
  final String title;
  final String subtitle;
  final IconData icon;
  final Color accentColor;
  

  const PlayerNavItem({
    required this.title,
    required this.subtitle,
    required this.icon,
    required this.accentColor,
    
  });
}

final List<PlayerNavItem> playerNavItems = [
  PlayerNavItem(
    title: 'Home',
    subtitle: 'Overview & quick access',
    icon: Icons.home_rounded,
    accentColor: Color(0xFF39FF14),
    
  ),
  PlayerNavItem(
    title: 'Explore',
    subtitle: 'Browse stadiums near you',
    icon: Icons.explore_rounded,
    accentColor: Color(0xFF00E5FF),
    
  ),
  PlayerNavItem(
    title: 'My Bookings',
    subtitle: 'Upcoming & past reservations',
    icon: Icons.event_note_rounded,
    accentColor: Color(0xFFFF6B35),
    
  ),
  PlayerNavItem(
    title: 'Nearby Map',
    subtitle: 'Stadiums around you',
    icon: Icons.map_rounded,
    accentColor: Color(0xFF39FF14),
   
  ),
  PlayerNavItem(
    title: 'Payments',
    subtitle: 'Billing & transaction history',
    icon: Icons.account_balance_wallet_rounded,
    accentColor: Color(0xFFFFD600),
    
  ),
  PlayerNavItem(
    title: 'Reviews',
    subtitle: 'Your ratings & feedback',
    icon: Icons.star_half_rounded,
    accentColor: Color(0xFFFF6B35),
    
  ),
  PlayerNavItem(
    title: 'Notifications',
    subtitle: 'Alerts & updates',
    icon: Icons.notifications_rounded,
    accentColor: Color(0xFF00E5FF),
  
  ),
  PlayerNavItem(
    title: 'Profile',
    subtitle: 'Account & preferences',
    icon: Icons.person_rounded,
    accentColor: Color(0xFFB47AFF),
    
  ),
];
