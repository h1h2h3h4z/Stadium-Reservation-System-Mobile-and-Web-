import 'package:flutter/material.dart';
import 'package:geolocator/geolocator.dart';
import 'package:get/get.dart';
import 'package:google_maps_flutter/google_maps_flutter.dart';
import 'package:stadiumreservationsystem/controllers/StorageService.dart';
import 'package:stadiumreservationsystem/controllers/playerStadiumcontroller.dart';
import 'package:stadiumreservationsystem/controllers/reserveStadiumController.dart';
import 'widgets/stadium_card.dart';
import 'widgets/filter_sheet.dart';

class StadiumExplorePage extends StatefulWidget {
  /// Set [embedded] to true when used as a tab inside a parent dashboard.
  final bool embedded;
  const StadiumExplorePage({super.key, this.embedded = false});

  @override
  State<StadiumExplorePage> createState() => _StadiumExplorePageState();
}

class _StadiumExplorePageState extends State<StadiumExplorePage>
    with TickerProviderStateMixin {
  // ── Controllers ───────────────────────────────────────────────────────
  final reserveController = Get.find<reserveStadiumcontroller>();
  final playerController = Get.find<PlayerStadiumcontroller>();
  final storage = Get.find<StorageService>();

  // ── State ─────────────────────────────────────────────────────────────
  double _maxPrice = 50;
  double _valuePrice = 50;
  double _valueDistance = 50;
  double _minRating = 0;
  bool _isMap = false;
  bool _isLoading = true;
  bool? locationPermission;
  Position? position;
  GoogleMapController? _mapController;
  List<Map<String, dynamic>> _features = [];
  List<Map<String, dynamic>> _selectedFeatures = [];
  List _stadiums = [];
  String _searchQuery = '';
  final TextEditingController _searchCtrl = TextEditingController();

  // ── Animations ────────────────────────────────────────────────────────
  late AnimationController _fadeCtrl;
  late Animation<double> _fadeAnim;

  // ── Dark map style ────────────────────────────────────────────────────
  static const String _darkMapStyle = '''[
    {"elementType":"geometry","stylers":[{"color":"#0d1117"}]},
    {"elementType":"labels.text.fill","stylers":[{"color":"#666e82"}]},
    {"elementType":"labels.text.stroke","stylers":[{"color":"#0d1117"}]},
    {"featureType":"road","elementType":"geometry","stylers":[{"color":"#1a1f2e"}]},
    {"featureType":"water","elementType":"geometry","stylers":[{"color":"#0a0f1a"}]}
  ]''';

  @override
  void initState() {
    super.initState();
    _fadeCtrl = AnimationController(
        vsync: this, duration: const Duration(milliseconds: 500));
    _fadeAnim =
        CurvedAnimation(parent: _fadeCtrl, curve: Curves.easeOut);
    _initLoad();
  }

  @override
  void dispose() {
    _fadeCtrl.dispose();
    _searchCtrl.dispose();
    _mapController?.dispose();
    super.dispose();
  }

  Future<void> _initLoad() async {
    setState(() => _isLoading = true);
    final feats = await reserveController.getAllfeature();
    final stads = await playerController.showStadiums();

    // compute max price from data
    double maxP = 20;
    for (final s in stads) {
      final p =
          double.tryParse(s['price_per_hour']?.toString() ?? '') ?? 0;
      if (p > maxP) maxP = p;
    }

    await _getLocation();

    setState(() {
      _features = List<Map<String, dynamic>>.from(feats);
      _stadiums = stads;
      _maxPrice = maxP + 10;
      _valuePrice = _maxPrice;
      _isLoading = false;
    });
    _fadeCtrl.forward();
  }

  Future<void> _getLocation() async {
    try {
      bool svc = await Geolocator.isLocationServiceEnabled();
      if (!svc) {
        setState(() => locationPermission = false);
        return;
      }
      LocationPermission p = await Geolocator.checkPermission();
      if (p == LocationPermission.denied) {
        p = await Geolocator.requestPermission();
      }
      if (p == LocationPermission.deniedForever) {
        setState(() => locationPermission = false);
        return;
      }
      final pos = await Geolocator.getCurrentPosition();
      setState(() {
        locationPermission = true;
        position = pos;
      });
    } catch (_) {
      setState(() => locationPermission = false);
    }
  }

  // ── Filtered list ─────────────────────────────────────────────────────
  List get _filtered {
    return _stadiums.where((s) {
      // Search
      if (_searchQuery.isNotEmpty) {
        final name = (s['name'] ?? '').toString().toLowerCase();
        final loc = (s['location'] ?? '').toString().toLowerCase();
        if (!name.contains(_searchQuery.toLowerCase()) &&
            !loc.contains(_searchQuery.toLowerCase())) {
          return false;
        }
      }

      // Price
      final price =
          double.tryParse(s['price_per_hour']?.toString() ?? '') ?? 0;
      if (price > _valuePrice) return false;

      // Rating
      if (_minRating > 0) {
        final rating = double.tryParse(s['rating']?.toString() ?? '') ?? 0;
        if (rating < _minRating) return false;
      }

      // Distance — inclusive: show if <= selected distance
      if (position != null && _valueDistance < 50) {
        final lat = double.tryParse(s['latitude']?.toString() ?? '') ?? 0;
        final lng = double.tryParse(s['longitude']?.toString() ?? '') ?? 0;
        final km = Geolocator.distanceBetween(
                position!.latitude, position!.longitude, lat, lng) /
            1000;
        if (km > _valueDistance) return false;
      }

      // Features — stadium must have ALL selected features
      if (_selectedFeatures.isNotEmpty) {
        final stadiumFeats = (s['features'] as List?) ?? [];
        final hasAll = _selectedFeatures.every(
            (sel) => stadiumFeats.any((f) => f['id'] == sel['id']));
        if (!hasAll) return false;
      }

      return true;
    }).toList();
  }

  double? _distanceFor(Map s) {
    if (position == null) return null;
    final lat = double.tryParse(s['latitude']?.toString() ?? '') ?? 0;
    final lng = double.tryParse(s['longitude']?.toString() ?? '') ?? 0;
    return Geolocator.distanceBetween(
            position!.latitude, position!.longitude, lat, lng) /
        1000;
  }

  int get _activeFilters {
    int c = 0;
    if (_valuePrice < _maxPrice) c++;
    if (_valueDistance < 50) c++;
    if (_minRating > 0) c++;
    if (_selectedFeatures.isNotEmpty) c++;
    return c;
  }

  // ── Map markers ───────────────────────────────────────────────────────
  Set<Marker> get _markers {
    return _filtered.map((s) {
      final lat = double.tryParse(s['latitude']?.toString() ?? '') ?? 0;
      final lng = double.tryParse(s['longitude']?.toString() ?? '') ?? 0;
      return Marker(
        markerId: MarkerId(s['id'].toString()),
        position: LatLng(lat, lng),
        infoWindow: InfoWindow(
          title: s['name'],
          snippet: '\$${s['price_per_hour']}/hr · ★ ${s['rating']}',
          onTap: () => Get.toNamed('/reservestadium', arguments: s),
        ),
      );
    }).toSet();
  }

  // ── BUILD ─────────────────────────────────────────────────────────────
  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFF0D1117),
      body: Column(
        children: [
          // ── Header area ──────────────────────────────────────────────
          Container(
            color: const Color(0xFF0D1117),
            padding: EdgeInsets.fromLTRB(
              20,
              widget.embedded
                  ? 10
                  : MediaQuery.of(context).padding.top + 14,
              20,
              14,
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // Title row — hidden when embedded (dashboard shows it)
                if (!widget.embedded) ...[
                  Row(
                    children: [
                      Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'EXPLORE',
                            style: TextStyle(
                              color: Color(0xFF00E676),
                              fontSize: 11,
                              fontFamily: 'Rajdhani',
                              fontWeight: FontWeight.w800,
                              letterSpacing: 3,
                            ),
                          ),
                          Text(
                            'Find Your Stadium',
                            style: TextStyle(
                              color: Colors.white.withOpacity(0.9),
                              fontSize: 22,
                              fontFamily: 'Rajdhani',
                              fontWeight: FontWeight.w800,
                              height: 1.1,
                            ),
                          ),
                        ],
                      ),
                      const Spacer(),
                      if (!_isLoading)
                        Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 12, vertical: 6),
                          decoration: BoxDecoration(
                            color: const Color(0xFF1A1F2E),
                            borderRadius: BorderRadius.circular(10),
                            border: Border.all(
                                color: Colors.white.withOpacity(0.08)),
                          ),
                          child: Text(
                            '${_filtered.length} stadiums',
                            style: TextStyle(
                              color: Colors.white.withOpacity(0.6),
                              fontSize: 12,
                              fontFamily: 'Rajdhani',
                            ),
                          ),
                        ),
                    ],
                  ),
                  const SizedBox(height: 14),
                ] else ...[
                  // When embedded: just show result count inline above search
                  if (!_isLoading)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 10),
                      child: Row(
                        children: [
                          Text(
                            '${_filtered.length} stadiums found',
                            style: TextStyle(
                              color: Colors.white.withOpacity(0.4),
                              fontSize: 11,
                              fontFamily: 'Rajdhani',
                            ),
                          ),
                        ],
                      ),
                    ),
                ],

                // Search + filter row
                Row(
                  children: [
                    Expanded(
                      child: Container(
                        height: 46,
                        decoration: BoxDecoration(
                          color: const Color(0xFF141824),
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(
                              color: Colors.white.withOpacity(0.07)),
                        ),
                        child: TextField(
                          controller: _searchCtrl,
                          onChanged: (v) =>
                              setState(() => _searchQuery = v),
                          style: const TextStyle(
                            color: Colors.white,
                            fontFamily: 'Rajdhani',
                            fontSize: 14,
                          ),
                          decoration: InputDecoration(
                            hintText: 'Search by name or location…',
                            hintStyle: TextStyle(
                              color: Colors.white.withOpacity(0.25),
                              fontFamily: 'Rajdhani',
                              fontSize: 13,
                            ),
                            prefixIcon: Icon(Icons.search_rounded,
                                color: Colors.white.withOpacity(0.35),
                                size: 18),
                            suffixIcon: _searchQuery.isNotEmpty
                                ? GestureDetector(
                                    onTap: () {
                                      _searchCtrl.clear();
                                      setState(() => _searchQuery = '');
                                    },
                                    child: Icon(Icons.close_rounded,
                                        color:
                                            Colors.white.withOpacity(0.4),
                                        size: 16),
                                  )
                                : null,
                            border: InputBorder.none,
                            contentPadding:
                                const EdgeInsets.symmetric(vertical: 14),
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(width: 10),

                    // Filter button
                    GestureDetector(
                      onTap: () => showFilterSheet(
                        context,
                        price: _valuePrice,
                        distance: _valueDistance,
                        maxPrice: _maxPrice,
                        features: _features,
                        selectedFeatures: _selectedFeatures,
                        minRating: _minRating,
                        onApply: (p, d, r, f) => setState(() {
                          _valuePrice = p;
                          _valueDistance = d;
                          _minRating = r;
                          _selectedFeatures = f;
                        }),
                      ),
                      child: AnimatedContainer(
                        duration: const Duration(milliseconds: 200),
                        width: 46,
                        height: 46,
                        decoration: BoxDecoration(
                          color: _activeFilters > 0
                              ? const Color(0xFF00E676).withOpacity(0.15)
                              : const Color(0xFF141824),
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(
                            color: _activeFilters > 0
                                ? const Color(0xFF00E676).withOpacity(0.4)
                                : Colors.white.withOpacity(0.07),
                          ),
                        ),
                        child: Stack(
                          alignment: Alignment.center,
                          children: [
                            Icon(Icons.tune_rounded,
                                color: _activeFilters > 0
                                    ? const Color(0xFF00E676)
                                    : Colors.white.withOpacity(0.5),
                                size: 20),
                            if (_activeFilters > 0)
                              Positioned(
                                top: 7,
                                right: 7,
                                child: Container(
                                  width: 14,
                                  height: 14,
                                  decoration: const BoxDecoration(
                                    color: Color(0xFF00E676),
                                    shape: BoxShape.circle,
                                  ),
                                  child: Center(
                                    child: Text(
                                      '$_activeFilters',
                                      style: const TextStyle(
                                        color: Color(0xFF0D1117),
                                        fontSize: 8,
                                        fontWeight: FontWeight.w800,
                                      ),
                                    ),
                                  ),
                                ),
                              ),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),

                const SizedBox(height: 12),

                // Active filter chips row
                if (_activeFilters > 0)
                  SingleChildScrollView(
                    scrollDirection: Axis.horizontal,
                    child: Row(
                      children: [
                        if (_valuePrice < _maxPrice)
                          _ActiveFilterChip(
                            label:
                                'Max \$${_valuePrice.toStringAsFixed(0)}/hr',
                            onRemove: () => setState(
                                () => _valuePrice = _maxPrice),
                          ),
                        if (_valueDistance < 50)
                          _ActiveFilterChip(
                            label:
                                '${_valueDistance.toStringAsFixed(0)} km',
                            icon: Icons.near_me_rounded,
                            color: const Color(0xFF60A5FA),
                            onRemove: () =>
                                setState(() => _valueDistance = 50),
                          ),
                        if (_minRating > 0)
                          _ActiveFilterChip(
                            label:
                                '${_minRating.toStringAsFixed(0)}+ ★',
                            icon: Icons.star_rounded,
                            color: const Color(0xFFFBBF24),
                            onRemove: () =>
                                setState(() => _minRating = 0),
                          ),
                        ..._selectedFeatures.map((f) => _ActiveFilterChip(
                              label: f['name'].toString(),
                              color: const Color(0xFFA78BFA),
                              onRemove: () => setState(() =>
                                  _selectedFeatures.removeWhere(
                                      (s) => s['id'] == f['id'])),
                            )),
                        const SizedBox(width: 4),
                        GestureDetector(
                          onTap: () => setState(() {
                            _valuePrice = _maxPrice;
                            _valueDistance = 50;
                            _minRating = 0;
                            _selectedFeatures = [];
                          }),
                          child: Text(
                            'Clear all',
                            style: TextStyle(
                              color: Colors.white.withOpacity(0.35),
                              fontSize: 11,
                              fontFamily: 'Rajdhani',
                              decoration: TextDecoration.underline,
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),

                if (_activeFilters > 0) const SizedBox(height: 10),

                // List / Map toggle
                Container(
                  height: 40,
                  padding: const EdgeInsets.all(3),
                  decoration: BoxDecoration(
                    color: const Color(0xFF141824),
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(
                        color: Colors.white.withOpacity(0.06)),
                  ),
                  child: Row(
                    children: [
                      _ViewToggle(
                        label: 'List',
                        icon: Icons.view_list_rounded,
                        active: !_isMap,
                        onTap: () => setState(() => _isMap = false),
                      ),
                      _ViewToggle(
                        label: 'Map',
                        icon: Icons.map_rounded,
                        active: _isMap,
                        onTap: () => setState(() => _isMap = true),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),

          // ── Body ─────────────────────────────────────────────────────
          Expanded(
            child: _isLoading
                ? const Center(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        CircularProgressIndicator(
                            color: Color(0xFF00E676)),
                        SizedBox(height: 16),
                        Text('Loading stadiums…',
                            style: TextStyle(
                                color: Colors.white38,
                                fontFamily: 'Rajdhani')),
                      ],
                    ),
                  )
                : FadeTransition(
                    opacity: _fadeAnim,
                    child: _isMap ? _buildMapView() : _buildListView(),
                  ),
          ),
        ],
      ),
    );
  }

  // ── List View ─────────────────────────────────────────────────────────
  Widget _buildListView() {
    final list = _filtered;

    if (list.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.search_off_rounded,
                color: Colors.white.withOpacity(0.15), size: 52),
            const SizedBox(height: 14),
            Text(
              'No stadiums found',
              style: TextStyle(
                color: Colors.white.withOpacity(0.4),
                fontSize: 16,
                fontFamily: 'Rajdhani',
                fontWeight: FontWeight.w600,
              ),
            ),
            const SizedBox(height: 6),
            Text(
              'Try adjusting your filters',
              style: TextStyle(
                color: Colors.white.withOpacity(0.2),
                fontSize: 13,
                fontFamily: 'Rajdhani',
              ),
            ),
          ],
        ),
      );
    }

    return ListView.builder(
      padding: const EdgeInsets.fromLTRB(20, 8, 20, 24),
      itemCount: list.length,
      itemBuilder: (ctx, i) {
        final s = list[i];
        return StadiumCard(
          stadium: s,
          serverPath: storage.serverPath,
          distanceKm: _distanceFor(s),
          onTap: () =>
              Get.toNamed('/reservestadium', arguments: s),
          onBook: () =>
              Get.toNamed('/reservestadium', arguments: s),
        );
      },
    );
  }

  // ── Map View ──────────────────────────────────────────────────────────
  Widget _buildMapView() {
    if (position == null) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const CircularProgressIndicator(color: Color(0xFF00E676)),
            const SizedBox(height: 16),
            Text(
              locationPermission == false
                  ? 'Location permission denied'
                  : 'Getting your location…',
              style: TextStyle(
                  color: Colors.white.withOpacity(0.4),
                  fontFamily: 'Rajdhani'),
            ),
            if (locationPermission == false)
              Padding(
                padding: const EdgeInsets.only(top: 16),
                child: GestureDetector(
                  onTap: _getLocation,
                  child: Container(
                    padding: const EdgeInsets.symmetric(
                        horizontal: 18, vertical: 10),
                    decoration: BoxDecoration(
                      color: const Color(0xFF00E676).withOpacity(0.12),
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(
                          color: const Color(0xFF00E676)
                              .withOpacity(0.3)),
                    ),
                    child: const Text(
                      'Enable Location',
                      style: TextStyle(
                        color: Color(0xFF00E676),
                        fontFamily: 'Rajdhani',
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ),
                ),
              ),
          ],
        ),
      );
    }

    return Stack(
      children: [
        GoogleMap(
          initialCameraPosition: CameraPosition(
            target: LatLng(position!.latitude, position!.longitude),
            zoom: 12,
          ),
          myLocationEnabled: true,
          myLocationButtonEnabled: false,
          zoomControlsEnabled: false,
          markers: _markers,
          onMapCreated: (ctrl) {
            _mapController = ctrl;
            ctrl.setMapStyle(_darkMapStyle);
          },
        ),

        // My location button
        Positioned(
          bottom: 20,
          right: 16,
          child: GestureDetector(
            onTap: () async {
              final pos = await Geolocator.getCurrentPosition();
              _mapController?.animateCamera(
                CameraUpdate.newLatLngZoom(
                    LatLng(pos.latitude, pos.longitude), 14),
              );
            },
            child: Container(
              width: 44,
              height: 44,
              decoration: BoxDecoration(
                color: const Color(0xFF141824),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(
                    color: Colors.white.withOpacity(0.1)),
                boxShadow: [
                  BoxShadow(
                      color: Colors.black.withOpacity(0.4),
                      blurRadius: 12,
                      offset: const Offset(0, 4))
                ],
              ),
              child: const Icon(Icons.my_location_rounded,
                  color: Color(0xFF00E676), size: 20),
            ),
          ),
        ),

        // Result count on map
        Positioned(
          top: 12,
          left: 16,
          child: Container(
            padding:
                const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
            decoration: BoxDecoration(
              color: const Color(0xFF0F1420).withOpacity(0.9),
              borderRadius: BorderRadius.circular(10),
              border: Border.all(color: Colors.white.withOpacity(0.08)),
            ),
            child: Text(
              '${_filtered.length} stadiums on map',
              style: const TextStyle(
                color: Colors.white70,
                fontSize: 12,
                fontFamily: 'Rajdhani',
              ),
            ),
          ),
        ),
      ],
    );
  }
}

// ── Shared small widgets ──────────────────────────────────────────────────

class _ViewToggle extends StatelessWidget {
  final String label;
  final IconData icon;
  final bool active;
  final VoidCallback onTap;

  const _ViewToggle(
      {required this.label,
      required this.icon,
      required this.active,
      required this.onTap});

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: GestureDetector(
        onTap: onTap,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 200),
          decoration: BoxDecoration(
            color: active ? const Color(0xFF00E676) : Colors.transparent,
            borderRadius: BorderRadius.circular(9),
          ),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(
                icon,
                color: active
                    ? const Color(0xFF0D1117)
                    : Colors.white.withOpacity(0.35),
                size: 14,
              ),
              const SizedBox(width: 5),
              Text(
                label,
                style: TextStyle(
                  color: active
                      ? const Color(0xFF0D1117)
                      : Colors.white.withOpacity(0.35),
                  fontSize: 12,
                  fontFamily: 'Rajdhani',
                  fontWeight: FontWeight.w700,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _ActiveFilterChip extends StatelessWidget {
  final String label;
  final IconData? icon;
  final Color color;
  final VoidCallback onRemove;

  const _ActiveFilterChip({
    required this.label,
    required this.onRemove,
    this.icon,
    this.color = const Color(0xFF00E676),
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      margin: const EdgeInsets.only(right: 7),
      padding: const EdgeInsets.fromLTRB(8, 4, 5, 4),
      decoration: BoxDecoration(
        color: color.withOpacity(0.1),
        borderRadius: BorderRadius.circular(8),
        border: Border.all(color: color.withOpacity(0.3)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          if (icon != null) ...[
            Icon(icon, color: color, size: 10),
            const SizedBox(width: 4),
          ],
          Text(
            label,
            style: TextStyle(
              color: color,
              fontSize: 11,
              fontFamily: 'Rajdhani',
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(width: 5),
          GestureDetector(
            onTap: onRemove,
            child: Icon(Icons.close_rounded, color: color, size: 12),
          ),
        ],
      ),
    );
  }
}