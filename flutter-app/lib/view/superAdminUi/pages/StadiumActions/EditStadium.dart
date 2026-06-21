import 'package:flutter/material.dart';
import 'package:get/get.dart';
import 'package:stadiumreservationsystem/controllers/superAdminStadiumControllers.dart';

class EditStadium extends StatefulWidget {
  @override
  State<EditStadium> createState() => _MyEditStadiumWidget();
}

class _MyEditStadiumWidget extends State<EditStadium> {
  Superadminstadiumcontrollers superController =
      Get.find<Superadminstadiumcontrollers>();

  @override
  void initState() {
    super.initState();
  }

  final args = Get.arguments;
  @override
  Widget build(BuildContext context) {
   
    return Scaffold(appBar: AppBar(title: Text("Edit Stadiums")));
  }
}
