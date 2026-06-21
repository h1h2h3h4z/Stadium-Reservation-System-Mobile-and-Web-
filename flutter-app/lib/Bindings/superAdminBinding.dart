import 'package:get/get.dart';
import 'package:stadiumreservationsystem/controllers/superAdminStadiumControllers.dart';

class Superadminbinding extends Bindings{
  @override
  void dependencies() {
        Get.lazyPut(() => Superadminstadiumcontrollers());
  }
  
}