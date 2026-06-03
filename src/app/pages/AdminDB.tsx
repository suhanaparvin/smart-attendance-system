import { useState, useEffect } from "react";
import { Database, Edit, Trash2, Save, X } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import {
  getAttendance,
  updateAttendanceRecord,
  deleteAttendanceRecord,
  type AttendanceRecord,
} from "../utils/storage";
import { toast } from "sonner";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";

export function AdminDB() {
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editData, setEditData] = useState<Partial<AttendanceRecord>>({});

  useEffect(() => {
    loadRecords();
  }, []);

  const loadRecords = () => {
    const allRecords = getAttendance();
    setRecords(allRecords.reverse());
  };

  const startEdit = (record: AttendanceRecord) => {
    setEditingId(record.id);
    setEditData(record);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditData({});
  };

  const saveEdit = () => {
    if (editingId && editData) {
      updateAttendanceRecord(editingId, editData);
      toast.success("Record updated successfully");
      setEditingId(null);
      setEditData({});
      loadRecords();
    }
  };

  const handleDelete = (id: string) => {
    if (confirm("Are you sure you want to delete this record?")) {
      deleteAttendanceRecord(id);
      toast.success("Record deleted successfully");
      loadRecords();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-gray-900">Admin Database</h1>
        <p className="text-gray-600 mt-1">
          Edit and manage attendance records
        </p>
      </div>

      <Card className="border-purple-100">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="w-5 h-5" />
            Attendance Records
          </CardTitle>
        </CardHeader>
        <CardContent>
          {records.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <Database className="w-12 h-12 mx-auto mb-3 text-gray-400" />
              <p>No records to manage</p>
            </div>
          ) : (
            <div className="border rounded-lg overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Time</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Emotion</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {records.map((record) => (
                    <TableRow key={record.id}>
                      {editingId === record.id ? (
                        <>
                          <TableCell>
                            <Input
                              type="date"
                              value={editData.date || ""}
                              onChange={(e) =>
                                setEditData({ ...editData, date: e.target.value })
                              }
                              className="w-40"
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="time"
                              value={editData.time || ""}
                              onChange={(e) =>
                                setEditData({ ...editData, time: e.target.value })
                              }
                              className="w-32"
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              value={editData.userName || ""}
                              onChange={(e) =>
                                setEditData({ ...editData, userName: e.target.value })
                              }
                            />
                          </TableCell>
                          <TableCell>
                            <Select
                              value={editData.status}
                              onValueChange={(value) =>
                                setEditData({
                                  ...editData,
                                  status: value as "Present" | "Late" | "Absent",
                                })
                              }
                            >
                              <SelectTrigger className="w-32">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="Present">Present</SelectItem>
                                <SelectItem value="Late">Late</SelectItem>
                                <SelectItem value="Absent">Absent</SelectItem>
                              </SelectContent>
                            </Select>
                          </TableCell>
                          <TableCell>
                            <Select
                              value={editData.emotion}
                              onValueChange={(value) =>
                                setEditData({
                                  ...editData,
                                  emotion: value as "happy" | "neutral" | "sad",
                                })
                              }
                            >
                              <SelectTrigger className="w-32">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="happy">Happy</SelectItem>
                                <SelectItem value="neutral">Neutral</SelectItem>
                                <SelectItem value="sad">Sad</SelectItem>
                              </SelectContent>
                            </Select>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              <Button size="sm" onClick={saveEdit} variant="default">
                                <Save className="w-4 h-4" />
                              </Button>
                              <Button
                                size="sm"
                                onClick={cancelEdit}
                                variant="outline"
                              >
                                <X className="w-4 h-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </>
                      ) : (
                        <>
                          <TableCell>
                            {new Date(record.date).toLocaleDateString()}
                          </TableCell>
                          <TableCell>{record.time}</TableCell>
                          <TableCell className="font-medium">
                            {record.userName}
                          </TableCell>
                          <TableCell>
                            <span
                              className={`inline-block px-2 py-1 rounded-full text-sm ${
                                record.status === "Present"
                                  ? "bg-green-100 text-green-700"
                                  : record.status === "Late"
                                  ? "bg-orange-100 text-orange-700"
                                  : "bg-red-100 text-red-700"
                              }`}
                            >
                              {record.status}
                            </span>
                          </TableCell>
                          <TableCell className="capitalize">{record.emotion}</TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => startEdit(record)}
                              >
                                <Edit className="w-4 h-4" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleDelete(record.id)}
                                className="text-red-600 hover:text-red-700 hover:bg-red-50"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
