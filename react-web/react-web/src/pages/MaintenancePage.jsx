import { useDispatch, useSelector } from "react-redux";
import { logout as logoutAction } from "../features/auth/authSlice";
import { useNavigate } from "react-router-dom";
import { useLogoutApiMutation } from "../features/auth/authApi";
import localStorageServices from "../services/localStorageServices";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { AlertTriangle, LogOut, ShieldAlert, Wrench } from "lucide-react";
import { motion } from "framer-motion";

export const MaintenancePage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [logoutApi, { isLoading }] = useLogoutApiMutation();
  
  const handleLogout = async () => {
    try {
      await logoutApi().unwrap();
    } catch (error) {
      console.log("Logout failed:", error);
    } finally {
      dispatch(logoutAction());
      localStorageServices.removeToken();
      navigate("/login", { replace: true });
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 flex items-center justify-center px-4 relative overflow-hidden">
      {/* Background Effects */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-20 left-20 w-72 h-72 bg-orange-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-20 w-96 h-96 bg-red-500/10 rounded-full blur-3xl" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7 }}
        className="relative z-10 w-full max-w-2xl"
      >
        <Card className="backdrop-blur-xl bg-white/10 border border-white/20 shadow-2xl rounded-3xl overflow-hidden">
          <CardHeader className="text-center pb-6 pt-10">
            <motion.div
              initial={{ scale: 0.8 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2 }}
              className="mx-auto mb-6"
            >
              <div className="w-24 h-24 rounded-full bg-orange-500/20 flex items-center justify-center border border-orange-400/30 shadow-lg">
                <ShieldAlert className="w-12 h-12 text-orange-400" />
              </div>
            </motion.div>

            <CardTitle className="text-4xl font-bold text-white flex items-center justify-center gap-3">
              <Wrench className="w-8 h-8 text-orange-400" />
              System Maintenance
            </CardTitle>

            <CardDescription className="text-slate-300 text-lg mt-4 max-w-xl mx-auto leading-relaxed">
              The admin system is temporarily unavailable due to scheduled maintenance,
              security upgrades, or account permission restrictions.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-8 px-8 pb-10">
            {/* Alert Box */}
            <div className="bg-orange-500/10 border border-orange-400/20 rounded-2xl p-5 flex gap-4 items-start">
              <AlertTriangle className="text-orange-400 mt-1" />
              <div>
                <h3 className="text-white font-semibold text-lg mb-1">
                  Access Restricted
                </h3>
                <p className="text-slate-300 text-sm leading-relaxed">
                  Your current role does not have access to this dashboard area.
                  Please contact the administrator if you believe this is an error.
                </p>
              </div>
            </div>

            {/* Feature Status */}
            <div className="grid md:grid-cols-3 gap-4">
              {[
                "Security Check",
                "Server Updates",
                "Role Validation",
              ].map((item, index) => (
                <motion.div
                  key={item}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 + index * 0.1 }}
                  className="bg-white/5 border border-white/10 rounded-2xl p-4 text-center"
                >
                  <p className="text-slate-200 font-medium">{item}</p>
                  <p className="text-orange-400 text-sm mt-2">In Progress</p>
                </motion.div>
              ))}
            </div>

            {/* Logout Button */}
            <Button
              onClick={handleLogout}
              disabled={isLoading}
              className="w-full py-6 text-lg rounded-2xl bg-gradient-to-r from-red-500 to-orange-500 hover:scale-[1.02] transition-all duration-300 shadow-lg"
            >
              <LogOut className="mr-2 h-5 w-5" />
              {isLoading ? "Logging out..." : "Secure Logout"}
            </Button>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
};

export default MaintenancePage;
