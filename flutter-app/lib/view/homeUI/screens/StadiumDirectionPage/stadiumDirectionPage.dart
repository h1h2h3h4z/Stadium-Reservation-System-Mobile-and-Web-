import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_polyline_points/flutter_polyline_points.dart';
import 'package:geolocator/geolocator.dart';
import 'package:get/get.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart';
import 'package:stadiumreservationsystem/controllers/StorageService.dart';
import 'package:stadiumreservationsystem/controllers/playerStadiumcontroller.dart';

// ─────────────────────────────────────────────────────────────────────────────
// PALETTE (consistent with the rest of the app)
// ─────────────────────────────────────────────────────────────────────────────
const _bg = Color(0xFF0D1117);
const _card = Color(0xFF141824);
const _surface = Color(0xFF1A1F2E);
const _green = Color(0xFF00E676);
const _blue = Color(0xFF60A5FA);
const _red = Color(0xFFEF4444);
const _yellow = Color(0xFFFBBF24);

class StadiumDirectionsPage extends StatefulWidget {
  final bool embedded;
  const StadiumDirectionsPage({super.key, this.embedded = false});

  @override
  State<StadiumDirectionsPage> createState() => _StadiumDirectionsPageState();
}

class _StadiumDirectionsPageState extends State<StadiumDirectionsPage>
    with TickerProviderStateMixin {
  // ── Controllers ───────────────────────────────────────────────────────
  final playerController = Get.find<PlayerStadiumcontroller>();
  final storage = Get.find<StorageService>();
  GoogleMapController? _mapController;

  // ── State ─────────────────────────────────────────────────────────────
  List _stadiums = [];
  bool _loading = true;
  bool _showMap = false;
  bool _routeLoading = false;
  String _searchQuery = '';

  Map? _selectedStadium;
  double? _destinationLat;
  double? _destinationLng;
  double? _myLat;
  double? _myLng;
  double? _distanceKm;
  String? _routeError;

  List<LatLng> _polylineCoords = [];

  StreamSubscription<Position>? _posStream;

  // ── Animations ────────────────────────────────────────────────────────
  late AnimationController _fadeCtrl;
  late Animation<double> _fadeAnim;
  late AnimationController _slideCtrl;
  late Animation<Offset> _slideAnim;

  // ── Map style ─────────────────────────────────────────────────────────
  static const String _darkMapStyle = '''[
    {"elementType":"geometry","stylers":[{"color":"#0d1117"}]},
    {"elementType":"labels.text.fill","stylers":[{"color":"#666e82"}]},
    {"elementType":"labels.text.stroke","stylers":[{"color":"#0d1117"}]},
    {"featureType":"road","elementType":"geometry","stylers":[{"color":"#1a1f2e"}]},
    {"featureType":"road.highway","elementType":"geometry","stylers":[{"color":"#1e2535"}]},
    {"featureType":"water","elementType":"geometry","stylers":[{"color":"#0a0f1a"}]},
    {"featureType":"poi","elementType":"geometry","stylers":[{"color":"#111827"}]},
    {"featureType":"transit","elementType":"geometry","stylers":[{"color":"#1a1f2e"}]}
  ]''';

  @override
  void initState() {
    super.initState();

    _fadeCtrl = AnimationController(
        vsync: this, duration: const Duration(milliseconds: 500));
    _fadeAnim =
        CurvedAnimation(parent: _fadeCtrl, curve: Curves.easeOut);

    _slideCtrl = AnimationController(
        vsync: this, duration: const Duration(milliseconds: 380));
    _slideAnim = Tween<Offset>(
      begin: const Offset(0, 0.06),
      end: Offset.zero,
    ).animate(CurvedAnimation(parent: _slideCtrl, curve: Curves.easeOut));

    _init();
  }

  @override
  void dispose() {
    _posStream?.cancel();
    _mapController?.dispose();
    _fadeCtrl.dispose();
    _slideCtrl.dispose();
    super.dispose();
  }

  Future<void> _init() async {
    await _getLocation();
    await _loadStadiums();
    _startLocationStream();
  }

  // ── Location ──────────────────────────────────────────────────────────
  Future<void> _getLocation() async {
    try {
      bool svc = await Geolocator.isLocationServiceEnabled();
      if (!svc) return;
      LocationPermission p = await Geolocator.checkPermission();
      if (p == LocationPermission.denied) {
        p = await Geolocator.requestPermission();
      }
      if (p == LocationPermission.deniedForever) return;
      final pos = await Geolocator.getCurrentPosition(
          desiredAccuracy: LocationAccuracy.best);
      setState(() {
        _myLat = pos.latitude;
        _myLng = pos.longitude;
      });
    } catch (_) {}
  }

  void _startLocationStream() {
    _posStream = Geolocator.getPositionStream(
      locationSettings: const LocationSettings(
        accuracy: LocationAccuracy.best,
        distanceFilter: 10,
      ),
    ).listen((pos) {
      if (!mounted) return;
      setState(() {
        _myLat = pos.latitude;
        _myLng = pos.longitude;
      });
      // Update distance live
      if (_destinationLat != null && _destinationLng != null) {
        _updateDistance();
      }
    });
  }

  void _updateDistance() {
    if (_myLat == null || _myLng == null ||
        _destinationLat == null || _destinationLng == null) return;
    final d = Geolocator.distanceBetween(
        _myLat!, _myLng!, _destinationLat!, _destinationLng!);
    setState(() => _distanceKm = d / 1000);
  }

  // ── Stadiums ──────────────────────────────────────────────────────────
  Future<void> _loadStadiums() async {
    final data = await playerController.showStadiums();
    if (!mounted) return;
    setState(() {
      _stadiums = data;
      _loading = false;
    });
    _fadeCtrl.forward();
    _slideCtrl.forward();
  }

  List get _filtered {
    if (_searchQuery.isEmpty) return _stadiums;
    return _stadiums.where((s) {
      final name = (s['name'] ?? '').toString().toLowerCase();
      final loc = (s['location'] ?? '').toString().toLowerCase();
      return name.contains(_searchQuery) || loc.contains(_searchQuery);
    }).toList();
  }

  // ── Route ─────────────────────────────────────────────────────────────
  Future<void> _getRoute(Map stadium) async {
    final lat = double.tryParse(stadium['latitude'].toString());
    final lng = double.tryParse(stadium['longitude'].toString());
    if (lat == null || lng == null) return;

    if (_myLat == null || _myLng == null) {
      await _getLocation();
    }
    if (_myLat == null || _myLng == null) {
      _showSnack('Could not get your location');
      return;
    }

    setState(() {
      _selectedStadium = stadium;
      _destinationLat = lat;
      _destinationLng = lng;
      _routeLoading = true;
      _routeError = null;
      _polylineCoords = [];
    });
    _updateDistance();

    try {
      final polylinePoints = PolylinePoints(
        apiKey: 'AIzaSyCVA7-wH6XQUfipdoEYGqziH2Devh5PkC4',
      );
      final result = await polylinePoints.getRouteBetweenCoordinates(
        request: PolylineRequest(
          origin: PointLatLng(_myLat!, _myLng!),
          destination: PointLatLng(lat, lng),
          mode: TravelMode.driving,
        ),
      );

      if (result.points.isNotEmpty) {
        final coords = result.points
            .map((p) => LatLng(p.latitude, p.longitude))
            .toList();
        setState(() {
          _polylineCoords = coords;
          _routeLoading = false;
          _showMap = true;
        });
        HapticFeedback.lightImpact();
        _fadeCtrl.forward(from: 0);

        // Animate camera to fit both points
        Future.delayed(const Duration(milliseconds: 300), () {
          _fitBounds();
        });
      } else {
        setState(() {
          _routeLoading = false;
          _routeError = result.errorMessage ?? 'Route not found';
          _showMap = true;
        });
      }
    } catch (e) {
      setState(() {
        _routeLoading = false;
        _routeError = e.toString();
        _showMap = true;
      });
    }
  }

  void _fitBounds() {
    if (_mapController == null || _myLat == null || _destinationLat == null) {
      return;
    }
    final sw = LatLng(
      _myLat! < _destinationLat! ? _myLat! : _destinationLat!,
      _myLng! < _destinationLng! ? _myLng! : _destinationLng!,
    );
    final ne = LatLng(
      _myLat! > _destinationLat! ? _myLat! : _destinationLat!,
      _myLng! > _destinationLng! ? _myLng! : _destinationLng!,
    );
    _mapController?.animateCamera(
      CameraUpdate.newLatLngBounds(LatLngBounds(southwest: sw, northeast: ne),
          80),
    );
  }

  void _showSnack(String msg) {
    Get.snackbar('', msg,
        titleText: const SizedBox.shrink(),
        messageText: Text(msg,
            style: const TextStyle(
                color: Colors.white, fontFamily: 'Rajdhani')),
        backgroundColor: const Color(0xFF1A1F2E),
        snackPosition: SnackPosition.BOTTOM,
        margin: const EdgeInsets.all(16),
        borderRadius: 12);
  }

  String get _distanceLabel {
    if (_distanceKm == null) return '—';
    if (_distanceKm! < 1) return '${(_distanceKm! * 1000).toStringAsFixed(0)} m';
    return '${_distanceKm!.toStringAsFixed(1)} km';
  }

  // ── BUILD ─────────────────────────────────────────────────────────────
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: _bg,
      body: Column(
        children: [
          _buildHeader(),
          Expanded(
            child: _loading
                ? _buildLoadingState()
                : _showMap
                    ? _buildMapView()
                    : _buildStadiumPicker(),
          ),
        ],
      ),
    );
  }

  // ── Header ────────────────────────────────────────────────────────────
  Widget _buildHeader() {
    return Container(
      padding: EdgeInsets.fromLTRB(
        20,
        widget.embedded ? 10 : MediaQuery.of(context).padding.top + 16,
        20,
        14,
      ),
      decoration: BoxDecoration(
        color: _bg,
        border:
            Border(bottom: BorderSide(color: Colors.white.withOpacity(0.06))),
      ),
      child: Row(
        children: [
          if (!widget.embedded || _showMap) ...[
            GestureDetector(
              onTap: () {
                if (_showMap) {
                  setState(() {
                    _showMap = false;
                    _polylineCoords = [];
                    _selectedStadium = null;
                    _routeError = null;
                  });
                  _fadeCtrl.forward(from: 0);
                  _slideCtrl.forward(from: 0);
                } else {
                  Get.back();
                }
              },
              child: Container(
                width: 38,
                height: 38,
                decoration: BoxDecoration(
                  color: Colors.white.withOpacity(0.06),
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: Colors.white.withOpacity(0.09)),
                ),
                child: const Icon(Icons.arrow_back_ios_new_rounded,
                    color: Colors.white, size: 15),
              ),
            ),
            const SizedBox(width: 14),
          ],
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  _showMap ? 'NAVIGATION' : 'DIRECTIONS',
                  style: TextStyle(
                    color: _green.withOpacity(0.85),
                    fontSize: 10,
                    fontFamily: 'Rajdhani',
                    fontWeight: FontWeight.w800,
                    letterSpacing: 2.5,
                  ),
                ),
                Text(
                  _showMap
                      ? (_selectedStadium?['name'] ?? 'Route')
                      : 'Choose a Stadium',
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 18,
                    fontFamily: 'Rajdhani',
                    fontWeight: FontWeight.w800,
                    height: 1.1,
                  ),
                  overflow: TextOverflow.ellipsis,
                ),
              ],
            ),
          ),
          if (_showMap && _distanceKm != null) ...[
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
              decoration: BoxDecoration(
                color: _blue.withOpacity(0.12),
                borderRadius: BorderRadius.circular(10),
                border: Border.all(color: _blue.withOpacity(0.3)),
              ),
              child: Row(
                children: [
                  const Icon(Icons.near_me_rounded, color: _blue, size: 12),
                  const SizedBox(width: 5),
                  Text(
                    _distanceLabel,
                    style: const TextStyle(
                      color: _blue,
                      fontSize: 12,
                      fontFamily: 'Rajdhani',
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ],
              ),
            ),
          ] else if (!_showMap) ...[
            GestureDetector(
              onTap: _loadStadiums,
              child: Container(
                width: 36,
                height: 36,
                decoration: BoxDecoration(
                  color: Colors.white.withOpacity(0.05),
                  borderRadius: BorderRadius.circular(10),
                  border: Border.all(color: Colors.white.withOpacity(0.08)),
                ),
                child: const Icon(Icons.refresh_rounded,
                    color: Colors.white38, size: 17),
              ),
            ),
          ],
        ],
      ),
    );
  }

  // ── Loading state ─────────────────────────────────────────────────────
  Widget _buildLoadingState() {
    return const Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          CircularProgressIndicator(color: _green, strokeWidth: 2),
          SizedBox(height: 16),
          Text('Loading stadiums…',
              style: TextStyle(
                  color: Colors.white38, fontFamily: 'Rajdhani', fontSize: 14)),
        ],
      ),
    );
  }

  // ── Stadium picker ────────────────────────────────────────────────────
  Widget _buildStadiumPicker() {
    return FadeTransition(
      opacity: _fadeAnim,
      child: SlideTransition(
        position: _slideAnim,
        child: Column(
          children: [
            // Search bar
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 14, 20, 10),
              child: Container(
                height: 46,
                decoration: BoxDecoration(
                  color: _card,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: Colors.white.withOpacity(0.07)),
                ),
                child: TextField(
                  onChanged: (v) =>
                      setState(() => _searchQuery = v.toLowerCase()),
                  style: const TextStyle(
                      color: Colors.white, fontFamily: 'Rajdhani', fontSize: 14),
                  decoration: InputDecoration(
                    hintText: 'Search stadium or city…',
                    hintStyle: TextStyle(
                        color: Colors.white.withOpacity(0.25),
                        fontFamily: 'Rajdhani',
                        fontSize: 13),
                    prefixIcon: Icon(Icons.search_rounded,
                        color: Colors.white.withOpacity(0.3), size: 18),
                    border: InputBorder.none,
                    contentPadding: const EdgeInsets.symmetric(vertical: 14),
                  ),
                ),
              ),
            ),

            // Location status bar
            _buildLocationBar(),

            // Count label
            Padding(
              padding: const EdgeInsets.fromLTRB(20, 10, 20, 6),
              child: Row(
                children: [
                  Container(
                    width: 3,
                    height: 12,
                    decoration: BoxDecoration(
                        color: _green,
                        borderRadius: BorderRadius.circular(2)),
                  ),
                  const SizedBox(width: 7),
                  Text(
                    '${_filtered.length} stadiums available',
                    style: TextStyle(
                      color: Colors.white.withOpacity(0.4),
                      fontSize: 11,
                      fontFamily: 'Rajdhani',
                      fontWeight: FontWeight.w700,
                      letterSpacing: 1,
                    ),
                  ),
                ],
              ),
            ),

            // Stadium list
            Expanded(
              child: _filtered.isEmpty
                  ? _buildEmptyState()
                  : ListView.builder(
                      padding: const EdgeInsets.fromLTRB(20, 4, 20, 24),
                      itemCount: _filtered.length,
                      itemBuilder: (_, i) =>
                          _StadiumDirectionCard(
                            stadium: _filtered[i],
                            serverPath: storage.serverPath,
                            myLat: _myLat,
                            myLng: _myLng,
                            isLoading: _routeLoading &&
                                _selectedStadium?['id'] == _filtered[i]['id'],
                            onTap: () => _getRoute(_filtered[i]),
                          ),
                    ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildLocationBar() {
    final hasLoc = _myLat != null && _myLng != null;
    return Container(
      margin: const EdgeInsets.symmetric(horizontal: 20),
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
      decoration: BoxDecoration(
        color: hasLoc
            ? _green.withOpacity(0.07)
            : _red.withOpacity(0.07),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(
          color: hasLoc
              ? _green.withOpacity(0.2)
              : _red.withOpacity(0.2),
        ),
      ),
      child: Row(
        children: [
          Container(
            width: 8,
            height: 8,
            decoration: BoxDecoration(
              color: hasLoc ? _green : _red,
              shape: BoxShape.circle,
              boxShadow: [
                BoxShadow(
                  color: (hasLoc ? _green : _red).withOpacity(0.5),
                  blurRadius: 6,
                )
              ],
            ),
          ),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              hasLoc
                  ? 'Location active · ${_myLat!.toStringAsFixed(4)}°N, ${_myLng!.toStringAsFixed(4)}°E'
                  : 'Location unavailable — tap to enable',
              style: TextStyle(
                color: (hasLoc ? _green : _red).withOpacity(0.8),
                fontSize: 11,
                fontFamily: 'Rajdhani',
                fontWeight: FontWeight.w600,
              ),
            ),
          ),
          if (!hasLoc)
            GestureDetector(
              onTap: _getLocation,
              child: Container(
                padding:
                    const EdgeInsets.symmetric(horizontal: 9, vertical: 4),
                decoration: BoxDecoration(
                  color: _red.withOpacity(0.15),
                  borderRadius: BorderRadius.circular(7),
                ),
                child: const Text(
                  'Enable',
                  style: TextStyle(
                    color: _red,
                    fontSize: 10,
                    fontFamily: 'Rajdhani',
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildEmptyState() {
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(Icons.search_off_rounded,
              color: Colors.white.withOpacity(0.12), size: 48),
          const SizedBox(height: 14),
          Text('No stadiums found',
              style: TextStyle(
                  color: Colors.white.withOpacity(0.4),
                  fontFamily: 'Rajdhani',
                  fontSize: 15,
                  fontWeight: FontWeight.w600)),
        ],
      ),
    );
  }

  // ── Map view ──────────────────────────────────────────────────────────
  Widget _buildMapView() {
    if (_myLat == null || _myLng == null) {
      return const Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            CircularProgressIndicator(color: _green, strokeWidth: 2),
            SizedBox(height: 14),
            Text('Getting your location…',
                style: TextStyle(
                    color: Colors.white38,
                    fontFamily: 'Rajdhani',
                    fontSize: 13)),
          ],
        ),
      );
    }

    return Stack(
      children: [
        // Google Map
        GoogleMap(
          initialCameraPosition: CameraPosition(
            target: LatLng(_myLat!, _myLng!),
            zoom: 13,
          ),
          myLocationEnabled: true,
          myLocationButtonEnabled: false,
          zoomControlsEnabled: false,
          compassEnabled: false,
          mapType: MapType.normal,
          polylines: {
            if (_polylineCoords.isNotEmpty)
              Polyline(
                polylineId: const PolylineId('route'),
                points: _polylineCoords,
                width: 5,
                color: _green,
                startCap: Cap.roundCap,
                endCap: Cap.roundCap,
                jointType: JointType.round,
                patterns: [],
              ),
          },
          markers: {
            if (_myLat != null)
              Marker(
                markerId: const MarkerId('me'),
                position: LatLng(_myLat!, _myLng!),
                icon: BitmapDescriptor.defaultMarkerWithHue(
                    BitmapDescriptor.hueGreen),
                infoWindow: const InfoWindow(title: 'You are here'),
              ),
            if (_destinationLat != null)
              Marker(
                markerId: const MarkerId('stadium'),
                position: LatLng(_destinationLat!, _destinationLng!),
                icon: BitmapDescriptor.defaultMarkerWithHue(
                    BitmapDescriptor.hueAzure),
                infoWindow: InfoWindow(
                    title: _selectedStadium?['name'] ?? 'Stadium'),
              ),
          },
          onMapCreated: (ctrl) {
            _mapController = ctrl;
            ctrl.setMapStyle(_darkMapStyle);
            Future.delayed(
                const Duration(milliseconds: 500), _fitBounds);
          },
        ),

        // Route loading overlay
        if (_routeLoading)
          Positioned.fill(
            child: Container(
              color: Colors.black.withOpacity(0.45),
              child: const Center(
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    CircularProgressIndicator(
                        color: _green, strokeWidth: 2),
                    SizedBox(height: 14),
                    Text('Calculating route…',
                        style: TextStyle(
                            color: Colors.white70,
                            fontFamily: 'Rajdhani',
                            fontSize: 14)),
                  ],
                ),
              ),
            ),
          ),

        // Route error banner
        if (_routeError != null)
          Positioned(
            top: 14,
            left: 16,
            right: 16,
            child: Container(
              padding: const EdgeInsets.symmetric(
                  horizontal: 14, vertical: 11),
              decoration: BoxDecoration(
                color: _red.withOpacity(0.9),
                borderRadius: BorderRadius.circular(12),
                boxShadow: [
                  BoxShadow(
                      color: _red.withOpacity(0.3),
                      blurRadius: 12,
                      offset: const Offset(0, 4))
                ],
              ),
              child: Row(
                children: [
                  const Icon(Icons.warning_rounded,
                      color: Colors.white, size: 16),
                  const SizedBox(width: 8),
                  Expanded(
                    child: Text(
                      'Route unavailable — showing destination only',
                      style: const TextStyle(
                          color: Colors.white,
                          fontSize: 12,
                          fontFamily: 'Rajdhani',
                          fontWeight: FontWeight.w600),
                    ),
                  ),
                ],
              ),
            ),
          ),

        // Bottom info card
        if (_selectedStadium != null)
          Positioned(
            bottom: 0,
            left: 0,
            right: 0,
            child: _buildRouteInfoCard(),
          ),

        // Map controls
        Positioned(
          right: 16,
          bottom: _selectedStadium != null ? 200 : 24,
          child: Column(
            children: [
              _MapFab(
                icon: Icons.add_rounded,
                onTap: () => _mapController
                    ?.animateCamera(CameraUpdate.zoomIn()),
              ),
              const SizedBox(height: 8),
              _MapFab(
                icon: Icons.remove_rounded,
                onTap: () => _mapController
                    ?.animateCamera(CameraUpdate.zoomOut()),
              ),
              const SizedBox(height: 8),
              _MapFab(
                icon: Icons.my_location_rounded,
                color: _green,
                onTap: () {
                  if (_myLat != null) {
                    _mapController?.animateCamera(
                      CameraUpdate.newLatLngZoom(
                          LatLng(_myLat!, _myLng!), 15),
                    );
                  }
                },
              ),
              const SizedBox(height: 8),
              _MapFab(
                icon: Icons.fit_screen_rounded,
                onTap: _fitBounds,
              ),
            ],
          ),
        ),
      ],
    );
  }

  // ── Route info card ───────────────────────────────────────────────────
  Widget _buildRouteInfoCard() {
    final stadium = _selectedStadium!;
    final imgPath = (stadium['images'] as List?)?.isNotEmpty == true
        ? stadium['images'][0].toString()
        : null;
    final rating =
        double.tryParse(stadium['rating']?.toString() ?? '0') ?? 0;
    final price = stadium['price_per_hour'] ?? '—';

    return Container(
      margin: const EdgeInsets.all(16),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: _card,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: Colors.white.withOpacity(0.07)),
        boxShadow: [
          BoxShadow(
              color: Colors.black.withOpacity(0.5),
              blurRadius: 24,
              offset: const Offset(0, -6)),
        ],
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          // Handle
          Container(
            width: 36,
            height: 4,
            margin: const EdgeInsets.only(bottom: 14),
            decoration: BoxDecoration(
                color: Colors.white.withOpacity(0.12),
                borderRadius: BorderRadius.circular(4)),
          ),

          Row(
            children: [
              // Stadium thumbnail
              ClipRRect(
                borderRadius: BorderRadius.circular(12),
                child: imgPath != null
                    ? Image.network(
                        storage.serverPath + imgPath,
                        width: 58,
                        height: 58,
                        fit: BoxFit.cover,
                        errorBuilder: (_, __, ___) => _placeholder(),
                      )
                    : _placeholder(),
              ),
              const SizedBox(width: 12),

              // Info
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      (stadium['name'] ?? '').toString(),
                      style: const TextStyle(
                        color: Colors.white,
                        fontSize: 15,
                        fontFamily: 'Rajdhani',
                        fontWeight: FontWeight.w800,
                      ),
                      overflow: TextOverflow.ellipsis,
                    ),
                    const SizedBox(height: 3),
                    Row(
                      children: [
                        Icon(Icons.location_on_rounded,
                            color: Colors.white.withOpacity(0.35), size: 11),
                        const SizedBox(width: 3),
                        Text(
                          (stadium['location'] ?? '').toString(),
                          style: TextStyle(
                              color: Colors.white.withOpacity(0.4),
                              fontSize: 11,
                              fontFamily: 'Rajdhani'),
                        ),
                        const SizedBox(width: 8),
                        const Icon(Icons.star_rounded,
                            color: _yellow, size: 11),
                        Text(
                          ' ${rating.toStringAsFixed(1)}',
                          style: const TextStyle(
                              color: _yellow,
                              fontSize: 11,
                              fontFamily: 'Rajdhani',
                              fontWeight: FontWeight.w700),
                        ),
                      ],
                    ),
                  ],
                ),
              ),

              // Price
              Column(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  Text(
                    '\$$price',
                    style: const TextStyle(
                        color: _green,
                        fontSize: 16,
                        fontFamily: 'Rajdhani',
                        fontWeight: FontWeight.w800),
                  ),
                  Text('/hr',
                      style: TextStyle(
                          color: Colors.white.withOpacity(0.3),
                          fontSize: 10,
                          fontFamily: 'Rajdhani')),
                ],
              ),
            ],
          ),

          const SizedBox(height: 14),

          // Stats row
          Row(
            children: [
              _InfoPill(
                icon: Icons.near_me_rounded,
                label: _distanceLabel,
                color: _blue,
              ),
              const SizedBox(width: 8),
              _InfoPill(
                icon: Icons.route_rounded,
                label: _polylineCoords.isNotEmpty ? 'Route ready' : 'No route',
                color:
                    _polylineCoords.isNotEmpty ? _green : _red,
              ),
              const SizedBox(width: 8),
              _InfoPill(
                icon: Icons.directions_car_rounded,
                label: 'Driving',
                color: _yellow,
              ),
            ],
          ),

          const SizedBox(height: 12),

          // Book Now button
          GestureDetector(
            onTap: () =>
                Get.toNamed('/reservestadium', arguments: stadium),
            child: Container(
              width: double.infinity,
              height: 48,
              alignment: Alignment.center,
              decoration: BoxDecoration(
                gradient: const LinearGradient(
                  colors: [_green, Color(0xFF00BFA5)],
                ),
                borderRadius: BorderRadius.circular(13),
                boxShadow: [
                  BoxShadow(
                    color: _green.withOpacity(0.3),
                    blurRadius: 12,
                    offset: const Offset(0, 4),
                  ),
                ],
              ),
              child: const Text(
                'BOOK THIS STADIUM',
                style: TextStyle(
                  color: Color(0xFF0D1117),
                  fontSize: 13,
                  fontFamily: 'Rajdhani',
                  fontWeight: FontWeight.w800,
                  letterSpacing: 1.5,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  Widget _placeholder() {
    return Container(
      width: 58,
      height: 58,
      decoration: BoxDecoration(
          color: _surface, borderRadius: BorderRadius.circular(12)),
      child:
          const Icon(Icons.stadium_rounded, color: _green, size: 24),
    );
  }
}

// ═══════════════════════════════════════════════════════════════════════════
// STADIUM DIRECTION CARD
// ═══════════════════════════════════════════════════════════════════════════

class _StadiumDirectionCard extends StatefulWidget {
  final Map stadium;
  final String serverPath;
  final double? myLat;
  final double? myLng;
  final bool isLoading;
  final VoidCallback onTap;

  const _StadiumDirectionCard({
    required this.stadium,
    required this.serverPath,
    required this.onTap,
    required this.isLoading,
    this.myLat,
    this.myLng,
  });

  @override
  State<_StadiumDirectionCard> createState() =>
      _StadiumDirectionCardState();
}

class _StadiumDirectionCardState extends State<_StadiumDirectionCard>
    with SingleTickerProviderStateMixin {
  late AnimationController _pressCtrl;
  late Animation<double> _pressAnim;

  @override
  void initState() {
    super.initState();
    _pressCtrl = AnimationController(
        vsync: this, duration: const Duration(milliseconds: 100));
    _pressAnim = Tween<double>(begin: 1.0, end: 0.97)
        .animate(CurvedAnimation(parent: _pressCtrl, curve: Curves.easeOut));
  }

  @override
  void dispose() {
    _pressCtrl.dispose();
    super.dispose();
  }

  double? get _distKm {
    if (widget.myLat == null || widget.myLng == null) return null;
    final lat = double.tryParse(widget.stadium['latitude'].toString());
    final lng = double.tryParse(widget.stadium['longitude'].toString());
    if (lat == null || lng == null) return null;
    return Geolocator.distanceBetween(
            widget.myLat!, widget.myLng!, lat, lng) /
        1000;
  }

  String get _distLabel {
    final d = _distKm;
    if (d == null) return '—';
    if (d < 1) return '${(d * 1000).toStringAsFixed(0)} m';
    return '${d.toStringAsFixed(1)} km';
  }

  @override
  Widget build(BuildContext context) {
    final s = widget.stadium;
    final images = (s['images'] as List?) ?? [];
    final imgPath = images.isNotEmpty ? images[0].toString() : null;
    final rating = double.tryParse(s['rating']?.toString() ?? '0') ?? 0;
    final isActive = s['is_active'] == true;

    return GestureDetector(
      onTapDown: (_) => _pressCtrl.forward(),
      onTapUp: (_) {
        _pressCtrl.reverse();
        widget.onTap();
      },
      onTapCancel: () => _pressCtrl.reverse(),
      child: ScaleTransition(
        scale: _pressAnim,
        child: Container(
          margin: const EdgeInsets.only(bottom: 12),
          decoration: BoxDecoration(
            color: _card,
            borderRadius: BorderRadius.circular(18),
            border: Border.all(color: Colors.white.withOpacity(0.06)),
            boxShadow: [
              BoxShadow(
                  color: Colors.black.withOpacity(0.28),
                  blurRadius: 14,
                  offset: const Offset(0, 5)),
            ],
          ),
          child: Row(
            children: [
              // Image
              ClipRRect(
                borderRadius: const BorderRadius.horizontal(
                    left: Radius.circular(18)),
                child: Stack(
                  children: [
                    imgPath != null
                        ? Image.network(
                            widget.serverPath + imgPath,
                            width: 100,
                            height: 110,
                            fit: BoxFit.cover,
                            errorBuilder: (_, __, ___) =>
                                _ImagePlaceholder(),
                          )
                        : _ImagePlaceholder(),
                    // Status dot
                    Positioned(
                      top: 8,
                      left: 8,
                      child: Container(
                        width: 8,
                        height: 8,
                        decoration: BoxDecoration(
                          color: isActive ? _green : _red,
                          shape: BoxShape.circle,
                          boxShadow: [
                            BoxShadow(
                              color: (isActive ? _green : _red)
                                  .withOpacity(0.6),
                              blurRadius: 6,
                            )
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
              ),

              // Content
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.all(12),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      // Name
                      Text(
                        (s['name'] ?? '').toString(),
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 14,
                          fontFamily: 'Rajdhani',
                          fontWeight: FontWeight.w800,
                        ),
                        overflow: TextOverflow.ellipsis,
                      ),
                      const SizedBox(height: 4),

                      // Location + rating
                      Row(
                        children: [
                          Icon(Icons.location_on_rounded,
                              color: Colors.white.withOpacity(0.35),
                              size: 11),
                          const SizedBox(width: 2),
                          Expanded(
                            child: Text(
                              (s['location'] ?? '').toString(),
                              style: TextStyle(
                                  color: Colors.white.withOpacity(0.4),
                                  fontSize: 11,
                                  fontFamily: 'Rajdhani'),
                              overflow: TextOverflow.ellipsis,
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 6),

                      // Distance + rating row
                      Row(
                        children: [
                          Container(
                            padding: const EdgeInsets.symmetric(
                                horizontal: 7, vertical: 3),
                            decoration: BoxDecoration(
                              color: _blue.withOpacity(0.1),
                              borderRadius: BorderRadius.circular(6),
                              border: Border.all(
                                  color: _blue.withOpacity(0.2)),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                const Icon(Icons.near_me_rounded,
                                    color: _blue, size: 10),
                                const SizedBox(width: 3),
                                Text(_distLabel,
                                    style: const TextStyle(
                                        color: _blue,
                                        fontSize: 10,
                                        fontFamily: 'Rajdhani',
                                        fontWeight: FontWeight.w700)),
                              ],
                            ),
                          ),
                          const SizedBox(width: 6),
                          const Icon(Icons.star_rounded,
                              color: _yellow, size: 11),
                          Text(
                            ' ${rating.toStringAsFixed(1)}',
                            style: const TextStyle(
                                color: _yellow,
                                fontSize: 11,
                                fontFamily: 'Rajdhani',
                                fontWeight: FontWeight.w600),
                          ),
                        ],
                      ),

                      const SizedBox(height: 8),

                      // Get directions button
                      widget.isLoading
                          ? Row(
                              children: [
                                SizedBox(
                                  width: 14,
                                  height: 14,
                                  child: CircularProgressIndicator(
                                    color: _green,
                                    strokeWidth: 2,
                                  ),
                                ),
                                const SizedBox(width: 8),
                                const Text('Calculating…',
                                    style: TextStyle(
                                        color: _green,
                                        fontSize: 11,
                                        fontFamily: 'Rajdhani')),
                              ],
                            )
                          : Container(
                              padding: const EdgeInsets.symmetric(
                                  horizontal: 10, vertical: 6),
                              decoration: BoxDecoration(
                                color: _green.withOpacity(0.1),
                                borderRadius: BorderRadius.circular(8),
                                border: Border.all(
                                    color: _green.withOpacity(0.3)),
                              ),
                              child: Row(
                                mainAxisSize: MainAxisSize.min,
                                children: [
                                  const Icon(
                                      Icons.directions_rounded,
                                      color: _green,
                                      size: 12),
                                  const SizedBox(width: 5),
                                  const Text(
                                    'Get Directions',
                                    style: TextStyle(
                                      color: _green,
                                      fontSize: 11,
                                      fontFamily: 'Rajdhani',
                                      fontWeight: FontWeight.w700,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                    ],
                  ),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _ImagePlaceholder extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    return Container(
      width: 100,
      height: 110,
      color: _surface,
      child: const Icon(Icons.stadium_rounded, color: _green, size: 28),
    );
  }
}

// ── Small helper widgets ───────────────────────────────────────────────────

class _MapFab extends StatelessWidget {
  final IconData icon;
  final VoidCallback onTap;
  final Color? color;

  const _MapFab({required this.icon, required this.onTap, this.color});

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        width: 42,
        height: 42,
        decoration: BoxDecoration(
          color: _card,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: Colors.white.withOpacity(0.1)),
          boxShadow: [
            BoxShadow(
                color: Colors.black.withOpacity(0.4),
                blurRadius: 10,
                offset: const Offset(0, 3))
          ],
        ),
        child: Icon(icon,
            color: color ?? Colors.white.withOpacity(0.7), size: 18),
      ),
    );
  }
}

class _InfoPill extends StatelessWidget {
  final IconData icon;
  final String label;
  final Color color;

  const _InfoPill(
      {required this.icon, required this.label, required this.color});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 9, vertical: 5),
      decoration: BoxDecoration(
        color: color.withOpacity(0.1),
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: color.withOpacity(0.2)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, color: color, size: 11),
          const SizedBox(width: 4),
          Text(
            label,
            style: TextStyle(
                color: color,
                fontSize: 10,
                fontFamily: 'Rajdhani',
                fontWeight: FontWeight.w700),
          ),
        ],
      ),
    );
  }
}