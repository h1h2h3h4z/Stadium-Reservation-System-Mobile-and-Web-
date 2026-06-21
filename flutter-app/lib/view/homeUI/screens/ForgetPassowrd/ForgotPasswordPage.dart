import 'package:flutter/material.dart';
import 'package:get/get.dart';
import 'package:stadiumreservationsystem/controllers/playerStadiumcontroller.dart';

const Color _card = Color(0xFF0A1420);
const Color _surface = Color(0xFF0F1A26);
const Color _green = Color(0xFF39FF14);
const Color _cyan = Color(0xFF00E5FF);

class ForgotPasswordPage extends StatefulWidget {
  const ForgotPasswordPage({super.key});

  @override
  State<ForgotPasswordPage> createState() => _ForgotPasswordPageState();
}

class _ForgotPasswordPageState extends State<ForgotPasswordPage> {
  final _emailController = TextEditingController();
  final _formKey = GlobalKey<FormState>();
  final _otpController = TextEditingController();
  bool _loading = false;
  bool iHaveOldProcess = false;
  bool otpVerified = false;
  final _newPasswordController = TextEditingController();
  final _confirmPasswordController = TextEditingController();
  bool otpSent = false;
  final playerController = Get.find<PlayerStadiumcontroller>();
  @override
  void initState() {
    super.initState();
    checkIfIHaveOldProcess();
  }

  Future<void> checkIfIHaveOldProcess() async {
    try {
      final hasOTP = await playerController.checkIfIHaveOTP();
      setState(() {
        iHaveOldProcess = hasOTP;
      });
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            e.toString(),
          ),
        ),
      );
    }
  }

  Future<void> _sendOtp() async {
    if (!_formKey.currentState!.validate()) return;

    setState(() {
      _loading = true;
    });

    try {
      final email = _emailController.text.trim();

      bool IsSent = await playerController.sendOtp(email);

      if (!mounted) return;
      if (IsSent) {
        setState(() {
          otpSent = true;
        });

        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text("OTP sent successfully"),
          ),
        );
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text("Failed to send OTP. Try again later."),
          ),
        );
      }
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(e.toString()),
        ),
      );
    }

    if (mounted) {
      setState(() {
        _loading = false;
      });
    }
  }

  @override
  void dispose() {
    _emailController.dispose();
    _otpController.dispose();
    _newPasswordController.dispose();
    _confirmPasswordController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFF071018),
      body: Container(
        decoration: const BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [
              Color(0xFF071018),
              Color(0xFF0A1420),
              Color(0xFF0F1A26),
            ],
          ),
        ),
        child: SafeArea(
          child: SingleChildScrollView(
            padding: const EdgeInsets.all(20),
            child: Form(
              key: _formKey,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  GestureDetector(
                    onTap: () {
                      Navigator.pop(context);
                    },
                    child: Container(
                      width: 44,
                      height: 44,
                      decoration: BoxDecoration(
                        color: _surface,
                        borderRadius: BorderRadius.circular(12),
                        border: Border.all(
                          color: Colors.white.withOpacity(.06),
                        ),
                      ),
                      child: const Icon(
                        Icons.arrow_back_ios_new_rounded,
                        color: Colors.white,
                        size: 18,
                      ),
                    ),
                  ),
                  const SizedBox(height: 60),
                  Center(
                    child: Container(
                      width: 100,
                      height: 100,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: _green.withOpacity(.10),
                        border: Border.all(
                          color: _green.withOpacity(.35),
                        ),
                      ),
                      child: const Icon(
                        Icons.lock_reset_rounded,
                        color: _green,
                        size: 45,
                      ),
                    ),
                  ),
                  const SizedBox(height: 30),
                  const Center(
                    child: Text(
                      "Forgot Password",
                      style: TextStyle(
                        color: Colors.white,
                        fontSize: 30,
                        fontWeight: FontWeight.w800,
                      ),
                    ),
                  ),
                  const SizedBox(height: 12),
                  Center(
                    child: Text(
                      "Enter your email address and we'll send a verification code.",
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        color: Colors.white.withOpacity(.45),
                        fontSize: 14,
                      ),
                    ),
                  ),
                  const SizedBox(height: 40),
                  if (!otpSent && !iHaveOldProcess) ...[
                    Text(
                      "Email Address",
                      style: TextStyle(
                        color: Colors.white.withOpacity(.70),
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    const SizedBox(height: 10),
                    Container(
                      decoration: BoxDecoration(
                        color: _surface,
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(
                          color: Colors.white.withOpacity(.06),
                        ),
                      ),
                      child: TextFormField(
                        controller: _emailController,
                        keyboardType: TextInputType.emailAddress,
                        style: const TextStyle(
                          color: Colors.white,
                        ),
                        validator: (value) {
                          if (value == null || value.isEmpty) {
                            return "Email is required";
                          }
                          return null;
                        },
                        decoration: InputDecoration(
                          border: InputBorder.none,
                          prefixIcon: const Icon(
                            Icons.email_outlined,
                            color: _cyan,
                          ),
                          hintText: "example@gmail.com",
                          hintStyle: TextStyle(
                            color: Colors.white.withOpacity(.25),
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(height: 35),
                    SizedBox(
                      width: double.infinity,
                      height: 58,
                      child: ElevatedButton(
                        onPressed: _loading ? null : _sendOtp,
                        style: ElevatedButton.styleFrom(
                          backgroundColor: _green,
                        ),
                        child: const Text(
                          "Send OTP",
                          style: TextStyle(
                            color: Colors.black,
                            fontWeight: FontWeight.w900,
                          ),
                        ),
                      ),
                    ),
                  ] else if (!otpVerified) ...[
                    Container(
                      padding: const EdgeInsets.all(16),
                      decoration: BoxDecoration(
                        color: _green.withOpacity(.08),
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(
                          color: _green.withOpacity(.2),
                        ),
                      ),
                      child: Row(
                        children: [
                          const Icon(
                            Icons.info_outline_rounded,
                            color: _green,
                          ),
                          const SizedBox(width: 12),
                          Expanded(
                            child: Text(
                              "A password reset request already exists. Enter your OTP code.",
                              style: TextStyle(
                                color: Colors.white.withOpacity(.85),
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(height: 25),
                    Text(
                      "Verification Code",
                      style: TextStyle(
                        color: Colors.white.withOpacity(.70),
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    const SizedBox(height: 10),
                    Container(
                      decoration: BoxDecoration(
                        color: _surface,
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(
                          color: Colors.white.withOpacity(.06),
                        ),
                      ),
                      child: TextFormField(
                        controller: _otpController,
                        keyboardType: TextInputType.number,
                        maxLength: 6,
                        style: const TextStyle(
                          color: Colors.white,
                        ),
                        decoration: InputDecoration(
                          counterText: "",
                          border: InputBorder.none,
                          prefixIcon: const Icon(
                            Icons.security_rounded,
                            color: _green,
                          ),
                          hintText: "Enter OTP",
                          hintStyle: TextStyle(
                            color: Colors.white.withOpacity(.25),
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(height: 25),
                    SizedBox(
                      width: double.infinity,
                      height: 58,
                      child: ElevatedButton(
                        onPressed: () async {
                          final otp = _otpController.text.trim();

                          if (otp.length != 6) {
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(
                                content: Text("Enter valid OTP"),
                              ),
                            );

                            return;
                          }
                          bool isVerified =
                              await playerController.verifyOtp(otp);
                          if (!isVerified) {
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(
                                content: Text("Invalid OTP. Try again."),
                              ),
                            );
                            return;
                          }
                          setState(() {
                            otpVerified = true;
                          });
                          // VERIFY OTP API HERE
                        },
                        style: ElevatedButton.styleFrom(
                          backgroundColor: _green,
                        ),
                        child: const Text(
                          "Verify OTP",
                          style: TextStyle(
                            color: Colors.black,
                            fontWeight: FontWeight.w900,
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(height: 15),
                    SizedBox(
                      width: double.infinity,
                      height: 58,
                      child: OutlinedButton(
                        onPressed: _loading ? null : _sendOtp,
                        style: OutlinedButton.styleFrom(
                          side: BorderSide(
                            color: _cyan.withOpacity(.5),
                          ),
                        ),
                        child: const Text(
                          "Send New OTP",
                          style: TextStyle(
                            color: _cyan,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                    ),
                  ] else ...[
                    Text(
                      "Create New Password",
                      style: TextStyle(
                        color: Colors.white.withOpacity(.70),
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                    const SizedBox(height: 10),
                    Container(
                      decoration: BoxDecoration(
                        color: _surface,
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(
                          color: Colors.white.withOpacity(.06),
                        ),
                      ),
                      child: TextFormField(
                        controller: _newPasswordController,
                        obscureText: true,
                        style: const TextStyle(color: Colors.white),
                        decoration: InputDecoration(
                          border: InputBorder.none,
                          prefixIcon: const Icon(Icons.lock, color: _cyan),
                          hintText: "New Password",
                          hintStyle: TextStyle(
                            color: Colors.white.withOpacity(.25),
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(height: 20),
                    Container(
                      decoration: BoxDecoration(
                        color: _surface,
                        borderRadius: BorderRadius.circular(16),
                        border: Border.all(
                          color: Colors.white.withOpacity(.06),
                        ),
                      ),
                      child: TextFormField(
                        controller: _confirmPasswordController,
                        obscureText: true,
                        style: const TextStyle(color: Colors.white),
                        decoration: InputDecoration(
                          border: InputBorder.none,
                          prefixIcon:
                              const Icon(Icons.lock_outline, color: _green),
                          hintText: "Confirm Password",
                          hintStyle: TextStyle(
                            color: Colors.white.withOpacity(.25),
                          ),
                        ),
                      ),
                    ),
                    const SizedBox(height: 25),
                    SizedBox(
                      width: double.infinity,
                      height: 58,
                      child: ElevatedButton(
                        style: ElevatedButton.styleFrom(
                          backgroundColor: _green,
                        ),
                        onPressed: () async {
                          final pass = _newPasswordController.text.trim();
                          final confirm =
                              _confirmPasswordController.text.trim();

                          if (pass.length < 6) {
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(
                                  content: Text("Password too short")),
                            );
                            return;
                          }

                          if (pass != confirm) {
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(
                                  content: Text("Passwords do not match")),
                            );
                            return;
                          }

                          bool ok = await playerController.resetPassword(pass);

                          if (ok) {
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(
                                  content:
                                      Text("Password updated successfully")),
                            );

                            Navigator.pop(context);
                            playerController.changePage(0);
                          } else {
                            ScaffoldMessenger.of(context).showSnackBar(
                              const SnackBar(
                                  content: Text("Failed to update password")),
                            );
                          }
                        },
                        child: const Text(
                          "Update Password",
                          style: TextStyle(
                            color: Colors.black,
                            fontWeight: FontWeight.w900,
                          ),
                        ),
                      ),
                    ),
                  ],
                  const SizedBox(height: 20),
                  Center(
                    child: Text(
                      "The verification code will expire after 10 minutes.",
                      textAlign: TextAlign.center,
                      style: TextStyle(
                        color: Colors.white.withOpacity(.30),
                        fontSize: 12,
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
}
