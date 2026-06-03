import { useEffect, useState } from "react";
import { Link } from "react-router";
import {
  Users,
  CheckCircle,
  Clock,
  XCircle,
  UserPlus,
  Camera,
  ClipboardList,
  TrendingUp,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { getStats, getAttendance, type AttendanceRecord } from "../utils/storage";

export function Dashboard() {
  const [stats, setStats] = useState({
    totalUsers: 0,
    present: 0,
    late: 0,
    absent: 0,
    averageAccuracy: 0,
  });
  const [recentActivity, setRecentActivity] = useState<AttendanceRecord[]>([]);

  useEffect(() => {
    // Load stats
    setStats(getStats());

    // Load recent activity (last 10 records)
    const allRecords = getAttendance();
    setRecentActivity(allRecords.slice(-10).reverse());
  }, []);

  const statCards = [
    {
      title: "Total Users",
      value: stats.totalUsers,
      icon: Users,
      color: "bg-purple-500",
      bgColor: "bg-purple-50",
      textColor: "text-purple-700",
    },
    {
      title: "Present Today",
      value: stats.present,
      icon: CheckCircle,
      color: "bg-green-500",
      bgColor: "bg-green-50",
      textColor: "text-green-700",
    },
    {
      title: "Late Today",
      value: stats.late,
      icon: Clock,
      color: "bg-orange-500",
      bgColor: "bg-orange-50",
      textColor: "text-orange-700",
    },
    {
      title: "Absent Today",
      value: stats.absent,
      icon: XCircle,
      color: "bg-red-500",
      bgColor: "bg-red-50",
      textColor: "text-red-700",
    },
    {
      title: "Average Accuracy",
      value: `${stats.averageAccuracy}%`,
      icon: TrendingUp,
      color: "bg-blue-500",
      bgColor: "bg-blue-50",
      textColor: "text-blue-700",
    },
  ];

  const quickActions = [
    {
      title: "Register User",
      description: "Add new user with face recognition",
      icon: UserPlus,
      link: "/register-user",
      color: "from-purple-500 to-purple-600",
    },
    {
      title: "Take Attendance",
      description: "Mark attendance with face scan",
      icon: Camera,
      link: "/take-attendance",
      color: "from-blue-500 to-blue-600",
    },
    {
      title: "View Records",
      description: "See all attendance records",
      icon: ClipboardList,
      link: "/view-attendance",
      color: "from-green-500 to-green-600",
    },
    {
      title: "Emotion Report",
      description: "Analyze emotion trends",
      icon: TrendingUp,
      link: "/emotion-report",
      color: "from-pink-500 to-pink-600",
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-semibold text-gray-900">Dashboard</h1>
        <p className="text-gray-600 mt-1">
          Welcome to your attendance management system
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <Card key={stat.title} className="border-purple-100">
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 mb-1">{stat.title}</p>
                    <p className="text-3xl font-semibold text-gray-900">
                      {stat.value}
                    </p>
                  </div>
                  <div className={`${stat.bgColor} p-3 rounded-xl`}>
                    <Icon className={`w-6 h-6 ${stat.textColor}`} />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Link key={action.title} to={action.link}>
                <Card className="border-purple-100 hover:shadow-lg transition-shadow cursor-pointer h-full">
                  <CardContent className="p-6">
                    <div
                      className={`w-12 h-12 rounded-xl bg-gradient-to-br ${action.color} flex items-center justify-center mb-4`}
                    >
                      <Icon className="w-6 h-6 text-white" />
                    </div>
                    <h3 className="font-semibold text-gray-900 mb-1">
                      {action.title}
                    </h3>
                    <p className="text-sm text-gray-600">{action.description}</p>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Recent Activity */}
      <Card className="border-purple-100">
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          {recentActivity.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No recent activity. Start by registering users and taking attendance.
            </div>
          ) : (
            <div className="space-y-3">
              {recentActivity.map((record) => (
                <div
                  key={record.id}
                  className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-purple-50/50 transition-colors"
                >
                  <div className="flex items-center gap-4">
                    <div
                      className={`w-10 h-10 rounded-full flex items-center justify-center ${
                        record.status === "Present"
                          ? "bg-green-100"
                          : record.status === "Late"
                          ? "bg-orange-100"
                          : "bg-red-100"
                      }`}
                    >
                      {record.status === "Present" ? (
                        <CheckCircle className="w-5 h-5 text-green-600" />
                      ) : record.status === "Late" ? (
                        <Clock className="w-5 h-5 text-orange-600" />
                      ) : (
                        <XCircle className="w-5 h-5 text-red-600" />
                      )}
                    </div>
                    <div>
                      <p className="font-medium text-gray-900">{record.userName}</p>
                      <p className="text-sm text-gray-500">
                        {new Date(record.date).toLocaleDateString()} at {record.time}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span
                      className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${
                        record.status === "Present"
                          ? "bg-green-100 text-green-700"
                          : record.status === "Late"
                          ? "bg-orange-100 text-orange-700"
                          : "bg-red-100 text-red-700"
                      }`}
                    >
                      {record.status}
                    </span>
                    <p className="text-xs text-gray-500 mt-1 capitalize">
                      {record.emotion}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
