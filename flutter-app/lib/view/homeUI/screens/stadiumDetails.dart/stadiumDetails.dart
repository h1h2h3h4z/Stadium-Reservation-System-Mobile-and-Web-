import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:get/get.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:stadiumreservationsystem/controllers/playerStadiumcontroller.dart';
import 'package:stadiumreservationsystem/controllers/StorageService.dart';

// ─────────────────────────────────────────────────────────────────────────────
// PALETTE  (mirrors the app design system)
// ─────────────────────────────────────────────────────────────────────────────
const _bg      = Color(0xFF0D1117);
const _card    = Color(0xFF141824);
const _surface = Color(0xFF1A1F2E);
const _green   = Color(0xFF00E676);
const _blue    = Color(0xFF60A5FA);
const _yellow  = Color(0xFFFBBF24);
const _purple  = Color(0xFFA78BFA);
const _red     = Color(0xFFEF4444);
const _teal    = Color(0xFF34D399);
const _orange  = Color(0xFFFB923C);

// ─────────────────────────────────────────────────────────────────────────────
class StadiumDetailsPage extends StatefulWidget {
  const StadiumDetailsPage({super.key});

  @override
  State<StadiumDetailsPage> createState() => _StadiumDetailsPageState();
}

class _StadiumDetailsPageState extends State<StadiumDetailsPage>
    with TickerProviderStateMixin {
  final playerController = Get.find<PlayerStadiumcontroller>();
  final storage          = Get.find<StorageService>();

  late final Map  _args;
  late final int  _stadiumId;
  Map?            _data;
  bool            _loading    = true;
  bool            _isFav      = false;
  int             _imgPage    = 0;
  String?         _selectedSlot;

  // animation
  late AnimationController _fadeCtrl;
  late Animation<double>   _fadeAnim;
  late AnimationController _favCtrl;
  late Animation<double>   _favScale;

  final _pageCtrl = PageController();

  @override
  void initState() {
    super.initState();
    _args      = Get.arguments as Map;
    _stadiumId = (_args['id'] as num).toInt();
    _isFav     = _args['is_favorite'] == true;

    _fadeCtrl = AnimationController(vsync: this, duration: const Duration(milliseconds: 500));
    _fadeAnim = CurvedAnimation(parent: _fadeCtrl, curve: Curves.easeOut);

    _favCtrl  = AnimationController(vsync: this, duration: const Duration(milliseconds: 300));
    _favScale = TweenSequence([
      TweenSequenceItem(tween: Tween(begin: 1.0, end: 1.35), weight: 50),
      TweenSequenceItem(tween: Tween(begin: 1.35, end: 1.0),  weight: 50),
    ]).animate(CurvedAnimation(parent: _favCtrl, curve: Curves.easeInOut));

    _fetchDetails();
  }

  @override
  void dispose() {
    _fadeCtrl.dispose();
    _favCtrl.dispose();
    _pageCtrl.dispose();
    super.dispose();
  }

  Future<void> _fetchDetails() async {
    setState(() => _loading = true);
    try {
      final res = await playerController.getDetailsStadium(_stadiumId);
      if (mounted) {
        setState(() {
          _data    = res is Map ? res['data'] as Map? ?? res : null;
          _loading = false;
        });
        _fadeCtrl.forward();
      }
    } catch (e) {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _toggleFav() async {
    HapticFeedback.lightImpact();
    _favCtrl.forward(from: 0);
    setState(() => _isFav = !_isFav);
    await playerController.toggleFavorite(_stadiumId);
  }

  void _openMaps(double lat, double lng, String name) async {
    final uri = Uri.parse('https://www.google.com/maps/search/?api=1&query=$lat,$lng');
    if (await canLaunchUrl(uri)) launchUrl(uri, mode: LaunchMode.externalApplication);
  }

  // ── helpers ───────────────────────────────────────────────────────────────
  Map get _stadium  => (_data?['stadium'] as Map?) ?? _args;
  Map get _stats    => (_data?['stats']   as Map?) ?? {};
  List get _bookings => (_data?['bookings'] as List?) ?? [];
  List get _images   => (_data?['images']   as List?) ?? [];
  List get _features => (_data?['features'] as List?) ?? [];
  List get _reviews  => (_data?['reviews']  as List?) ?? [];
  List get _slots    => (_data?['slots']    as List?) ?? [];
  Map? get _discount => _data?['discount']  as Map?;

  double get _rating =>
      double.tryParse(_stadium['rating']?.toString() ?? '0') ?? 0;

  // ═══════════════════════════════════════════════════════════════════════════
  @override
  Widget build(BuildContext context) {
    if (_loading) return _buildLoader();

    return Scaffold(
      backgroundColor: _bg,
      body: Stack(
        children: [
          FadeTransition(
            opacity: _fadeAnim,
            child: CustomScrollView(
              slivers: [
                _buildSliverAppBar(),
                SliverToBoxAdapter(child: _buildInfoCard()),
                if (_discount != null)
                  SliverToBoxAdapter(child: _buildDiscountBanner()),
                SliverToBoxAdapter(child: _buildStatsStrip()),
                SliverToBoxAdapter(child: _buildMapTile()),
                if (_features.isNotEmpty)
                  SliverToBoxAdapter(child: _buildFeatures()),
                SliverToBoxAdapter(child: _buildDescription()),
                SliverToBoxAdapter(child: _buildSlotPicker()),
                SliverToBoxAdapter(child: _buildAvailabilityGrid()),
                SliverToBoxAdapter(child: _buildReviews()),
                SliverToBoxAdapter(child: _buildRecentBookings()),
                const SliverToBoxAdapter(child: SizedBox(height: 110)),
              ],
            ),
          ),
          _buildBottomBar(),
        ],
      ),
    );
  }

  // ── Loader ────────────────────────────────────────────────────────────────
  Widget _buildLoader() => Scaffold(
    backgroundColor: _bg,
    body: Center(
      child: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const CircularProgressIndicator(color: _green, strokeWidth: 2),
          const SizedBox(height: 16),
          Text(
            'Loading stadium…',
            style: TextStyle(color: Colors.white.withOpacity(0.4), fontSize: 13),
          ),
        ],
      ),
    ),
  );

  // ── Sliver app bar with image gallery ─────────────────────────────────────
  Widget _buildSliverAppBar() {
    final coverImg = _images.isNotEmpty
        ? _images[0]['image_url']?.toString()
        : _stadium['image']?.toString();
    final hasImg = coverImg != null && coverImg.isNotEmpty;
    final allImgs = _images.isNotEmpty
        ? _images.map((e) => e['image_url']?.toString() ?? '').toList()
        : (hasImg ? [coverImg!] : <String>[]);

    return SliverAppBar(
      expandedHeight: 280,
      pinned: true,
      stretch: true,
      backgroundColor: _bg,
      elevation: 0,
      leading: GestureDetector(
        onTap: () => Navigator.pop(context),
        child: Container(
          margin: const EdgeInsets.all(10),
          decoration: BoxDecoration(
            color: Colors.black.withOpacity(0.45),
            borderRadius: BorderRadius.circular(10),
          ),
          child: const Icon(Icons.arrow_back_ios_new_rounded, color: Colors.white, size: 15),
        ),
      ),
      actions: [
        ScaleTransition(
          scale: _favScale,
          child: GestureDetector(
            onTap: _toggleFav,
            child: Container(
              margin: const EdgeInsets.all(10),
              width: 38, height: 38,
              decoration: BoxDecoration(
                color: Colors.black.withOpacity(0.45),
                borderRadius: BorderRadius.circular(10),
              ),
              child: Icon(
                _isFav ? Icons.favorite_rounded : Icons.favorite_border_rounded,
                color: _isFav ? _red : Colors.white,
                size: 18,
              ),
            ),
          ),
        ),
      ],
      flexibleSpace: FlexibleSpaceBar(
        stretchModes: const [StretchMode.zoomBackground],
        background: allImgs.isEmpty
            ? _PlaceholderHero(name: _stadium['name']?.toString() ?? '')
            : Stack(
                fit: StackFit.expand,
                children: [
                  PageView.builder(
                    controller: _pageCtrl,
                    itemCount: allImgs.length,
                    onPageChanged: (i) => setState(() => _imgPage = i),
                    itemBuilder: (_, i) => Image.network(
                      storage.serverPath + allImgs[i],
                      fit: BoxFit.cover,
                      errorBuilder: (_, __, ___) => _PlaceholderHero(
                        name: _stadium['name']?.toString() ?? '',
                      ),
                    ),
                  ),
                  // gradient overlay
                  Container(
                    decoration: const BoxDecoration(
                      gradient: LinearGradient(
                        begin: Alignment.topCenter,
                        end: Alignment.bottomCenter,
                        colors: [Colors.transparent, Color(0xCC0D1117)],
                        stops: [0.45, 1.0],
                      ),
                    ),
                  ),
                  // dot indicators
                  if (allImgs.length > 1)
                    Positioned(
                      bottom: 14, left: 0, right: 0,
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: List.generate(allImgs.length, (i) {
                          final active = i == _imgPage;
                          return AnimatedContainer(
                            duration: const Duration(milliseconds: 200),
                            margin: const EdgeInsets.symmetric(horizontal: 3),
                            width: active ? 18 : 6,
                            height: 6,
                            decoration: BoxDecoration(
                              color: active ? _green : Colors.white.withOpacity(0.3),
                              borderRadius: BorderRadius.circular(3),
                            ),
                          );
                        }),
                      ),
                    ),
                  // image counter
                  if (allImgs.length > 1)
                    Positioned(
                      top: 60, right: 16,
                      child: Container(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 4),
                        decoration: BoxDecoration(
                          color: Colors.black.withOpacity(0.5),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: Text(
                          '${_imgPage + 1}/${allImgs.length}',
                          style: const TextStyle(color: Colors.white, fontSize: 11, fontWeight: FontWeight.w700),
                        ),
                      ),
                    ),
                ],
              ),
      ),
    );
  }

  // ── Info card ─────────────────────────────────────────────────────────────
  Widget _buildInfoCard() {
    final lat  = double.tryParse(_stadium['latitude']?.toString()  ?? '0') ?? 0;
    final lng  = double.tryParse(_stadium['longitude']?.toString() ?? '0') ?? 0;
    final price = _stadium['price_per_hour']?.toString() ?? '—';
    final cap   = _stadium['capacity']?.toString() ?? '—';
    final active = _stadium['is_active'] == true || _stadium['is_active'] == 'true';

    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 18, 20, 0),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // name + status
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Text(
                  _stadium['name']?.toString() ?? 'Stadium',
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 24,
                    fontWeight: FontWeight.w900,
                    letterSpacing: -0.5,
                    height: 1.2,
                  ),
                ),
              ),
              const SizedBox(width: 10),
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
                decoration: BoxDecoration(
                  color: active ? _green.withOpacity(0.12) : _red.withOpacity(0.12),
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(
                    color: active ? _green.withOpacity(0.4) : _red.withOpacity(0.4),
                  ),
                ),
                child: Text(
                  active ? 'OPEN' : 'CLOSED',
                  style: TextStyle(
                    color: active ? _green : _red,
                    fontSize: 10, fontWeight: FontWeight.w900, letterSpacing: 1,
                  ),
                ),
              ),
            ],
          ),

          const SizedBox(height: 10),

          // location row — tappable
          GestureDetector(
            onTap: () => _openMaps(lat, lng, _stadium['name']?.toString() ?? ''),
            child: Row(
              children: [
                const Icon(Icons.location_on_rounded, color: _green, size: 15),
                const SizedBox(width: 4),
                Text(
                  _stadium['location']?.toString() ?? '—',
                  style: const TextStyle(color: _green, fontSize: 13, fontWeight: FontWeight.w600),
                ),
                const SizedBox(width: 4),
                Icon(Icons.open_in_new_rounded, color: _green.withOpacity(0.6), size: 11),
              ],
            ),
          ),

          const SizedBox(height: 12),

          // star rating
          Row(
            children: [
              ...List.generate(5, (i) {
                if (i < _rating.floor()) {
                  return const Icon(Icons.star_rounded, color: _yellow, size: 17);
                } else if (i < _rating) {
                  return const Icon(Icons.star_half_rounded, color: _yellow, size: 17);
                }
                return Icon(Icons.star_outline_rounded, color: Colors.white.withOpacity(0.2), size: 17);
              }),
              const SizedBox(width: 7),
              Text(
                _rating.toStringAsFixed(1),
                style: const TextStyle(color: _yellow, fontSize: 14, fontWeight: FontWeight.w800),
              ),
              const SizedBox(width: 4),
              Text(
                '(${_stats['total_reviews'] ?? _reviews.length} reviews)',
                style: TextStyle(color: Colors.white.withOpacity(0.35), fontSize: 12),
              ),
            ],
          ),

          const SizedBox(height: 14),

          // price + capacity pills
          Row(
            children: [
              _InfoPill(
                icon: Icons.attach_money_rounded,
                color: _teal,
                label: '\$$price / hr',
              ),
              const SizedBox(width: 8),
              _InfoPill(
                icon: Icons.people_rounded,
                color: _blue,
                label: '$cap capacity',
              ),
            ],
          ),
        ],
      ),
    );
  }

  // ── Discount banner ───────────────────────────────────────────────────────
  Widget _buildDiscountBanner() {
    final d       = _discount!;
    final pct     = d['discount_percentage']?.toString() ?? '0';
    final endDate = d['end_date']?.toString() ?? '';
    String validTill = '';
    if (endDate.isNotEmpty) {
      try {
        final dt = DateTime.parse(endDate);
        validTill = 'Valid until ${_fmtDate(dt)}';
      } catch (_) {}
    }

    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 18, 20, 0),
      child: Container(
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          gradient: LinearGradient(
            colors: [
              const Color(0xFF1A1200),
              _orange.withOpacity(0.12),
            ],
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
          ),
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: _orange.withOpacity(0.4)),
          boxShadow: [
            BoxShadow(color: _orange.withOpacity(0.1), blurRadius: 16),
          ],
        ),
        child: Row(
          children: [
            Container(
              width: 48, height: 48,
              decoration: BoxDecoration(
                color: _orange.withOpacity(0.15),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: _orange.withOpacity(0.4)),
              ),
              child: const Center(child: Text('🎟️', style: TextStyle(fontSize: 22))),
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    '$pct% OFF — Limited Offer',
                    style: const TextStyle(
                      color: _orange,
                      fontSize: 14, fontWeight: FontWeight.w900, letterSpacing: 0.2,
                    ),
                  ),
                  if (validTill.isNotEmpty) ...[
                    const SizedBox(height: 3),
                    Text(
                      validTill,
                      style: TextStyle(color: Colors.white.withOpacity(0.45), fontSize: 11),
                    ),
                  ],
                ],
              ),
            ),
            Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
              decoration: BoxDecoration(
                color: _orange.withOpacity(0.2),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Text(
                '-$pct%',
                style: const TextStyle(
                  color: _orange, fontSize: 16, fontWeight: FontWeight.w900,
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  // ── Stats strip ───────────────────────────────────────────────────────────
  Widget _buildStatsStrip() {
    final stats = [
      {'icon': Icons.calendar_month_rounded, 'color': _blue,   'value': '${_stats['total_bookings'] ?? 0}', 'label': 'Bookings'},
      {'icon': Icons.star_rounded,           'color': _yellow, 'value': '${_stats['average_rating_given'] ?? '—'}', 'label': 'Avg Rating'},
      {'icon': Icons.payments_rounded,       'color': _green,  'value': '\$${_stats['total_paid'] ?? 0}', 'label': 'Total Paid'},
      {'icon': Icons.rate_review_rounded,    'color': _purple, 'value': '${_stats['total_reviews'] ?? _reviews.length}', 'label': 'Reviews'},
    ];

    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 18, 20, 0),
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 16),
        decoration: BoxDecoration(
          color: _card,
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: Colors.white.withOpacity(0.06)),
        ),
        child: Row(
          children: stats.asMap().entries.map((e) {
            final s = e.value;
            final isLast = e.key == stats.length - 1;
            return Expanded(
              child: Row(
                children: [
                  Expanded(
                    child: Column(
                      children: [
                        Container(
                          width: 34, height: 34,
                          decoration: BoxDecoration(
                            color: (s['color'] as Color).withOpacity(0.12),
                            borderRadius: BorderRadius.circular(9),
                          ),
                          child: Icon(s['icon'] as IconData, color: s['color'] as Color, size: 16),
                        ),
                        const SizedBox(height: 6),
                        Text(s['value'] as String,
                          style: const TextStyle(color: Colors.white, fontSize: 14, fontWeight: FontWeight.w800)),
                        Text(s['label'] as String,
                          style: TextStyle(color: Colors.white.withOpacity(0.35), fontSize: 9)),
                      ],
                    ),
                  ),
                  if (!isLast)
                    Container(width: 1, height: 36, color: Colors.white.withOpacity(0.07)),
                ],
              ),
            );
          }).toList(),
        ),
      ),
    );
  }

  // ── Map tile ──────────────────────────────────────────────────────────────
  Widget _buildMapTile() {
    final lat  = double.tryParse(_stadium['latitude']?.toString()  ?? '0') ?? 0;
    final lng  = double.tryParse(_stadium['longitude']?.toString() ?? '0') ?? 0;
    final name = _stadium['name']?.toString() ?? 'Stadium';

    // Static map thumbnail via openstreetmap tile (no key needed)
    final zoom = 15;
    final mapUrl =
        'https://staticmap.openstreetmap.de/staticmap.php?center=$lat,$lng&zoom=$zoom&size=640x200&markers=$lat,$lng,red-pushpin';

    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 18, 20, 0),
      child: _SectionWrap(
        label: 'LOCATION',
        child: GestureDetector(
          onTap: () => _openMaps(lat, lng, name),
          child: Container(
            height: 130,
            decoration: BoxDecoration(
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: Colors.white.withOpacity(0.08)),
              color: _surface,
            ),
            clipBehavior: Clip.antiAlias,
            child: Stack(
              fit: StackFit.expand,
              children: [
                Image.network(
                  mapUrl,
                  fit: BoxFit.cover,
                  errorBuilder: (_, __, ___) => Container(
                    color: _surface,
                    child: Center(
                      child: Icon(Icons.map_rounded, color: Colors.white.withOpacity(0.15), size: 48),
                    ),
                  ),
                ),
                // pin overlay
                Center(
                  child: Column(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      Container(
                        padding: const EdgeInsets.all(6),
                        decoration: BoxDecoration(
                          color: _red,
                          shape: BoxShape.circle,
                          boxShadow: [BoxShadow(color: _red.withOpacity(0.5), blurRadius: 8)],
                        ),
                        child: const Icon(Icons.stadium_rounded, color: Colors.white, size: 14),
                      ),
                      Container(width: 2, height: 10, color: _red),
                    ],
                  ),
                ),
                // open in maps overlay
                Positioned(
                  bottom: 10, right: 10,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                    decoration: BoxDecoration(
                      color: Colors.black.withOpacity(0.6),
                      borderRadius: BorderRadius.circular(8),
                      border: Border.all(color: _green.withOpacity(0.35)),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(Icons.open_in_new_rounded, color: _green, size: 11),
                        const SizedBox(width: 5),
                        const Text('Open Maps',
                          style: TextStyle(color: _green, fontSize: 10, fontWeight: FontWeight.w700)),
                      ],
                    ),
                  ),
                ),
                // coordinates
                Positioned(
                  bottom: 10, left: 10,
                  child: Container(
                    padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 5),
                    decoration: BoxDecoration(
                      color: Colors.black.withOpacity(0.55),
                      borderRadius: BorderRadius.circular(7),
                    ),
                    child: Text(
                      '${lat.toStringAsFixed(4)}, ${lng.toStringAsFixed(4)}',
                      style: TextStyle(color: Colors.white.withOpacity(0.6), fontSize: 9),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  // ── Features ──────────────────────────────────────────────────────────────
  Widget _buildFeatures() {
    // Fallback feature list if server sends none
    final List<Map<String, dynamic>> featureList = _features.isEmpty
        ? _defaultFeatures()
        : _features.map((f) => f as Map<String, dynamic>).toList();

    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 18, 20, 0),
      child: _SectionWrap(
        label: 'AMENITIES',
        child: Wrap(
          spacing: 8, runSpacing: 8,
          children: featureList.map((f) {
            final name  = f['name']?.toString() ?? f['feature_name']?.toString() ?? '';
            final icon  = _featureIcon(name);
            final color = _featureColor(name);
            return Container(
              padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
              decoration: BoxDecoration(
                color: color.withOpacity(0.09),
                borderRadius: BorderRadius.circular(10),
                border: Border.all(color: color.withOpacity(0.25)),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(icon, color: color, size: 14),
                  const SizedBox(width: 6),
                  Text(name, style: TextStyle(color: color, fontSize: 12, fontWeight: FontWeight.w700)),
                ],
              ),
            );
          }).toList(),
        ),
      ),
    );
  }

  List<Map<String, dynamic>> _defaultFeatures() => [
    {'name': 'Parking'},
    {'name': 'Lighting'},
    {'name': 'Changing Rooms'},
    {'name': 'Artificial Turf'},
    {'name': 'Seating'},
    {'name': 'Restrooms'},
  ];

  IconData _featureIcon(String name) {
    final n = name.toLowerCase();
    if (n.contains('park'))    return Icons.local_parking_rounded;
    if (n.contains('light'))   return Icons.lightbulb_rounded;
    if (n.contains('chang') || n.contains('locker')) return Icons.door_sliding_rounded;
    if (n.contains('turf') || n.contains('grass'))   return Icons.grass_rounded;
    if (n.contains('seat'))    return Icons.event_seat_rounded;
    if (n.contains('rest') || n.contains('toilet'))  return Icons.wc_rounded;
    if (n.contains('water'))   return Icons.water_drop_rounded;
    if (n.contains('shower'))  return Icons.shower_rounded;
    if (n.contains('camera') || n.contains('secur')) return Icons.security_rounded;
    if (n.contains('wifi'))    return Icons.wifi_rounded;
    if (n.contains('canteen') || n.contains('food')) return Icons.fastfood_rounded;
    return Icons.check_circle_outline_rounded;
  }

  Color _featureColor(String name) {
    final n = name.toLowerCase();
    if (n.contains('park'))  return _blue;
    if (n.contains('light')) return _yellow;
    if (n.contains('turf') || n.contains('grass')) return _green;
    if (n.contains('seat'))  return _purple;
    if (n.contains('secur') || n.contains('camera')) return _red;
    if (n.contains('wifi'))  return _teal;
    return _orange;
  }

  // ── Description ───────────────────────────────────────────────────────────
  Widget _buildDescription() {
    final desc = _stadium['description']?.toString() ?? '';
    if (desc.isEmpty) return const SizedBox.shrink();
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 18, 20, 0),
      child: _SectionWrap(
        label: 'ABOUT',
        child: Container(
          padding: const EdgeInsets.all(16),
          decoration: BoxDecoration(
            color: _card,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: Colors.white.withOpacity(0.06)),
          ),
          child: Text(
            desc,
            style: TextStyle(
              color: Colors.white.withOpacity(0.7),
              fontSize: 13, height: 1.65,
            ),
          ),
        ),
      ),
    );
  }

  // ── Slot picker ───────────────────────────────────────────────────────────
  Widget _buildSlotPicker() {
    // Build slots from bookings as "booked" markers + generate hourly slots
    final bookedSlots = _bookings.map((b) {
      final start = b['start_time']?.toString().substring(0, 5) ?? '';
      final end   = b['end_time']?.toString().substring(0, 5) ?? '';
      return '$start–$end';
    }).toSet();

    // Generate hourly slots 06:00–22:00
    final allSlots = List.generate(16, (i) {
      final h    = i + 6;
      final start = '${h.toString().padLeft(2, '0')}:00';
      final end   = '${(h + 1).toString().padLeft(2, '0')}:00';
      return '$start–$end';
    });

    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 18, 20, 0),
      child: _SectionWrap(
        label: 'AVAILABLE SLOTS',
        child: SizedBox(
          height: 60,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            itemCount: allSlots.length,
            separatorBuilder: (_, __) => const SizedBox(width: 8),
            itemBuilder: (_, i) {
              final slot    = allSlots[i];
              final booked  = bookedSlots.contains(slot);
              final selected = _selectedSlot == slot;

              return GestureDetector(
                onTap: booked ? null : () {
                  HapticFeedback.selectionClick();
                  setState(() => _selectedSlot = selected ? null : slot);
                },
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 180),
                  padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
                  decoration: BoxDecoration(
                    color: booked
                        ? _surface.withOpacity(0.5)
                        : selected
                            ? _green.withOpacity(0.15)
                            : _card,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(
                      color: booked
                          ? Colors.white.withOpacity(0.04)
                          : selected
                              ? _green.withOpacity(0.6)
                              : Colors.white.withOpacity(0.08),
                      width: selected ? 1.5 : 1,
                    ),
                    boxShadow: selected
                        ? [BoxShadow(color: _green.withOpacity(0.2), blurRadius: 10)]
                        : [],
                  ),
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text(
                        slot,
                        style: TextStyle(
                          color: booked
                              ? Colors.white.withOpacity(0.2)
                              : selected ? _green : Colors.white.withOpacity(0.8),
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                          decoration: booked ? TextDecoration.lineThrough : null,
                          decorationColor: Colors.white.withOpacity(0.2),
                        ),
                      ),
                      const SizedBox(height: 3),
                      Text(
                        booked ? 'Booked' : selected ? 'Selected' : 'Free',
                        style: TextStyle(
                          color: booked
                              ? Colors.white.withOpacity(0.15)
                              : selected ? _green.withOpacity(0.8) : Colors.white.withOpacity(0.3),
                          fontSize: 9,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
                  ),
                ),
              );
            },
          ),
        ),
      ),
    );
  }

  // ── Availability grid ─────────────────────────────────────────────────────
  Widget _buildAvailabilityGrid() {
    final availability = (_data?['availability'] as List?) ?? [];

    final days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    // Build lookup from availability data
    final Map<String, Map> availMap = {};
    for (final a in availability) {
      final day = a['day_of_week']?.toString() ?? '';
      availMap[day.toLowerCase()] = a as Map;
    }

    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 18, 20, 0),
      child: _SectionWrap(
        label: 'WEEKLY SCHEDULE',
        child: Container(
          padding: const EdgeInsets.all(14),
          decoration: BoxDecoration(
            color: _card,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(color: Colors.white.withOpacity(0.06)),
          ),
          child: Row(
            children: days.asMap().entries.map((e) {
              final dayShort = e.value;
              final dayFull  = _fullDay(dayShort);
              final info     = availMap[dayFull.toLowerCase()];
              final isOpen   = info != null
                  ? (info['is_open'] == true || info['is_open'] == 1)
                  : true; // default open if no data
              final open  = info?['open_time']?.toString().substring(0, 5)  ?? '08:00';
              final close = info?['close_time']?.toString().substring(0, 5) ?? '22:00';
              final isToday = DateTime.now().weekday == (e.key + 1);

              return Expanded(
                child: Column(
                  children: [
                    AnimatedContainer(
                      duration: const Duration(milliseconds: 200),
                      width: 34, height: 34,
                      margin: const EdgeInsets.symmetric(horizontal: 2),
                      decoration: BoxDecoration(
                        color: isToday
                            ? _green.withOpacity(0.2)
                            : isOpen
                                ? Colors.white.withOpacity(0.06)
                                : Colors.transparent,
                        borderRadius: BorderRadius.circular(10),
                        border: Border.all(
                          color: isToday
                              ? _green.withOpacity(0.5)
                              : isOpen
                                  ? Colors.white.withOpacity(0.08)
                                  : Colors.white.withOpacity(0.04),
                        ),
                      ),
                      child: Center(
                        child: Text(
                          dayShort[0],
                          style: TextStyle(
                            color: isToday
                                ? _green
                                : isOpen
                                    ? Colors.white.withOpacity(0.8)
                                    : Colors.white.withOpacity(0.2),
                            fontSize: 12,
                            fontWeight: FontWeight.w800,
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(height: 5),
                    Text(
                      dayShort,
                      style: TextStyle(
                        color: isToday ? _green : Colors.white.withOpacity(isOpen ? 0.4 : 0.18),
                        fontSize: 8, fontWeight: FontWeight.w600,
                      ),
                    ),
                    const SizedBox(height: 4),
                    if (isOpen) ...[
                      Text(open,  style: TextStyle(color: _teal.withOpacity(0.85), fontSize: 7, fontWeight: FontWeight.w700)),
                      Text(close, style: TextStyle(color: Colors.white.withOpacity(0.3), fontSize: 7)),
                    ] else
                      Text('Closed', style: TextStyle(color: _red.withOpacity(0.5), fontSize: 7, fontWeight: FontWeight.w600)),
                  ],
                ),
              );
            }).toList(),
          ),
        ),
      ),
    );
  }

  String _fullDay(String short) {
    const m = {'Mon':'monday','Tue':'tuesday','Wed':'wednesday','Thu':'thursday','Fri':'friday','Sat':'saturday','Sun':'sunday'};
    return m[short] ?? short.toLowerCase();
  }

  // ── Reviews ───────────────────────────────────────────────────────────────
  Widget _buildReviews() {
    if (_reviews.isEmpty) return const SizedBox.shrink();

    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 18, 20, 0),
      child: _SectionWrap(
        label: 'REVIEWS',
        trailing: Text(
          '${_reviews.length} total',
          style: TextStyle(color: Colors.white.withOpacity(0.3), fontSize: 11),
        ),
        child: Column(
          children: _reviews.take(5).map((r) {
            final rMap   = r as Map;
            final rating = double.tryParse(rMap['rating']?.toString() ?? '0') ?? 0;
            final name   = rMap['reviewer_name']?.toString()
                ?? rMap['user']?['name']?.toString()
                ?? 'Anonymous';
            final comment = rMap['comment']?.toString() ?? rMap['review']?.toString() ?? '';
            final date    = _fmtDateStr(rMap['created_at']?.toString());
            final initial = name.isNotEmpty ? name[0].toUpperCase() : '?';

            return Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: Container(
                padding: const EdgeInsets.all(14),
                decoration: BoxDecoration(
                  color: _card,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: Colors.white.withOpacity(0.06)),
                ),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    CircleAvatar(
                      radius: 18,
                      backgroundColor: _purple.withOpacity(0.2),
                      child: Text(initial,
                        style: const TextStyle(color: _purple, fontSize: 13, fontWeight: FontWeight.w800)),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Text(name,
                                style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w700)),
                              const Spacer(),
                              Text(date,
                                style: TextStyle(color: Colors.white.withOpacity(0.3), fontSize: 10)),
                            ],
                          ),
                          const SizedBox(height: 4),
                          Row(
                            children: List.generate(5, (i) => Icon(
                              i < rating.round() ? Icons.star_rounded : Icons.star_outline_rounded,
                              color: i < rating.round() ? _yellow : Colors.white.withOpacity(0.15),
                              size: 12,
                            )),
                          ),
                          if (comment.isNotEmpty) ...[
                            const SizedBox(height: 6),
                            Text(comment,
                              style: TextStyle(
                                color: Colors.white.withOpacity(0.55),
                                fontSize: 12, height: 1.5,
                              )),
                          ],
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            );
          }).toList(),
        ),
      ),
    );
  }

  // ── Recent bookings ───────────────────────────────────────────────────────
  Widget _buildRecentBookings() {
    if (_bookings.isEmpty) return const SizedBox.shrink();

    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 18, 20, 0),
      child: _SectionWrap(
        label: 'RECENT BOOKINGS',
        child: Column(
          children: _bookings.take(4).map((b) {
            final bMap   = b as Map;
            final date   = _fmtDateStr(bMap['booking_date']?.toString());
            final start  = bMap['start_time']?.toString().substring(0, 5) ?? '';
            final end    = bMap['end_time']?.toString().substring(0, 5) ?? '';
            final status = bMap['status']?.toString() ?? '';
            final price  = bMap['total_price']?.toString() ?? '0';
            final sColor = _statusColor(status);

            return Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: Container(
                padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
                decoration: BoxDecoration(
                  color: _card,
                  borderRadius: BorderRadius.circular(13),
                  border: Border.all(color: Colors.white.withOpacity(0.06)),
                ),
                child: Row(
                  children: [
                    Container(
                      width: 36, height: 36,
                      decoration: BoxDecoration(
                        color: sColor.withOpacity(0.12),
                        borderRadius: BorderRadius.circular(10),
                      ),
                      child: Icon(Icons.calendar_today_rounded, color: sColor, size: 15),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('$date  ·  $start – $end',
                            style: const TextStyle(color: Colors.white, fontSize: 12, fontWeight: FontWeight.w700)),
                          const SizedBox(height: 2),
                          Text('Booking #${bMap['id']}',
                            style: TextStyle(color: Colors.white.withOpacity(0.3), fontSize: 10)),
                        ],
                      ),
                    ),
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.end,
                      children: [
                        Text('\$$price',
                          style: const TextStyle(color: _teal, fontSize: 13, fontWeight: FontWeight.w800)),
                        const SizedBox(height: 3),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                          decoration: BoxDecoration(
                            color: sColor.withOpacity(0.12),
                            borderRadius: BorderRadius.circular(5),
                          ),
                          child: Text(
                            status.toUpperCase(),
                            style: TextStyle(color: sColor, fontSize: 8, fontWeight: FontWeight.w800, letterSpacing: 0.5),
                          ),
                        ),
                      ],
                    ),
                  ],
                ),
              ),
            );
          }).toList(),
        ),
      ),
    );
  }

  Color _statusColor(String s) {
    switch (s.toLowerCase()) {
      case 'verified':  return _green;
      case 'pending':   return _yellow;
      case 'cancelled': return _red;
      case 'completed': return _blue;
      default:          return _teal;
    }
  }

  // ── Sticky bottom bar ─────────────────────────────────────────────────────
  Widget _buildBottomBar() {
    final price = _stadium['price_per_hour']?.toString() ?? '—';

    return Positioned(
      bottom: 0, left: 0, right: 0,
      child: Container(
        padding: EdgeInsets.fromLTRB(20, 14, 20, MediaQuery.of(context).padding.bottom + 14),
        decoration: BoxDecoration(
          color: _bg,
          border: Border(top: BorderSide(color: Colors.white.withOpacity(0.07))),
          boxShadow: [
            BoxShadow(color: Colors.black.withOpacity(0.4), blurRadius: 20, offset: const Offset(0, -6)),
          ],
        ),
        child: Row(
          children: [
            // price
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text('From', style: TextStyle(color: Colors.white.withOpacity(0.35), fontSize: 10)),
                Row(
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Text('\$$price',
                      style: const TextStyle(color: _green, fontSize: 22, fontWeight: FontWeight.w900)),
                    Padding(
                      padding: const EdgeInsets.only(bottom: 3, left: 3),
                      child: Text('/hr', style: TextStyle(color: _green.withOpacity(0.6), fontSize: 12)),
                    ),
                  ],
                ),
              ],
            ),
            const SizedBox(width: 16),
            // Book now button
            Expanded(
              child: GestureDetector(
                onTap: () {
                  HapticFeedback.mediumImpact();
                  Get.toNamed('/reservestadium', arguments: _args);
                },
                child: Container(
                  height: 52,
                  decoration: BoxDecoration(
                    gradient: const LinearGradient(
                      colors: [_green, Color(0xFF00C853)],
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                    ),
                    borderRadius: BorderRadius.circular(15),
                    boxShadow: [
                      BoxShadow(color: _green.withOpacity(0.35), blurRadius: 18, offset: const Offset(0, 6)),
                    ],
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: const [
                      Icon(Icons.flash_on_rounded, color: Colors.white, size: 18),
                      SizedBox(width: 6),
                      Text(
                        'Book Now',
                        style: TextStyle(
                          color: Colors.white,
                          fontSize: 16, fontWeight: FontWeight.w900, letterSpacing: 0.2,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }

  // ── Utilities ─────────────────────────────────────────────────────────────
  String _fmtDate(DateTime d) {
    const m = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    return '${m[d.month - 1]} ${d.day}, ${d.year}';
  }

  String _fmtDateStr(String? raw) {
    if (raw == null || raw.isEmpty) return '—';
    try { return _fmtDate(DateTime.parse(raw).toLocal()); } catch (_) { return raw.substring(0, 10); }
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// SHARED WIDGETS
// ═════════════════════════════════════════════════════════════════════════════

class _PlaceholderHero extends StatelessWidget {
  final String name;
  const _PlaceholderHero({required this.name});

  @override
  Widget build(BuildContext context) {
    return Container(
      color: const Color(0xFF0F1520),
      child: Stack(
        fit: StackFit.expand,
        children: [
          CustomPaint(painter: _GridPainter()),
          Center(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Icon(Icons.stadium_rounded, color: _green.withOpacity(0.3), size: 64),
                const SizedBox(height: 12),
                Text(
                  name,
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    color: Colors.white.withOpacity(0.6),
                    fontSize: 18, fontWeight: FontWeight.w800,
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

class _SectionWrap extends StatelessWidget {
  final String label;
  final Widget child;
  final Widget? trailing;
  const _SectionWrap({required this.label, required this.child, this.trailing});

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            Container(
              width: 3, height: 12,
              decoration: BoxDecoration(color: _green, borderRadius: BorderRadius.circular(2)),
            ),
            const SizedBox(width: 7),
            Text(
              label,
              style: TextStyle(
                color: Colors.white.withOpacity(0.4),
                fontSize: 10, fontWeight: FontWeight.w700, letterSpacing: 2,
              ),
            ),
            if (trailing != null) ...[const Spacer(), trailing!],
          ],
        ),
        const SizedBox(height: 12),
        child,
      ],
    );
  }
}

class _InfoPill extends StatelessWidget {
  final IconData icon;
  final Color color;
  final String label;
  const _InfoPill({required this.icon, required this.color, required this.label});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 7),
      decoration: BoxDecoration(
        color: color.withOpacity(0.1),
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: color.withOpacity(0.25)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, color: color, size: 14),
          const SizedBox(width: 5),
          Text(label, style: TextStyle(color: color, fontSize: 12, fontWeight: FontWeight.w700)),
        ],
      ),
    );
  }
}

class _GridPainter extends CustomPainter {
  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint()
      ..color = const Color(0xFF1A1F2E).withOpacity(0.4)
      ..strokeWidth = 1;
    for (double y = 0; y < size.height; y += 44)
      canvas.drawLine(Offset(0, y), Offset(size.width, y), paint);
    for (double x = 0; x < size.width; x += 44)
      canvas.drawLine(Offset(x, 0), Offset(x, size.height), paint);
  }

  @override
  bool shouldRepaint(covariant CustomPainter _) => false;
}