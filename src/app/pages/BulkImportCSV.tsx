import { useState } from "react";
import { Upload, FileText, CheckCircle, AlertCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "../components/ui/card";
import { Button } from "../components/ui/button";
import { addUser } from "../utils/storage";
import { toast } from "sonner";

export function BulkImportCSV() {
  const [file, setFile] = useState<File | null>(null);
  const [importing, setImporting] = useState(false);
  const [results, setResults] = useState<{
    success: number;
    failed: number;
    errors: string[];
  } | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile && selectedFile.type === "text/csv") {
      setFile(selectedFile);
      setResults(null);
    } else {
      toast.error("Please select a valid CSV file");
    }
  };

  const handleImport = async () => {
    if (!file) {
      toast.error("Please select a file first");
      return;
    }

    setImporting(true);
    const errors: string[] = [];
    let success = 0;
    let failed = 0;

    try {
      const text = await file.text();
      const lines = text.split("\n").filter((line) => line.trim());

      // Skip header row
      for (let i = 1; i < lines.length; i++) {
        const line = lines[i];
        const [name, email, department] = line.split(",").map((s) => s.trim());

        if (!name || !email || !department) {
          errors.push(`Line ${i + 1}: Missing required fields`);
          failed++;
          continue;
        }

        try {
          addUser({
            name,
            email,
            department,
            faceData: "", // No face data for bulk import
            frameCount: 0,
          });
          success++;
        } catch (error) {
          errors.push(`Line ${i + 1}: Failed to add user ${name}`);
          failed++;
        }
      }

      setResults({ success, failed, errors });
      toast.success(`Import complete! ${success} users added`);
    } catch (error) {
      console.error("Import error:", error);
      toast.error("Failed to import CSV file");
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-gray-900">Bulk Import CSV</h1>
        <p className="text-gray-600 mt-1">
          Import multiple users from a CSV file
        </p>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <Card className="border-purple-100">
          <CardHeader>
            <CardTitle>Upload CSV File</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="border-2 border-dashed border-purple-200 rounded-lg p-8 text-center">
              <Upload className="w-12 h-12 mx-auto mb-4 text-purple-400" />
              <input
                type="file"
                accept=".csv"
                onChange={handleFileChange}
                className="hidden"
                id="csv-upload"
              />
              <label
                htmlFor="csv-upload"
                className="cursor-pointer text-purple-700 hover:text-purple-800 font-medium"
              >
                Click to upload CSV file
              </label>
              <p className="text-sm text-gray-500 mt-2">or drag and drop</p>
            </div>

            {file && (
              <div className="flex items-center gap-3 p-4 bg-purple-50 rounded-lg">
                <FileText className="w-5 h-5 text-purple-600" />
                <div className="flex-1">
                  <p className="font-medium text-gray-900">{file.name}</p>
                  <p className="text-sm text-gray-600">
                    {(file.size / 1024).toFixed(2)} KB
                  </p>
                </div>
                <CheckCircle className="w-5 h-5 text-green-600" />
              </div>
            )}

            <Button
              onClick={handleImport}
              disabled={!file || importing}
              className="w-full bg-purple-600 hover:bg-purple-700"
            >
              {importing ? "Importing..." : "Import Users"}
            </Button>

            {results && (
              <div className="space-y-3">
                <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                  <div className="flex items-center gap-2 text-green-700">
                    <CheckCircle className="w-5 h-5" />
                    <span className="font-semibold">
                      {results.success} users imported successfully
                    </span>
                  </div>
                </div>

                {results.failed > 0 && (
                  <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                    <div className="flex items-center gap-2 text-red-700 mb-2">
                      <AlertCircle className="w-5 h-5" />
                      <span className="font-semibold">
                        {results.failed} users failed to import
                      </span>
                    </div>
                    {results.errors.length > 0 && (
                      <ul className="text-sm text-red-600 space-y-1 mt-2">
                        {results.errors.map((error, index) => (
                          <li key={index}>• {error}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-purple-100">
          <CardHeader>
            <CardTitle>CSV Format Instructions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h4 className="font-semibold mb-2">Required Format:</h4>
              <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-sm">
                <div>name,email,department</div>
                <div>John Doe,john@example.com,Engineering</div>
                <div>Jane Smith,jane@example.com,Marketing</div>
                <div>Bob Wilson,bob@example.com,Sales</div>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="font-semibold">Requirements:</h4>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>✓ First row must be headers</li>
                <li>✓ Columns: name, email, department</li>
                <li>✓ All fields are required</li>
                <li>✓ No special characters in names</li>
                <li>✓ Valid email format</li>
              </ul>
            </div>

            <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <p className="text-sm text-yellow-800">
                <strong>Note:</strong> Users imported via CSV will not have face
                recognition data. They will need to register their face separately.
              </p>
            </div>

            <Button
              variant="outline"
              className="w-full border-purple-200 text-purple-700 hover:bg-purple-50"
              onClick={() => {
                const csv =
                  "name,email,department\nJohn Doe,john@example.com,Engineering\nJane Smith,jane@example.com,Marketing";
                const blob = new Blob([csv], { type: "text/csv" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = "sample-users.csv";
                a.click();
              }}
            >
              Download Sample CSV
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
