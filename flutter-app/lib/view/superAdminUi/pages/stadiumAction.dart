import 'package:flutter/material.dart';

class StadiumAction {
  final String title;
  final IconData icon;
  final Color color;
  final VoidCallback onTap;

  StadiumAction({
    required this.title,
    required this.icon,
    required this.color,
    required this.onTap,
  });
}