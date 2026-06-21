import 'dart:ui' as ui;

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:geolocator/geolocator.dart';
import 'package:get/get.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart';
import 'package:stadiumreservationsystem/view/homeUI/screens/bookStadiumReservation/map_fab.dart';
import 'package:stadiumreservationsystem/view/homeUI/screens/bookStadiumReservation/stadium_details_sheet.dart';


class Reservestadium extends StatefulWidget {
  const Reservestadium({super.key});

  @override
  State<Reservestadium> createState() => _MyReservationStadiumPage();
}

class _MyReservationStadiumPage extends State<Reservestadium>
    with TickerProviderStateMixin {
  BitmapDescriptor? customIcon;
  GoogleMapController? _mapController;

  bool? locationPermission;
  String? errorText;
  bool _isSatellite = false;
  bool _isSearchOpen = false;

  late AnimationController _bannerCtrl;
  late Animation<Offset> _bannerSlide;
  late AnimationController _headerCtrl;
  late Animation<double> _headerFade;
  late Animation<Offset> _headerSlide;

  final TextEditingController _searchController = TextEditingController();

  // ── Dark map style ─────────────────────────────────────────────────────
  static const String _darkMapStyle = '''[
    {"elementType":"geometry","stylers":[{"color":"#0d1117"}]},
    {"elementType":"labels.icon","stylers":[{"visibility":"off"}]},
    {"elementType":"labels.text.fill","stylers":[{"color":"#666e82"}]},
    {"elementType":"labels.text.stroke","stylers":[{"color":"#0d1117"}]},
    {"featureType":"administrative","elementType":"geometry","stylers":[{"color":"#1f2430"}]},
    {"featureType":"administrative.country","elementType":"labels.text.fill","stylers":[{"color":"#9aa0ad"}]},
    {"featureType":"road","elementType":"geometry","stylers":[{"color":"#1a1f2e"}]},
    {"featureType":"road","elementType":"geometry.stroke","stylers":[{"color":"#212a37"}]},
    {"featureType":"road.highway","elementType":"geometry","stylers":[{"color":"#1e2535"}]},
    {"featureType":"transit","elementType":"geometry","stylers":[{"color":"#1a1f2e"}]},
    {"featureType":"water","elementType":"geometry","stylers":[{"color":"#0a0f1a"}]}
  ]''';

  @override
  void initState() {
    super.initState();
    loadMarker();
    getPermissionLocation();

    _bannerCtrl = AnimationController(
        vsync: this, duration: const Duration(milliseconds: 400));
    _bannerSlide = Tween<Offset>(
      begin: const Offset(0, -1.2),
      end: Offset.zero,
    ).animate(CurvedAnimation(parent: _bannerCtrl, curve: Curves.easeOut));

    _headerCtrl = AnimationController(
        vsync: this, duration: const Duration(milliseconds: 600));
    _headerFade =
        CurvedAnimation(parent: _headerCtrl, curve: Curves.easeOut);
    _headerSlide = Tween<Offset>(
      begin: const Offset(0, -0.08),
      end: Offset.zero,
    ).animate(CurvedAnimation(parent: _headerCtrl, curve: Curves.easeOut));

    _headerCtrl.forward();
  }

  @override
  void dispose() {
    _bannerCtrl.dispose();
    _headerCtrl.dispose();
    _searchController.dispose();
    _mapController?.dispose();
    super.dispose();
  }

  // ── Marker builder ─────────────────────────────────────────────────────
  Future<BitmapDescriptor> _getSmallMarker(String path, int width) async {
    final ByteData data = await rootBundle.load(path);
    final ui.Codec codec = await ui.instantiateImageCodec(
      data.buffer.asUint8List(),
      targetWidth: width,
    );
    final ui.FrameInfo fi = await codec.getNextFrame();
    final ByteData? bytes =
        await fi.image.toByteData(format: ui.ImageByteFormat.png);
    return BitmapDescriptor.fromBytes(bytes!.buffer.asUint8List());
  }

  Future<void> loadMarker() async {
    try {
      final icon =
          await _getSmallMarker('assets/images/stadium.png', 90);
      setState(() => customIcon = icon);
    } catch (_) {
      setState(() => customIcon = BitmapDescriptor.defaultMarkerWithHue(
          BitmapDescriptor.hueGreen));
    }
  }

  // ── Location ───────────────────────────────────────────────────────────
  Future<void> getPermissionLocation() async {
    try {
      bool serviceEnabled = await Geolocator.isLocationServiceEnabled();
      if (!serviceEnabled) {
        setState(() {
          locationPermission = false;
          errorText = 'Enable location services to see your position';
        });
        _bannerCtrl.forward();
        return;
      }
      LocationPermission permission = await Geolocator.checkPermission();
      if (permission == LocationPermission.denied) {
        permission = await Geolocator.requestPermission();
      }
      if (permission == LocationPermission.deniedForever) {
        setState(() {
          locationPermission = false;
          errorText = 'Location permission permanently denied';
        });
        _bannerCtrl.forward();
        return;
      }
      setState(() => locationPermission = true);
      _bannerCtrl.reverse();
    } catch (_) {
      setState(() => locationPermission = false);
    }
  }

  Future<void> _goToMyLocation() async {
    if (locationPermission != true) {
      await getPermissionLocation();
      return;
    }
    try {
      final pos = await Geolocator.getCurrentPosition();
      _mapController?.animateCamera(CameraUpdate.newLatLngZoom(
        LatLng(pos.latitude, pos.longitude),
        15,
      ));
    } catch (_) {}
  }

  void _toggleMapType() {
    setState(() => _isSatellite = !_isSatellite);
  }

  void _zoomIn() => _mapController?.animateCamera(CameraUpdate.zoomIn());
  void _zoomOut() => _mapController?.animateCamera(CameraUpdate.zoomOut());

  // ── Build ──────────────────────────────────────────────────────────────
  @override
  Widget build(BuildContext context) {
    final args = Get.arguments ?? {};
    final double latitude =
        double.tryParse(args['latitude']?.toString() ?? '') ?? 33.8938;
    final double longitude =
        double.tryParse(args['longitude']?.toString() ?? '') ?? 35.5018;
    final String stadiumName = (args['name'] ?? 'Stadium').toString();

    final Set<Marker> markers = {
      if (customIcon != null)
        Marker(
          markerId: const MarkerId('stadium_main'),
          position: LatLng(latitude, longitude),
          icon: customIcon!,
          onTap: () => showStadiumDetailsSheet(context, args),
          infoWindow: InfoWindow(
            title: stadiumName,
            snippet: 'Tap to view details',
          ),
        ),
    };

    final CameraPosition cameraPosition = CameraPosition(
      zoom: 14,
      target: LatLng(latitude, longitude),
    );

    if (customIcon == null) {
      return const Scaffold(
        backgroundColor: Color(0xFF0D1117),
        body: Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              CircularProgressIndicator(color: Color(0xFF00E676)),
              SizedBox(height: 16),
              Text('Loading map…',
                  style: TextStyle(
                      color: Colors.white60,
                      fontFamily: 'Rajdhani',
                      fontSize: 14)),
            ],
          ),
        ),
      );
    }

    return Scaffold(
      backgroundColor: const Color(0xFF0D1117),
      body: Stack(
        children: [
          // ── MAP ────────────────────────────────────────────────
          GoogleMap(
            markers: markers,
            initialCameraPosition: cameraPosition,
            mapType: _isSatellite ? MapType.satellite : MapType.normal,
            myLocationEnabled: locationPermission == true,
            myLocationButtonEnabled: false,
            zoomControlsEnabled: false,
            compassEnabled: false,
            onMapCreated: (ctrl) {
              _mapController = ctrl;
              if (!_isSatellite) {
                ctrl.setMapStyle(_darkMapStyle);
              }
            },
          ),

          // ── TOP OVERLAY ────────────────────────────────────────
          SafeArea(
            child: Column(
              children: [
                // Location permission banner
                SlideTransition(
                  position: _bannerSlide,
                  child: locationPermission == false
                      ? Container(
                          margin: const EdgeInsets.fromLTRB(16, 10, 16, 0),
                          padding: const EdgeInsets.symmetric(
                              horizontal: 14, vertical: 10),
                          decoration: BoxDecoration(
                            color: const Color(0xFFEF4444).withOpacity(0.9),
                            borderRadius: BorderRadius.circular(14),
                            boxShadow: [
                              BoxShadow(
                                color: const Color(0xFFEF4444)
                                    .withOpacity(0.3),
                                blurRadius: 16,
                                offset: const Offset(0, 4),
                              ),
                            ],
                          ),
                          child: Row(
                            children: [
                              const Icon(Icons.location_off_rounded,
                                  color: Colors.white, size: 18),
                              const SizedBox(width: 10),
                              Expanded(
                                child: Text(
                                  errorText ?? 'Enable location',
                                  style: const TextStyle(
                                    color: Colors.white,
                                    fontSize: 13,
                                    fontFamily: 'Rajdhani',
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                              ),
                              GestureDetector(
                                onTap: getPermissionLocation,
                                child: Container(
                                  padding: const EdgeInsets.symmetric(
                                      horizontal: 10, vertical: 5),
                                  decoration: BoxDecoration(
                                    color: Colors.white.withOpacity(0.2),
                                    borderRadius: BorderRadius.circular(8),
                                  ),
                                  child: const Text(
                                    'Enable',
                                    style: TextStyle(
                                      color: Colors.white,
                                      fontSize: 12,
                                      fontFamily: 'Rajdhani',
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                ),
                              ),
                            ],
                          ),
                        )
                      : const SizedBox.shrink(),
                ),

                // Header card: back + title + search
                FadeTransition(
                  opacity: _headerFade,
                  child: SlideTransition(
                    position: _headerSlide,
                    child: Container(
                      margin: const EdgeInsets.fromLTRB(16, 10, 16, 0),
                      padding: const EdgeInsets.symmetric(
                          horizontal: 12, vertical: 10),
                      decoration: BoxDecoration(
                        color: const Color(0xFF0F1420).withOpacity(0.95),
                        borderRadius: BorderRadius.circular(18),
                        border: Border.all(
                            color: Colors.white.withOpacity(0.08)),
                        boxShadow: [
                          BoxShadow(
                            color: Colors.black.withOpacity(0.45),
                            blurRadius: 20,
                            offset: const Offset(0, 6),
                          ),
                        ],
                      ),
                      child: AnimatedCrossFade(
                        duration: const Duration(milliseconds: 250),
                        crossFadeState: _isSearchOpen
                            ? CrossFadeState.showSecond
                            : CrossFadeState.showFirst,
                        firstChild: Row(
                          children: [
                            // Back button
                            GestureDetector(
                              onTap: () => Get.back(),
                              child: Container(
                                width: 38,
                                height: 38,
                                decoration: BoxDecoration(
                                  color: Colors.white.withOpacity(0.07),
                                  borderRadius: BorderRadius.circular(10),
                                  border: Border.all(
                                      color: Colors.white.withOpacity(0.1)),
                                ),
                                child: const Icon(
                                    Icons.arrow_back_ios_new_rounded,
                                    color: Colors.white,
                                    size: 15),
                              ),
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    stadiumName,
                                    style: const TextStyle(
                                      color: Colors.white,
                                      fontSize: 15,
                                      fontWeight: FontWeight.w800,
                                      fontFamily: 'Rajdhani',
                                      letterSpacing: -0.2,
                                    ),
                                    overflow: TextOverflow.ellipsis,
                                  ),
                                  Text(
                                    'Tap the pin to reserve',
                                    style: TextStyle(
                                      color: Colors.white.withOpacity(0.4),
                                      fontSize: 11,
                                      fontFamily: 'Rajdhani',
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            // Search toggle
                            GestureDetector(
                              onTap: () =>
                                  setState(() => _isSearchOpen = true),
                              child: Container(
                                width: 38,
                                height: 38,
                                decoration: BoxDecoration(
                                  color: Colors.white.withOpacity(0.07),
                                  borderRadius: BorderRadius.circular(10),
                                  border: Border.all(
                                      color: Colors.white.withOpacity(0.1)),
                                ),
                                child: Icon(Icons.search_rounded,
                                    color: Colors.white.withOpacity(0.8),
                                    size: 18),
                              ),
                            ),
                          ],
                        ),
                        secondChild: Row(
                          children: [
                            Expanded(
                              child: TextField(
                                controller: _searchController,
                                autofocus: true,
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontFamily: 'Rajdhani',
                                  fontSize: 14,
                                ),
                                decoration: InputDecoration(
                                  hintText: 'Search stadiums…',
                                  hintStyle: TextStyle(
                                    color: Colors.white.withOpacity(0.3),
                                    fontFamily: 'Rajdhani',
                                  ),
                                  border: InputBorder.none,
                                  isDense: true,
                                  contentPadding:
                                      const EdgeInsets.symmetric(vertical: 8),
                                  prefixIcon: Icon(Icons.search_rounded,
                                      color: const Color(0xFF00E676),
                                      size: 18),
                                ),
                              ),
                            ),
                            GestureDetector(
                              onTap: () {
                                setState(() {
                                  _isSearchOpen = false;
                                  _searchController.clear();
                                });
                              },
                              child: Padding(
                                padding:
                                    const EdgeInsets.symmetric(horizontal: 8),
                                child: Icon(Icons.close_rounded,
                                    color: Colors.white.withOpacity(0.6),
                                    size: 18),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
                ),
              ],
            ),
          ),

          // ── BOTTOM QUICK STRIP ─────────────────────────────────
          Positioned(
            bottom: 24,
            left: 16,
            right: 16,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                // Map controls (right side column)
                Column(
                  children: [
                    MapFab(
                      icon: Icons.add_rounded,
                      onTap: _zoomIn,
                      tooltip: 'Zoom in',
                    ),
                    const SizedBox(height: 8),
                    MapFab(
                      icon: Icons.remove_rounded,
                      onTap: _zoomOut,
                      tooltip: 'Zoom out',
                    ),
                    const SizedBox(height: 8),
                    MapFab(
                      icon: Icons.my_location_rounded,
                      iconColor: const Color(0xFF00E676),
                      onTap: _goToMyLocation,
                      tooltip: 'My location',
                    ),
                    const SizedBox(height: 8),
                    MapFab(
                      icon: _isSatellite
                          ? Icons.map_rounded
                          : Icons.satellite_alt_rounded,
                      onTap: _toggleMapType,
                      tooltip:
                          _isSatellite ? 'Road map' : 'Satellite view',
                    ),
                  ],
                ),
                const SizedBox(height: 14),

                // Bottom CTA strip
                GestureDetector(
                  onTap: () => showStadiumDetailsSheet(context, args),
                  child: Container(
                    width: double.infinity,
                    padding: const EdgeInsets.symmetric(
                        horizontal: 18, vertical: 14),
                    decoration: BoxDecoration(
                      color: const Color(0xFF0F1420).withOpacity(0.97),
                      borderRadius: BorderRadius.circular(18),
                      border: Border.all(
                          color: Colors.white.withOpacity(0.08)),
                      boxShadow: [
                        BoxShadow(
                          color: Colors.black.withOpacity(0.45),
                          blurRadius: 20,
                          offset: const Offset(0, 6),
                        ),
                      ],
                    ),
                    child: Row(
                      children: [
                        Container(
                          width: 42,
                          height: 42,
                          decoration: BoxDecoration(
                            gradient: const LinearGradient(
                              colors: [Color(0xFF00E676), Color(0xFF00BFA5)],
                              begin: Alignment.topLeft,
                              end: Alignment.bottomRight,
                            ),
                            borderRadius: BorderRadius.circular(12),
                          ),
                          child: const Icon(Icons.stadium_rounded,
                              color: Color(0xFF0D1117), size: 22),
                        ),
                        const SizedBox(width: 12),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                stadiumName,
                                style: const TextStyle(
                                  color: Colors.white,
                                  fontSize: 14,
                                  fontWeight: FontWeight.w700,
                                  fontFamily: 'Rajdhani',
                                ),
                                overflow: TextOverflow.ellipsis,
                              ),
                              Text(
                                'View details & reserve seats',
                                style: TextStyle(
                                  color: Colors.white.withOpacity(0.45),
                                  fontSize: 11,
                                  fontFamily: 'Rajdhani',
                                ),
                              ),
                            ],
                          ),
                        ),
                        Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 14, vertical: 8),
                          decoration: BoxDecoration(
                            gradient: const LinearGradient(
                              colors: [Color(0xFF00E676), Color(0xFF00BFA5)],
                            ),
                            borderRadius: BorderRadius.circular(10),
                            boxShadow: [
                              BoxShadow(
                                color: const Color(0xFF00E676)
                                    .withOpacity(0.3),
                                blurRadius: 10,
                                offset: const Offset(0, 3),
                              ),
                            ],
                          ),
                          child: const Text(
                            'View',
                            style: TextStyle(
                              color: Color(0xFF0D1117),
                              fontSize: 12,
                              fontFamily: 'Rajdhani',
                              fontWeight: FontWeight.w800,
                              letterSpacing: 0.5,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}