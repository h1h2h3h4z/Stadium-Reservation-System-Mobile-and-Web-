import 'package:get/get.dart';
import 'package:stadiumreservationsystem/controllers/playerPointsController.dart';
import 'package:stadiumreservationsystem/controllers/playerStadiumcontroller.dart';
import 'package:stadiumreservationsystem/controllers/reserveStadiumController.dart';

class StadiumBinding extends Bindings {
  @override
  void dependencies() {
    Get.lazyPut(() => PlayerStadiumcontroller());
    Get.lazyPut(() => reserveStadiumcontroller());
    Get.put(() => PlayerPointsController());
    
  }
}
