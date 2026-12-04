import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { Download, CheckCircle2, XCircle, Eye, Loader2, Image as ImageIcon } from "lucide-react";
import { getAllApplications, markAsUsed, type ApplicationRecord } from "@/lib/idStorage";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";

export const Route = createFileRoute("/admin-portal")({
  component: AdminPortal,
});

function AdminPortal() {
  const [applications, setApplications] = useState<ApplicationRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewingImage, setViewingImage] = useState<{ url: string; title: string } | null>(null);
  const [filter, setFilter] = useState<"all" | "used" | "unused">("all");

  useEffect(() => {
    loadApplications();
  }, []);

  const loadApplications = async () => {
    try {
      setLoading(true);
      const data = await getAllApplications();
      setApplications(data);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to load applications");
    } finally {
      setLoading(false);
    }
  };

  const handleMarkUsed = async (id: string, currentStatus: boolean) => {
    try {
      await markAsUsed(id, !currentStatus);
      setApplications((prev) =>
        prev.map((app) =>
          app.id === id ? { ...app, is_used: !currentStatus } : app
        )
      );
      toast.success(!currentStatus ? "Marked as used" : "Marked as unused");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update status");
    }
  };

  const downloadImage = async (url: string, filename: string) => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = filename;
      link.click();
      URL.revokeObjectURL(link.href);
      toast.success("Download started");
    } catch {
      toast.error("Failed to download image");
    }
  };

  const filteredApps = applications.filter((app) => {
    if (filter === "used") return app.is_used;
    if (filter === "unused") return !app.is_used;
    return true;
  });

  const stats = {
    total: applications.length,
    used: applications.filter((a) => a.is_used).length,
    unused: applications.filter((a) => !a.is_used).length,
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-white/90 backdrop-blur-xl border-b border-gray-200 shadow-sm">
        <div className="container max-w-7xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                Admin Portal
              </h1>
              <p className="text-sm text-gray-500 mt-1">Manage applicant ID documents</p>
            </div>
            <button
              onClick={() => window.location.href = "/"}
              className="px-4 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium transition-all"
            >
              Back to Home
            </button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 mt-6">
            {[
              { label: "Total", value: stats.total, color: "bg-blue-500", icon: "📊" },
              { label: "Used", value: stats.used, color: "bg-green-500", icon: "✅" },
              { label: "Unused", value: stats.unused, color: "bg-amber-500", icon: "⏳" },
            ].map((stat) => (
              <div key={stat.label} className="bg-white rounded-2xl p-4 shadow-sm border border-gray-200">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-500">{stat.label}</p>
                    <p className="text-2xl font-bold text-gray-900 mt-1">{stat.value}</p>
                  </div>
                  <div className={`${stat.color} h-12 w-12 rounded-xl flex items-center justify-center text-2xl`}>
                    {stat.icon}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Filters */}
          <div className="flex gap-2 mt-6">
            {[
              { key: "all", label: "All" },
              { key: "unused", label: "Unused" },
              { key: "used", label: "Used" },
            ].map((f) => (
              <button
                key={f.key}
                onClick={() => setFilter(f.key as typeof filter)}
                className={`px-6 py-2.5 rounded-xl font-medium transition-all ${
                  filter === f.key
                    ? "bg-indigo-600 text-white shadow-lg shadow-indigo-200"
                    : "bg-white text-gray-600 hover:bg-gray-50 border border-gray-200"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="container max-w-7xl mx-auto px-4 py-8">
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
          </div>
        ) : filteredApps.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-6xl mb-4">📭</div>
            <p className="text-xl font-semibold text-gray-700">No applications found</p>
            <p className="text-sm text-gray-500 mt-2">
              {filter !== "all" ? `Try changing the filter` : `Applications will appear here`}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {filteredApps.map((app) => (
              <motion.div
                key={app.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200 hover:shadow-md transition-all"
              >
                <div className="flex items-start justify-between gap-4">
                  {/* Info */}
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-3">
                      <h3 className="text-xl font-bold text-gray-900">{app.full_name}</h3>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          app.is_used
                            ? "bg-green-100 text-green-700"
                            : "bg-amber-100 text-amber-700"
                        }`}
                      >
                        {app.is_used ? "Used" : "Unused"}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                      <div>
                        <p className="text-gray-500">ID Number</p>
                        <p className="font-semibold text-gray-900">{app.id_number}</p>
                      </div>
                      <div>
                        <p className="text-gray-500">Phone</p>
                        <p className="font-semibold text-gray-900">{app.phone}</p>
                      </div>
                      <div>
                        <p className="text-gray-500">Position</p>
                        <p className="font-semibold text-gray-900">{app.position}</p>
                      </div>
                      <div>
                        <p className="text-gray-500">Supermarket</p>
                        <p className="font-semibold text-gray-900">{app.supermarket}</p>
                      </div>
                    </div>

                    {app.email && (
                      <div className="mt-2 text-sm">
                        <span className="text-gray-500">Email: </span>
                        <span className="font-medium text-gray-900">{app.email}</span>
                      </div>
                    )}

                    <div className="mt-2 text-xs text-gray-400">
                      Applied: {new Date(app.created_at).toLocaleString()}
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex flex-col gap-2">
                    <button
                      onClick={() => setViewingImage({ url: app.id_front_url, title: `${app.full_name} - Front ID` })}
                      className="flex items-center gap-2 px-4 py-2 bg-blue-100 text-blue-700 rounded-xl hover:bg-blue-200 transition-all text-sm font-medium"
                    >
                      <Eye className="h-4 w-4" /> Front
                    </button>
                    <button
                      onClick={() => setViewingImage({ url: app.id_back_url, title: `${app.full_name} - Back ID` })}
                      className="flex items-center gap-2 px-4 py-2 bg-blue-100 text-blue-700 rounded-xl hover:bg-blue-200 transition-all text-sm font-medium"
                    >
                      <Eye className="h-4 w-4" /> Back
                    </button>
                    <button
                      onClick={() => downloadImage(app.id_front_url, `${app.id_number}_front.jpg`)}
                      className="flex items-center gap-2 px-4 py-2 bg-indigo-100 text-indigo-700 rounded-xl hover:bg-indigo-200 transition-all text-sm font-medium"
                    >
                      <Download className="h-4 w-4" /> ↓ Front
                    </button>
                    <button
                      onClick={() => downloadImage(app.id_back_url, `${app.id_number}_back.jpg`)}
                      className="flex items-center gap-2 px-4 py-2 bg-indigo-100 text-indigo-700 rounded-xl hover:bg-indigo-200 transition-all text-sm font-medium"
                    >
                      <Download className="h-4 w-4" /> ↓ Back
                    </button>
                    <button
                      onClick={() => handleMarkUsed(app.id, app.is_used)}
                      className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all text-sm font-medium ${
                        app.is_used
                          ? "bg-amber-100 text-amber-700 hover:bg-amber-200"
                          : "bg-green-100 text-green-700 hover:bg-green-200"
                      }`}
                    >
                      {app.is_used ? (
                        <>
                          <XCircle className="h-4 w-4" /> Mark Unused
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-4 w-4" /> Mark Used
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        )}
      </div>

      {/* Image Viewer Modal */}
      <AnimatePresence>
        {viewingImage && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setViewingImage(null)}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl p-6 max-w-4xl w-full max-h-[90vh] overflow-auto"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-bold text-gray-900">{viewingImage.title}</h3>
                <button
                  onClick={() => setViewingImage(null)}
                  className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-xl font-medium transition-all"
                >
                  Close
                </button>
              </div>
              <img
                src={viewingImage.url}
                alt={viewingImage.title}
                className="w-full h-auto rounded-xl border border-gray-200"
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
