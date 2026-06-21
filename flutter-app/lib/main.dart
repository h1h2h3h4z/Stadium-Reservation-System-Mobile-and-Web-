import 'dart:async';

import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/material.dart';
import 'package:flutter_stripe/flutter_stripe.dart';
import 'package:geolocator/geolocator.dart';
import 'package:get/get.dart';
import 'package:stadiumreservationsystem/Bindings/stadiumBinding.dart';
import 'package:stadiumreservationsystem/Bindings/superAdminBinding.dart';
import 'package:stadiumreservationsystem/controllers/StorageService.dart';
import 'package:stadiumreservationsystem/controllers/api_client.dart';
import 'package:stadiumreservationsystem/controllers/authControllers.dart';
import 'package:stadiumreservationsystem/controllers/playerPointsController.dart';
import 'package:stadiumreservationsystem/controllers/playerStadiumcontroller.dart';
import 'package:stadiumreservationsystem/controllers/reserveStadiumController.dart';
import 'package:stadiumreservationsystem/middlewares/authMiddleware.dart';
import 'package:stadiumreservationsystem/middlewares/superAdminMiddleware.dart';
import 'package:stadiumreservationsystem/services/locationService.dart';
import 'package:stadiumreservationsystem/services/socketService.dart';
import 'package:stadiumreservationsystem/view/authUi/login.dart';
import 'package:stadiumreservationsystem/view/authUi/signup.dart';
import 'package:stadiumreservationsystem/view/homeUI/models/consts.dart';
import 'package:stadiumreservationsystem/view/homeUI/screens/ForgetPassowrd/ForgotPasswordPage.dart';
import 'package:stadiumreservationsystem/view/homeUI/screens/bookStadiumReservation/bookStadiumPage.dart';
import 'package:stadiumreservationsystem/view/homeUI/screens/bookStadiumReservation/reserveStadium.dart';
import 'package:stadiumreservationsystem/view/homeUI/screens/editProfile/editProfile.dart';
import 'package:stadiumreservationsystem/view/homeUI/screens/player_dashboard_screen.dart';
import 'package:stadiumreservationsystem/view/homeUI/screens/stadiumDetails.dart/stadiumDetails.dart';
import 'package:stadiumreservationsystem/view/superAdminUi/dashboard_screen.dart';
import 'package:stadiumreservationsystem/view/superAdminUi/pages/StadiumActions/AddStadium.dart';
import 'package:stadiumreservationsystem/view/superAdminUi/pages/StadiumActions/EditStadium.dart';
import 'package:stadiumreservationsystem/view/superAdminUi/pages/StadiumActions/showStadiums.dart';
import 'package:stadiumreservationsystem/view/superAdminUi/pages/StadiumActions/stadiumAvailabillity.dart';
import 'package:flutter_background_geolocation/flutter_background_geolocation.dart'
    as bg;
import 'package:flutter_native_splash/flutter_native_splash.dart';

@pragma('vm:entry-point')
void backgroundHeadlessTask(bg.HeadlessEvent event) async {
  WidgetsFlutterBinding.ensureInitialized();

  // Firebase if needed
  await Firebase.initializeApp();

  // Core services
  await Get.putAsync(() => StorageService().init(), permanent: true);
  Get.put(ApiClient(), permanent: true);

  // Auth controller required for token access
  Get.put(Authcontroller(), permanent: true);

  // Location service
  Get.put(LocationService(), permanent: true);

  switch (event.name) {
    case bg.Event.LOCATION:
      final bg.Location location = event.event;

      print(
        "📍 HEADLESS LOCATION: ${location.coords.latitude}, ${location.coords.longitude}",
      );

      try {
        final locationService = Get.find<LocationService>();

        await locationService.sendLocation(
          location.coords.latitude,
          location.coords.longitude,
          location.coords.speed,
        );

        print("✅ HEADLESS — sent to API");
      } catch (e) {
        print("❌ HEADLESS SEND ERROR: $e");
      }
      break;
  }
}

void main() async {
  final binding = WidgetsFlutterBinding.ensureInitialized();
  FlutterNativeSplash.preserve(widgetsBinding: binding); // ✅ hold splash

  await Firebase.initializeApp();

  // Only the bare minimum before runApp
  await Get.putAsync(() => StorageService().init());
  Get.put(ApiClient(), permanent: true);
  Get.put(Authcontroller(), permanent: true);
  await _setup(); // just sets Stripe key — fast, keep it

  runApp(const MyApp()); // ✅ render immediately

  // Heavy stuff runs after UI is visible
  FlutterNativeSplash.remove();
  _initServicesInBackground();
}

Future<void> _initServicesInBackground() async {
  Get.put(Socketservice(), permanent: true);
  Get.put(PlayerStadiumcontroller(), permanent: true);
  Get.put(reserveStadiumcontroller(), permanent: true);
  Get.put(PlayerPointsController(), permanent: true);
  Get.put(LocationService(), permanent: true);

  bg.BackgroundGeolocation.registerHeadlessTask(backgroundHeadlessTask);
  await initBackgroundLocation();
}

Future<void> initBackgroundLocation() async {
  print("🚀 INIT LOCATION SERVICE");

  final locationService = Get.find<LocationService>();
  final socket = Get.find<Socketservice>(); // ✅ get socket instance

  // ✅ Register listener BEFORE ready()
  bg.BackgroundGeolocation.onLocation(
    (bg.Location location) async {
      print("🔥 LOCATION CALLBACK FIRED");
      print("📍 LAT: ${location.coords.latitude}");
      print("📍 LNG: ${location.coords.longitude}");

      final lat = location.coords.latitude;
      final lng = location.coords.longitude;
      final speed = location.coords.speed;

      try {
        await locationService.sendLocation(lat, lng, speed);
        socket.sendUserLocation(latitude: lat, longitude: lng, speed: speed);
      } catch (e) {
        print("❌ SEND ERROR: $e");
      }
    },
    (bg.LocationError error) {
      print("❌ LOCATION ERROR: $error");
    },
  );

  bg.BackgroundGeolocation.onMotionChange((bg.Location location) {
    print("🏃 MOTION CHANGED — isMoving: ${location.isMoving}");
  });

  bg.BackgroundGeolocation.onProviderChange((bg.ProviderChangeEvent event) {
    print("📡 PROVIDER STATE: ${event.status}");
  });

  bg.BackgroundGeolocation.onActivityChange((bg.ActivityChangeEvent event) {
    print("🚶 ACTIVITY: ${event.activity} confidence: ${event.confidence}");
  });

  // ✅ ready() AFTER listeners
  final state = await bg.BackgroundGeolocation.ready(
    bg.Config(
      // --- Accuracy ---
      desiredAccuracy: bg.Config.DESIRED_ACCURACY_HIGH,

      // --- Distance filter (0 = fire on every location update) ---
      distanceFilter: 5,

      // --- Interval (Android only) ---
      locationUpdateInterval: 1000,
      fastestLocationUpdateInterval: 1000,

      // --- ✅ Disable motion/still detection so it ALWAYS tracks ---
      disableMotionActivityUpdates: true,
      pausesLocationUpdatesAutomatically: false,

      // --- ✅ Tiny stationary radius so it exits stationary fast ---
      stationaryRadius: 5,

      // --- Background behavior ---
      startOnBoot: true,
      stopOnTerminate: false,
      enableHeadless: true,
      foregroundService: true,

      // --- Foreground notification (Android) ---
      notification: bg.Notification(
        title: "Stadium Tracker",
        text: "Tracking your location...",
        smallIcon: "mipmap/ic_launcher",
      ),

      // --- Debug ---
      debug: false, // set true only when debugging
      logLevel: bg.Config.LOG_LEVEL_OFF,
    ),
  );

  print("✅ READY STATE: ${state.enabled}");

  if (!state.enabled) {
    await bg.BackgroundGeolocation.start();
    print("▶️ LOCATION STARTED");
  }

  // ✅ Force into moving mode — bypasses STILL detection
  await bg.BackgroundGeolocation.changePace(true);
  print("🏃 PACE FORCED TO MOVING");
}

Future<void> _setup() async {
  Stripe.publishableKey = stripePublishableKey;
}

class MyApp extends StatefulWidget {
  const MyApp({super.key});

  @override
  State<MyApp> createState() => _MyAppState();
}
class _MyAppState extends State<MyApp> with WidgetsBindingObserver {
  StreamSubscription<ServiceStatus>? serviceStatusStream;

  bool? locationPermission;
  bool isLoading = true;

  @override
  void initState() {
    super.initState();

    // ✅ Register lifecycle observer
    WidgetsBinding.instance.addObserver(this);

    getPermissionLocation();

    serviceStatusStream = Geolocator.getServiceStatusStream().listen(
      (ServiceStatus status) {
        if (!mounted) return;

        if (status == ServiceStatus.enabled) {
          setState(() {
            isLoading = false;
            locationPermission = true;
          });
        } else {
          setState(() {
            isLoading = false;
            locationPermission = false;
          });
        }
      },
    );
  }

  // ✅ Track app background / close
  @override
  void didChangeAppLifecycleState(AppLifecycleState state) {
    if (state == AppLifecycleState.paused ||
        state == AppLifecycleState.inactive ||
        state == AppLifecycleState.detached) {
      try {
        if (Get.isRegistered<Authcontroller>()) {
          Get.find<Authcontroller>().setLastLogin();
        }
      } catch (e) {
        print("❌ LastLogin lifecycle error: $e");
      }
    }
  }

  @override
  void dispose() {
    // ✅ Remove observer
    WidgetsBinding.instance.removeObserver(this);

    // ✅ Cancel stream
    serviceStatusStream?.cancel();

    super.dispose();
  }

  Future<void> getPermissionLocation() async {
    try {
      bool serviceEnabled = await Geolocator.isLocationServiceEnabled();

      if (!serviceEnabled) {
        if (!mounted) return;
        setState(() {
          locationPermission = false;
          isLoading = false;
        });
        return;
      }

      LocationPermission permission = await Geolocator.checkPermission();

      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
      }

      if (permission == LocationPermission.deniedForever ||
          permission == LocationPermission.denied) {
        if (!mounted) return;
        setState(() {
          locationPermission = false;
          isLoading = false;
        });
        return;
      }

      if (!mounted) return;

      setState(() {
        locationPermission = true;
        isLoading = false;
      });
    } catch (e) {
      print("❌ PERMISSION ERROR: $e");

      if (!mounted) return;

      setState(() {
        locationPermission = false;
        isLoading = false;
      });
    }
  }

  Widget _buildLoadingScreen() {
    return const MaterialApp(
      home: Scaffold(
        body: Center(
          child: CircularProgressIndicator(),
        ),
      ),
    );
  }

  Widget _buildPermissionScreen() {
    return MaterialApp(
      home: Scaffold(
        body: Container(
          width: double.infinity,
          decoration: const BoxDecoration(
            gradient: LinearGradient(
              colors: [
                Color(0xFF0F2027),
                Color(0xFF203A43),
                Color(0xFF2C5364),
              ],
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
            ),
          ),
          child: Center(
            child: Padding(
              padding: const EdgeInsets.all(24),
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  const Icon(
                    Icons.location_off,
                    size: 90,
                    color: Colors.white,
                  ),
                  const SizedBox(height: 20),
                  const Text(
                    "Location Permission Required",
                    style: TextStyle(
                      fontSize: 22,
                      fontWeight: FontWeight.bold,
                      color: Colors.white,
                    ),
                  ),
                  const SizedBox(height: 10),
                  const Text(
                    "We need your location to show nearby stadiums and improve booking accuracy.",
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      color: Colors.white70,
                    ),
                  ),
                  const SizedBox(height: 30),
                  ElevatedButton.icon(
                    onPressed: getPermissionLocation,
                    icon: const Icon(Icons.refresh),
                    label: const Text("Retry"),
                    style: ElevatedButton.styleFrom(
                      backgroundColor: Colors.greenAccent,
                      foregroundColor: Colors.black,
                      padding: const EdgeInsets.symmetric(
                        horizontal: 30,
                        vertical: 12,
                      ),
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(12),
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (isLoading) return _buildLoadingScreen();

    if (locationPermission != true) {
      return _buildPermissionScreen();
    }

    return GetMaterialApp(
      initialRoute: '/login',
      getPages: [
        GetPage(
          name: '/login',
          page: () => LoginScreen(),
          middlewares: [Authmiddleware()],
        ),
        GetPage(
          name: '/home',
          page: () => PlayerDashboard(),
          binding: StadiumBinding(),
        ),
        GetPage(
          name: '/signup',
          page: () => SignupScreen(),
        ),
        GetPage(
          name: '/superadmin',
          page: () => DashboardScreen(),
          middlewares: [Superadminmiddleware()],
        ),
        GetPage(
          name: '/addstadium',
          page: () => AddStadium(),
          binding: Superadminbinding(),
        ),
        GetPage(
          name: '/showStadiums',
          page: () => ShowStadiums(),
          binding: Superadminbinding(),
        ),
        GetPage(
          name: '/editStadium',
          page: () => EditStadium(),
          binding: Superadminbinding(),
        ),
        GetPage(
          name: '/stadiumavailability',
          page: () => StadiumAvailabilityPage(),
          binding: Superadminbinding(),
        ),
        GetPage(
          name: '/reservestadium',
          page: () => Reservestadium(),
          binding: StadiumBinding(),
        ),
        GetPage(
          name: '/stadiumreservationpage',
          page: () => StadiumReservationPage(),
          binding: StadiumBinding(),
        ),
        GetPage(
          name: '/forgot-password',
          page: () => ForgotPasswordPage(),
        ),
        GetPage(
          name: '/edit-profile',
          page: () => EditProfilePage(),  
        ),
        GetPage(
            name: '/stadiumdetails',
            page: () => StadiumDetailsPage(),  
          )
      ],
    );
  }
}