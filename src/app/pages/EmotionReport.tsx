import { useState, useEffect } from "react";
import { Smile, TrendingUp, Calendar } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { getAttendance } from "../utils/storage";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

export function EmotionReport() {
  const [emotionData, setEmotionData] = useState({
    happy: 0,
    neutral: 0,
    sad: 0,
  });
  const [dailyData, setDailyData] = useState<
    Array<{ date: string; happy: number; neutral: number; sad: number }>
  >([]);

  useEffect(() => {
    loadEmotionData();
  }, []);

  const loadEmotionData = () => {
    const records = getAttendance();

    // Overall emotion counts
    const emotions = { happy: 0, neutral: 0, sad: 0 };
    records.forEach((record) => {
      emotions[record.emotion]++;
    });
    setEmotionData(emotions);

    // Daily emotion data (last 7 days)
    const dailyMap = new Map<
      string,
      { happy: number; neutral: number; sad: number }
    >();

    records.forEach((record) => {
      const date = record.date;
      if (!dailyMap.has(date)) {
        dailyMap.set(date, { happy: 0, neutral: 0, sad: 0 });
      }
      const day = dailyMap.get(date)!;
      day[record.emotion]++;
    });

    const daily = Array.from(dailyMap.entries())
      .map(([date, emotions]) => ({
        date: new Date(date).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
        ...emotions,
      }))
      .slice(-7);

    setDailyData(daily);
  };

  const pieData = [
    { name: "Happy", value: emotionData.happy, color: "#10B981" },
    { name: "Neutral", value: emotionData.neutral, color: "#3B82F6" },
    { name: "Sad", value: emotionData.sad, color: "#F59E0B" },
  ];

  const total = emotionData.happy + emotionData.neutral + emotionData.sad;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-gray-900">Emotion Report</h1>
        <p className="text-gray-600 mt-1">
          Analyze emotion trends from attendance records
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="border-purple-100">
          <CardContent className="p-6">
            <div className="text-center">
              <Smile className="w-8 h-8 mx-auto mb-2 text-purple-600" />
              <p className="text-sm text-gray-600 mb-1">Total Records</p>
              <p className="text-3xl font-semibold text-gray-900">{total}</p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-green-100">
          <CardContent className="p-6">
            <div className="text-center">
              <div className="w-8 h-8 mx-auto mb-2 bg-green-100 rounded-full flex items-center justify-center">
                <Smile className="w-5 h-5 text-green-600" />
              </div>
              <p className="text-sm text-gray-600 mb-1">Happy</p>
              <p className="text-3xl font-semibold text-green-600">
                {emotionData.happy}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {total > 0 ? ((emotionData.happy / total) * 100).toFixed(1) : 0}%
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-blue-100">
          <CardContent className="p-6">
            <div className="text-center">
              <div className="w-8 h-8 mx-auto mb-2 bg-blue-100 rounded-full flex items-center justify-center">
                <Smile className="w-5 h-5 text-blue-600" />
              </div>
              <p className="text-sm text-gray-600 mb-1">Neutral</p>
              <p className="text-3xl font-semibold text-blue-600">
                {emotionData.neutral}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {total > 0 ? ((emotionData.neutral / total) * 100).toFixed(1) : 0}%
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="border-orange-100">
          <CardContent className="p-6">
            <div className="text-center">
              <div className="w-8 h-8 mx-auto mb-2 bg-orange-100 rounded-full flex items-center justify-center">
                <Smile className="w-5 h-5 text-orange-600" />
              </div>
              <p className="text-sm text-gray-600 mb-1">Sad</p>
              <p className="text-3xl font-semibold text-orange-600">
                {emotionData.sad}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                {total > 0 ? ((emotionData.sad / total) * 100).toFixed(1) : 0}%
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Pie Chart */}
        <Card className="border-purple-100">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Smile className="w-5 h-5" />
              Emotion Distribution
            </CardTitle>
          </CardHeader>
          <CardContent>
            {total === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <Smile className="w-12 h-12 mx-auto mb-3 text-gray-400" />
                <p>No emotion data available</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) =>
                      `${name} ${(percent * 100).toFixed(0)}%`
                    }
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Bar Chart */}
        <Card className="border-purple-100">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5" />
              Daily Emotion Trend
            </CardTitle>
          </CardHeader>
          <CardContent>
            {dailyData.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <Calendar className="w-12 h-12 mx-auto mb-3 text-gray-400" />
                <p>No daily data available</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={dailyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="happy" fill="#10B981" name="Happy" />
                  <Bar dataKey="neutral" fill="#3B82F6" name="Neutral" />
                  <Bar dataKey="sad" fill="#F59E0B" name="Sad" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Insights */}
      <Card className="border-purple-100">
        <CardHeader>
          <CardTitle>Insights & Recommendations</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {total === 0 ? (
              <p className="text-gray-500">
                Start taking attendance to generate insights
              </p>
            ) : (
              <>
                <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                  <h4 className="font-semibold text-green-900 mb-2">
                    Positive Mood
                  </h4>
                  <p className="text-sm text-green-700">
                    {emotionData.happy > total / 2
                      ? "Great! More than 50% of students show positive emotions during attendance."
                      : "Encourage a positive classroom environment to boost student morale."}
                  </p>
                </div>

                {emotionData.sad > total * 0.3 && (
                  <div className="p-4 bg-orange-50 border border-orange-200 rounded-lg">
                    <h4 className="font-semibold text-orange-900 mb-2">
                      Attention Needed
                    </h4>
                    <p className="text-sm text-orange-700">
                      {((emotionData.sad / total) * 100).toFixed(0)}% of students show
                      sad emotions. Consider checking in with students individually.
                    </p>
                  </div>
                )}

                <div className="p-4 bg-purple-50 border border-purple-200 rounded-lg">
                  <h4 className="font-semibold text-purple-900 mb-2">
                    Overall Assessment
                  </h4>
                  <p className="text-sm text-purple-700">
                    Emotion tracking helps identify student well-being. Use this data
                    to create a supportive learning environment.
                  </p>
                </div>
              </>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
