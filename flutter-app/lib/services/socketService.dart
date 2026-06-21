import 'package:get/get.dart';
import 'package:socket_io_client/socket_io_client.dart' as IO;
import 'package:stadiumreservationsystem/controllers/StorageService.dart';
import 'package:stadiumreservationsystem/controllers/authControllers.dart';

class Socketservice extends GetxController {
  final storage = Get.find<StorageService>();

  IO.Socket? socket;
  bool _isConnected = false;
  bool _isConnecting = false;

  // ==========================
  // CONNECT SOCKET
  // ==========================
  void connect(String token) {
    if (_isConnected || _isConnecting) {
      print("⚠️ Socket already connected/connecting");
      return;
    }

    if (socket != null) {
      print("⚠️ Existing socket detected");
      return;
    }

    _isConnecting = true;

    socket = IO.io(
      storage.socketpath,
      IO.OptionBuilder()
          .setTransports(['websocket'])
          .disableAutoConnect()
          .setAuth({'token': token})
          .enableReconnection()
          .setReconnectionAttempts(999999)
          .setReconnectionDelay(2000)
          .setReconnectionDelayMax(5000)
          .build(),
    );

    // ==========================
    // ON CONNECT
    // ==========================
    socket!.onConnect((_) {
      _isConnected = true;
      _isConnecting = false;

      // print("✅ SOCKET CONNECTED");

      registerUser();
    });

    // ==========================
    // CONNECT ERROR
    // ==========================
    socket!.onConnectError((data) {
      _isConnected = false;
      _isConnecting = false;

      print("❌ CONNECT ERROR: $data");
    });

    // ==========================
    // GENERAL ERROR
    // ==========================
    socket!.onError((data) {
      _isConnected = false;

      print("❌ SOCKET ERROR: $data");
    });

    // ==========================
    // DISCONNECT
    // ==========================
    socket!.onDisconnect((_) {
      _isConnected = false;

      print("⚠️ SOCKET DISCONNECTED");
    });

    socket!.connect();
  }

  // ==========================
  // REGISTER USER
  // ==========================
  void registerUser() {
    if (!_canUseSocket()) return;

    try {
      final authcontroller = Get.find<Authcontroller>();
      final token = storage.getToken();

      if (token.isEmpty) {
        print("❌ No token found");
        return;
      }

      final userData = authcontroller.getData(token);

      if (userData == null || userData['userid'] == null) {
        print("❌ Invalid user token");
        return;
      }

      final userId = userData['userid'];

      socket!.emit("registerUser", userId);

      print("👤 USER REGISTERED: $userId");
    } catch (e) {
      print("❌ REGISTER USER ERROR: $e");
    }
  }

  // ==========================
  // SEND LOCATION
  // ==========================
  void sendUserLocation({
    required double latitude,
    required double longitude,
    double? speed,
  }) {
    if (!_canUseSocket()) return;

    try {
      final authcontroller = Get.find<Authcontroller>();
      final token = storage.getToken();

      if (token.isEmpty) {
        print("❌ No token available");
        return;
      }

      final userData = authcontroller.getData(token);

      if (userData == null || userData['userid'] == null) {
        print("❌ Invalid token data");
        return;
      }

      final userId = userData['userid'];

      socket!.emit("updateLocation", {
        "userid": userId,
        "latitude": latitude,
        "longitude": longitude,
        "speed": speed ?? 0,
        "timestamp": DateTime.now().toIso8601String(),
      });

      print(
        "📡 LOCATION SENT — User: $userId | Lat: $latitude | Lng: $longitude",
      );
    } catch (e) {
      print("❌ LOCATION EMIT ERROR: $e");
    }
  }

  // ==========================
  // SOCKET VALIDATION
  // ==========================
  bool _canUseSocket() {
    if (socket == null) {
      print("❌ Socket is NULL");
      return false;
    }

    if (!_isConnected || !socket!.connected) {
      print("❌ Socket not connected — reconnecting...");
      socket!.connect();
      return false;
    }

    return true;
  }

  // ==========================
  // DISCONNECT
  // ==========================
  void disconnect() {
    try {
      socket?.disconnect();
      socket?.dispose();
      socket = null;

      _isConnected = false;
      _isConnecting = false;

      print("🔌 SOCKET DISPOSED");
    } catch (e) {
      print("❌ DISCONNECT ERROR: $e");
    }
  }

  @override
  void onClose() {
    disconnect();
    super.onClose();
  }
}