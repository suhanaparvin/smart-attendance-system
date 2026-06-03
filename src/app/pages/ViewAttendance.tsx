import { useState, useEffect } from "react";
import { Search, Calendar, Filter, Download, Eye } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { getAttendance, type AttendanceRecord } from "../utils/storage";
import { Badge } from "../components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../components/ui/dialog";

export function ViewAttendance() {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [filteredRecords, setFilteredRecords] = useState<AttendanceRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [dateFilter, setDateFilter] = useState<string>("all");
  const [selectedRecord, setSelectedRecord] = useState<AttendanceRecord | null>(null);

  useEffect(() => {
    loadRecords();

    const onStorageUpdate = (event: StorageEvent) => {
      if (event.key === "attendance") {
        loadRecords();
      }
    };

    window.addEventListener("storage", onStorageUpdate);
    return () => window.removeEventListener("storage", onStorageUpdate);
  }, []);

  useEffect(() => {
    filterRecords();
  }, [records, searchQuery, statusFilter, dateFilter]);

  const loadRecords = () => {
    const allRecords = getAttendance();
    setRecords(allRecords.reverse()); // Show latest first
  };

  const filterRecords = () => {
    let filtered = [...records];

    // Search filter
    if (searchQuery) {
      filtered = filtered.filter((record) =>
        record.userName.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    // Status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter((record) => record.status === statusFilter);
    }

    // Date filter
    if (dateFilter !== "all") {
      const today = new Date().toISOString().split("T")[0];
      if (dateFilter === "today") {
        filtered = filtered.filter((record) => record.date === today);
      } else if (dateFilter === "week") {
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        filtered = filtered.filter(
          (record) => new Date(record.date) >= weekAgo
        );
      } else if (dateFilter === "month") {
        const monthAgo = new Date();
        monthAgo.setMonth(monthAgo.getMonth() - 1);
        filtered = filtered.filter(
          (record) => new Date(record.date) >= monthAgo
        );
      }
    }

    setFilteredRecords(filtered);
  };

  const exportToCSV = () => {
    const headers = ["Date", "Time", "Name", "Status", "Emotion", "Location", "Confidence"];
    const rows = filteredRecords.map((record) => [
      record.date,
      record.time,
      record.userName,
      record.status,
      record.emotion,
      `${record.location.lat},${record.location.lng}`,
      record.confidence != null ? `${record.confidence}%` : "N/A",
    ]);

    const csv = [headers, ...rows].map((row) => row.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `attendance-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      Present: "bg-green-100 text-green-700 hover:bg-green-100",
      Late: "bg-orange-100 text-orange-700 hover:bg-orange-100",
      Absent: "bg-red-100 text-red-700 hover:bg-red-100",
    };
    return styles[status as keyof typeof styles] || "";
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-gray-900">View Attendance</h1>
        <p className="text-gray-600 mt-1">
          View and manage attendance records
        </p>
      </div>

      <Card className="border-purple-100">
        <CardHeader>
          <CardTitle>Attendance Records</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Filters */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Search by name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>

            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger>
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="Present">Present</SelectItem>
                <SelectItem value="Late">Late</SelectItem>
                <SelectItem value="Absent">Absent</SelectItem>
              </SelectContent>
            </Select>

            <Select value={dateFilter} onValueChange={setDateFilter}>
              <SelectTrigger>
                <Calendar className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Filter by date" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Time</SelectItem>
                <SelectItem value="today">Today</SelectItem>
                <SelectItem value="week">This Week</SelectItem>
                <SelectItem value="month">This Month</SelectItem>
              </SelectContent>
            </Select>

            <Button
              onClick={exportToCSV}
              variant="outline"
              className="border-purple-200 text-purple-700 hover:bg-purple-50"
            >
              <Download className="w-4 h-4 mr-2" />
              Export CSV
            </Button>
          </div>

          {/* Summary */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 p-4 bg-purple-50 rounded-lg">
            <div>
              <p className="text-sm text-gray-600">Total Records</p>
              <p className="text-2xl font-semibold text-gray-900">
                {filteredRecords.length}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Present</p>
              <p className="text-2xl font-semibold text-green-600">
                {filteredRecords.filter((r) => r.status === "Present").length}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Late</p>
              <p className="text-2xl font-semibold text-orange-600">
                {filteredRecords.filter((r) => r.status === "Late").length}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Absent</p>
              <p className="text-2xl font-semibold text-red-600">
                {filteredRecords.filter((r) => r.status === "Absent").length}
              </p>
            </div>
          </div>

          {/* Table */}
          <div className="border rounded-lg overflow-hidden">
            {filteredRecords.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <Calendar className="w-12 h-12 mx-auto mb-3 text-gray-400" />
                <p>No attendance records found</p>
                <p className="text-sm mt-1">
                  Start taking attendance to see records here
                </p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Time</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Emotion</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Confidence</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRecords.map((record) => (
                    <TableRow key={record.id}>
                      <TableCell>
                        {new Date(record.date).toLocaleDateString()}
                      </TableCell>
                      <TableCell>{record.time}</TableCell>
                      <TableCell className="font-medium">
                        {record.userName}
                      </TableCell>
                      <TableCell>
                        <Badge className={getStatusBadge(record.status)}>
                          {record.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <span className="capitalize text-sm text-gray-600">
                          {record.emotion}
                        </span>
                      </TableCell>
                      <TableCell className="text-sm text-gray-600">
                        {record.location.lat.toFixed(4)}, {record.location.lng.toFixed(4)}
                      </TableCell>
                      <TableCell className="text-sm text-gray-600">
                        {record.confidence != null ? `${record.confidence}%` : "N/A"}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedRecord(record)}
                        >
                          <Eye className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Detail Dialog */}
      <Dialog open={!!selectedRecord} onOpenChange={() => setSelectedRecord(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Attendance Details</DialogTitle>
          </DialogHeader>
          {selectedRecord && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm text-gray-600">Name</label>
                  <p className="font-semibold">{selectedRecord.userName}</p>
                </div>
                <div>
                  <label className="text-sm text-gray-600">Status</label>
                  <div>
                    <Badge className={getStatusBadge(selectedRecord.status)}>
                      {selectedRecord.status}
                    </Badge>
                  </div>
                </div>
                <div>
                  <label className="text-sm text-gray-600">Date</label>
                  <p className="font-semibold">
                    {new Date(selectedRecord.date).toLocaleDateString()}
                  </p>
                </div>
                <div>
                  <label className="text-sm text-gray-600">Time</label>
                  <p className="font-semibold">{selectedRecord.time}</p>
                </div>
                <div>
                  <label className="text-sm text-gray-600">Emotion</label>
                  <p className="font-semibold capitalize">{selectedRecord.emotion}</p>
                </div>
                <div>
                  <label className="text-sm text-gray-600">Confidence</label>
                  <p className="font-semibold">
                    {selectedRecord.confidence != null
                      ? `${selectedRecord.confidence}%`
                      : "N/A"}
                  </p>
                </div>
                <div>
                  <label className="text-sm text-gray-600">Location</label>
                  <p className="text-sm">
                    {selectedRecord.location.lat.toFixed(6)}, {selectedRecord.location.lng.toFixed(6)}
                  </p>
                </div>
              </div>

              {selectedRecord.photo && (
                <div>
                  <label className="text-sm text-gray-600 block mb-2">
                    Captured Photo
                  </label>
                  <img
                    src={selectedRecord.photo}
                    alt="Attendance photo"
                    className="w-full rounded-lg border"
                  />
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
