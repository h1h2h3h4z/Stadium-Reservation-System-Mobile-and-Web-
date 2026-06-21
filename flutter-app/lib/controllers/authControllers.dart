import 'dart:async';
import 'dart:convert';
import 'dart:io';
import 'package:dio/dio.dart' as dio;
import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:get/get.dart';
import 'package:google_sign_in/google_sign_in.dart';
import 'package:stadiumreservationsystem/controllers/StorageService.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';
import 'package:stadiumreservationsystem/controllers/api_client.dart';
import 'package:stadiumreservationsystem/controllers/playerStadiumcontroller.dart';
import 'package:stadiumreservationsystem/services/socketService.dart';

class Authcontroller extends GetxController {
  var errorMessage = ''.obs;
  var token = ''.obs;
  var isLoading = false.obs;
  String ip = '192.168.228.115';
  final storage = Get.find<StorageService>();
  RxBool showPhoneDialog = false.obs;
  String? name, email;
  RxBool showsuccessDialog = false.obs;
  StreamSubscription<String>? _tokenSubscription;
  RxList notifications = [].obs;
  final RxInt unreadBookingsCount = 0.obs;
  final StreamController<Map<String, dynamic>> _notificationClickStream =
      StreamController.broadcast();
  final FlutterLocalNotificationsPlugin flutterLocalNotificationsPlugin =
      FlutterLocalNotificationsPlugin();
  StreamSubscription<RemoteMessage>? _notificationSub;
  int get unreadNotificationsCount =>
      notifications.where((n) => n['is_read'] == false).length;

  final api = Get.find<ApiClient>();
  void setNotifications(List data) {
    notifications.value = data;
  }

  Rxn<Map<String, dynamic>> user = Rxn();
  void markAsReadLocal(int id) {
    final index = notifications.indexWhere((n) => n['id'] == id);
    if (index != -1) {
      notifications[index]['is_read'] = true;
      notifications.refresh(); // VERY IMPORTANT
    }
  }

  void deleteNotificationLocal(int id) {
    notifications.removeWhere((n) => n['id'] == id);
  }

  void addNotification(var data) {
    notifications.add(data);
  }

  Future<void> loadUser() async {
    final data = getData(storage.getToken());
    if (data == null) return;

    int userId = data['userid'];

    final response = await getUserInfo(userId);

    if (response != null) {
      user.value = response; // 🔥 store user globally
    }
  }

  markAsRead(int notificationId) async {
    try {
      await api.dio.put("${storage.serverPath}auth/markasread/$notificationId");
      return;
    } catch (e) {
      return;
    }
  }

  deleteNotifications(int notificationId) async {
    try {
      await api.dio.delete(
        "${storage.serverPath}auth/deletenotification/$notificationId",
      );
      return;
    } catch (e) {
      return;
    }
  }

  Future<void> initLocalNotifications() async {
    const AndroidInitializationSettings androidSettings =
        AndroidInitializationSettings('@mipmap/ic_launcher');

    const InitializationSettings settings = InitializationSettings(
      android: androidSettings,
    );

    await flutterLocalNotificationsPlugin.initialize(
      settings: settings,
      onDidReceiveNotificationResponse: (response) {
        if (response.payload != null) {
          final data = jsonDecode(response.payload!);

          _notificationClickStream.add(data);
        }
      },
    );
  }

  void _handleNotificationNavigationFromMap(Map<String, dynamic> data) {
    final controller = Get.find<PlayerStadiumcontroller>();
    controller.changePage(6);
  }

  @override
  void onInit() async {
    super.onInit();
    initLocalNotifications();
    _notificationClickStream.stream.listen((data) {
      _handleNotificationNavigationFromMap(data);
    });

    token.value = storage.getToken();
    if (token.value != "") {
      getNotifications();
      await loadUser();
    }
    startForegroundListener();
    setupNotificationClickHandler();
  }

  Future<void> showLocalNotification(
    String title,
    String body, [
    Map<String, dynamic>? data,
  ]) async {
    const AndroidNotificationDetails androidDetails =
        AndroidNotificationDetails(
      'high_importance_channel',
      'High Importance Notifications',
      importance: Importance.max,
      priority: Priority.max,
    );

    const NotificationDetails details = NotificationDetails(
      android: androidDetails,
    );

    await flutterLocalNotificationsPlugin.show(
      id: DateTime.now().millisecondsSinceEpoch ~/ 1000 % 2147483647,
      title: title,
      body: body,
      notificationDetails: details,
      payload: data != null ? jsonEncode(data) : null, // ✅ safe
    );
  }

  void startForegroundListener() {
    _notificationSub?.cancel();

    _notificationSub = FirebaseMessaging.onMessage.listen((
      RemoteMessage message,
    ) {
      if (message.notification != null) {
        showLocalNotification(
          message.notification!.title ?? "No title",
          message.notification!.body ?? "No body",
          message.data, // 🔥 PASS DATA HERE
        );

        addNotification({
          "id": DateTime.now().millisecondsSinceEpoch,
          "title": message.data['title'],
          "message": message.data['body'],
          "type": message.data['type'],
          "related_id": message.data['related_id'],
          "is_read": false,
          "created_at": DateTime.now().toIso8601String(),
        });
      }
    });
  }

  Future<Map<String, dynamic>?> getUserInfo(int userId) async {
    try {
      final response = await api.dio.get(
        "${storage.serverPath}auth/user/$userId",
      );

      if (response.statusCode == 200) {
        return response.data;
      } else {
        print("Error loading user");
        return null;
      }
    } catch (e) {
      print("User info error: $e");
      return null;
    }
  }

  void sendNotification(
    String title,
    String message,
    String type,
    int related_id,
  ) {
    try {
      api.dio.post(
        "${storage.serverPath}auth/send-notification",
        data: {
          "user_id": getData(storage.getToken())!['userid'],
          "title": title,
          "message": message,
          "related_id": related_id,
        },
      );
    } catch (e) {
      return;
    }
  }

  Future<List> getNotifications() async {
    try {
      var userid = getData(storage.getToken())!['userid'];

      var request = await api.dio.get(
        "${storage.serverPath}auth/getnotifications/$userid",
      );

      if (request.statusCode == 200) {
        setNotifications(request.data);
        unreadBookingsCount.value = notifications
            .where(
              (noti) => noti['type'] == "bookings" && noti['is_read'] == false,
            )
            .toList()
            .length;

        return request.data;
      }
      return [];
    } catch (e) {
      return [];
    }
  }

  void setTypeAsRead(String type) async {
    try {
      var data = getData(storage.getToken());

      final response = await api.dio.post(
        "${storage.serverPath}auth/marktypeasread",
        data: {"user_id": data!['userid'], "type": type},
      );

      if (response.statusCode == 200) {
        getNotifications();
      }
    } catch (e) {
      print("❌ setTypeAsRead error: $e");
    }
  }

  void setupNotificationClickHandler() {
    storage.getToken();

    // 🔥 App opened from BACKGROUND
    FirebaseMessaging.onMessageOpenedApp.listen((RemoteMessage message) {
      _handleNotificationNavigation(message);
    });

    // 🔥 App opened from TERMINATED
    FirebaseMessaging.instance.getInitialMessage().then((message) {
      if (message != null) {
        _handleNotificationNavigation(message);
      }
    });
  }

  void _handleNotificationNavigation(RemoteMessage message) {
    final data = message.data;

    if (data.isEmpty) return;
    final controller = Get.find<PlayerStadiumcontroller>();
    controller.changePage(6);
  }

  Future<void> sendTokenToBackend(int userid) async {
    String? fcmToken = await FirebaseMessaging.instance.getToken();
    if (fcmToken == null) return;
    String deviceType = Platform.isAndroid
        ? "android"
        : Platform.isIOS
            ? "ios"
            : "web";
    await api.dio.post(
      "${storage.serverPath}auth/savetokenfirebase",
      data: {"user_id": userid, "token": fcmToken, "device_type": deviceType},
    );
  }

  void listenToTokenRefresh(int userId) {
    _tokenSubscription?.cancel();
    _tokenSubscription = FirebaseMessaging.instance.onTokenRefresh.listen((
      newToken,
    ) async {
      String deviceType = Platform.isAndroid
          ? "android"
          : Platform.isIOS
              ? "ios"
              : "web";

      await api.dio.post(
        "${storage.serverPath}auth/savetokenfirebase",
        data: {"user_id": userId, "token": newToken, "device_type": deviceType},
      );
    });
  }

  Future<void> removeTokenFromBackend(int userId) async {
    String? fcmToken = await FirebaseMessaging.instance.getToken();
    if (fcmToken == null) return;

    await api.dio.post(
      "${storage.serverPath}auth/removetokenfirebase",
      data: {"user_id": userId, "token": fcmToken},
    );
  }

  Map<String, dynamic>? getData(String token) {
    try {
      final parts = token.split('.');
      if (parts.length != 3) return null;

      final payload = utf8.decode(
        base64Url.decode(base64Url.normalize(parts[1])),
      );
      final data = jsonDecode(payload);
      return data;
    } catch (e) {
      return null;
    }
  }

  void setLastLogin() async {
    try {
      // ✅ Check token exists
      if (token.value.isNotEmpty && !storage.isTokenExpired(token.value)) {
        final userData = getData(token.value);

        // ✅ Ensure decoded token exists and userid is valid
        if (userData != null && userData['userid'] != null) {
          final userId = userData['userid'];

          await api.dio.post('${storage.serverPath}auth/lastlogin/$userId');

          print("✅ Last login updated for user $userId");
        }
      }
    } catch (e) {
      print("❌ setLastLogin ERROR: $e");
    }
  }

  void logout() async {
    final playerController = Get.find<PlayerStadiumcontroller>();
    final socket = Get.find<Socketservice>();
    int? userId = getData(storage.getToken())?['userid'];

    if (userId != null) {
      await removeTokenFromBackend(userId);
    }
    _tokenSubscription?.cancel();
    socket.disconnect();
    storage.clearToken();
    storage.clearBookId();
    storage.clearPrice();
    token.value = '';
    playerController.stopLocationTracking();
    Get.offAllNamed('/login');
  }

  Future<void> requestNotificationPermission() async {
    FirebaseMessaging messaging = FirebaseMessaging.instance;

    NotificationSettings settings = await messaging.requestPermission(
      alert: true,
      badge: true,
      sound: true,
      provisional: false,
    );

    if (settings.authorizationStatus == AuthorizationStatus.authorized) {
      print("✅ User granted permission");
    } else if (settings.authorizationStatus ==
        AuthorizationStatus.provisional) {
      print("⚠️ Provisional permission granted");
    } else {
      print("❌ User denied permission");
    }
  }

  void loginSuccess(String token) async {
    Get.find<PlayerStadiumcontroller>();
    final socket = Get.find<Socketservice>();
    this.token.value = token;

    storage.setToken(token);

    await FirebaseMessaging.instance.setAutoInitEnabled(true);

    await requestNotificationPermission();
    startForegroundListener();
    setupNotificationClickHandler();
    socket.registerUser();
    Map<String, dynamic>? data = getData(token);
    if (data == null) {
      logout();
      return;
    }
    int userId = data['userid'];
    await sendTokenToBackend(userId);
    // controller.startLocationTracking(userId);
    listenToTokenRefresh(userId);
    await loadUser();
    getNotifications();
    final role = data['role']?.toString().toLowerCase();
    final socketService = Get.find<Socketservice>();
    socketService.connect(token);
    switch (role) {
      case 'player':
        Get.offAllNamed('/home');
        break;

      case 'superadmin':
        Get.offAllNamed('/superadmin');
        break;

      default:
        logout();
    }
  }

  void login(String email, String password) async {
    errorMessage.value = '';
    isLoading.value = true;
    try {
      final response = await api.dio.post(
        "${storage.serverPath}auth/login",
        data: {"email": email, "password": password},
      );

      if (response.statusCode == 200) {
        final data = response.data;

        final jwt = data['token'];
        final refreshToken = data['refreshToken'];

        if (jwt == null || refreshToken == null) {
          errorMessage.value = "Invalid server response";
          return;
        }

        storage.setToken(jwt);
        storage.setRefreshToken(refreshToken);

        token.value = jwt;
        loginSuccess(jwt);
      } else {
        final data = response.data;
        errorMessage.value = data['message'] ?? 'Login failed';
      }
    } catch (e) {
  if (e is dio.DioException) {
    errorMessage.value =
        e.response?.data?['message'] ??
        e.response?.data?['error'] ??
        'Login failed';
  } else {
    errorMessage.value = e.toString();
  }
}
  }

  void googleLogin() async {
    try {
      name = '';
      email = '';
      await FirebaseAuth.instance.signOut();

      // Sign out from Google
      await GoogleSignIn().signOut();
      final GoogleSignInAccount? googleUser = await GoogleSignIn().signIn();

      if (googleUser == null) {
        return;
      }

      // 2️⃣ Get authentication details
      final GoogleSignInAuthentication googleAuth =
          await googleUser.authentication;

      // 3️⃣ Create Firebase credential
      final credential = GoogleAuthProvider.credential(
        accessToken: googleAuth.accessToken,
        idToken: googleAuth.idToken,
      );

      // 4️⃣ Sign in to Firebase
      final userCredential = await FirebaseAuth.instance.signInWithCredential(
        credential,
      );

      // 5️⃣ Get Firebase ID token
      final firebaseToken = await userCredential.user!.getIdToken();

      // 6️⃣ Send token to your Node.js backend
      final response = await api.dio.post(
        "${storage.serverPath}auth/google-login",
        data: {"token": firebaseToken},
      );
      var data = response.data;
      // 7️⃣ Handle response
      if (response.statusCode == 200 && data['message'] != null) {
        name = userCredential.user!.displayName;
        email = userCredential.user!.email;
        showPhoneDialog.value = true;
      } else if (response.statusCode == 200 && data['message'] == null) {
        loginSuccess(data['token']);
        storage.setRefreshToken(data['refreshToken']);
      } else {
        showPhoneDialog.value = false;
        errorMessage.value = data['message'];
      }
    } catch (e) {
      showPhoneDialog.value = false;
      errorMessage.value = 'Error Something Wrong !';
    }
  }

  void googleLoginWithPhone(String phone) async {
    try {
      errorMessage.value = '';
      if (email == '' || name == '' || phone == '') {
        errorMessage.value = 'Empty fields';
        return;
      }
      final response = await api.dio.post(
        "${storage.serverPath}auth/google-login-withphone",
        data: {"name": name, "email": email, "phone": phone},
      );
      var data = response.data;
      // 7️⃣ Handle response
      if (response.statusCode == 200) {
        loginSuccess(data['token']);
        storage.setRefreshToken(data['refreshToken']);
      } else {
        errorMessage.value = data['message'];
      }
    } catch (e) {
      errorMessage.value = "Error  ${e.toString()}";
    }
  }

  void signUp(
    String name,
    String email,
    String password,
    String phone,
    File? imageFile,
  ) async {
    try {
      errorMessage.value = '';

      if (email.isEmpty || name.isEmpty || phone.isEmpty || password.isEmpty) {
        errorMessage.value = 'Empty fields';
        return;
      }

      dio.FormData formData = dio.FormData.fromMap({
        "name": name,
        "email": email,
        "phone": phone,
        "password": password,
        if (imageFile != null)
          "profileImage": await dio.MultipartFile.fromFile(
            imageFile.path,
            filename: imageFile.path.split('/').last,
          ),
      });
      final response = await api.dio.post("auth/signup", data: formData);

      if (response.statusCode == 200) {
        showsuccessDialog.value = true;
      } else {
        errorMessage.value = response.data["message"] ?? "Signup failed";
      }
    } catch (e) {
      errorMessage.value = "Error: ${e.toString()}";
    }
  }

 Future<bool> editProfile(
    String name,
    String phone,
    File? imageFile,
  ) async {
    try {
      errorMessage.value = '';

      if (name.isEmpty || phone.isEmpty) {
        errorMessage.value = 'Empty fields';
        return false;
      }
      int userId = getData(storage.getToken())!['userid'];
      dio.FormData formData = dio.FormData.fromMap({
        "name": name,
        "phone": phone,
        if (imageFile != null)
          "profileImage": await dio.MultipartFile.fromFile(
            imageFile.path,
            filename: imageFile.path.split('/').last,
          ),
      });
      final response =
          await api.dio.put("auth/edit-profile/$userId", data: formData);

      if (response.statusCode == 200) {
        return true;
      } else {
        errorMessage.value = response.data["message"] ?? "Edit profile failed";
        return false;
      }
    } catch (e) {
      errorMessage.value = "Error: ${e.toString()}";
      return false;
    }
  }
}
